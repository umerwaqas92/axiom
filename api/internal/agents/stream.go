package agents

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

// streamEvent is one server-sent event sent to the chat widget.
type streamEvent struct {
	Type           string           `json:"type"`
	Content        string           `json:"content,omitempty"`
	ConversationID string           `json:"conversation_id,omitempty"`
	MessageID      string           `json:"message_id,omitempty"`
	Sources        []chatSource     `json:"sources,omitempty"`
	Widgets        []chatWidgetView `json:"widgets,omitempty"`
	Detail         string           `json:"detail,omitempty"`
	Paused         bool             `json:"paused,omitempty"`
}

type streamChatInput struct {
	GetInput
	Body struct {
		Messages       []chatTurn `json:"messages" minItems:"1" maxItems:"24"`
		ConversationID *uuid.UUID `json:"conversation_id,omitempty"`
		Regenerate     bool       `json:"regenerate,omitempty"`
	}
}

type publicStreamInput struct {
	Key        string `path:"key" format:"uuid"`
	WidgetHost string `header:"X-Widget-Host"`
	Body       struct {
		Messages       []chatTurn   `json:"messages" minItems:"1" maxItems:"12"`
		ConversationID *uuid.UUID   `json:"conversation_id,omitempty"`
		Visitor        *chatVisitor `json:"visitor,omitempty"`
		Regenerate     bool         `json:"regenerate,omitempty"`
	}
}

func (a *API) registerStreaming(api huma.API) {
	huma.Register(api, huma.Operation{OperationID: "playground-stream", Method: http.MethodPost, Path: "/v1/workspaces/{workspaceID}/agents/{agentID}/playground/stream"}, a.playgroundStream)
	huma.Register(api, huma.Operation{OperationID: "public-chat-stream", Method: http.MethodPost, Path: "/v1/chat/{key}/stream"}, a.publicStream)
}

func (a *API) playgroundStream(ctx context.Context, in *streamChatInput) (*huma.StreamResponse, error) {
	draft, err := a.getInstructions(ctx, &in.GetInput)
	if err != nil {
		return nil, err
	}
	messages := in.Body.Messages
	if len(messages) == 0 || messages[len(messages)-1].Role != "user" {
		return nil, huma.Error422UnprocessableEntity("Enter a message")
	}
	agentID, err := uuid.Parse(in.AgentID)
	if err != nil {
		return nil, huma.Error422UnprocessableEntity("Invalid agent id")
	}
	refs, err := a.references(ctx, agentID, messages[len(messages)-1].Content)
	if err != nil {
		return nil, err
	}
	procs, err := a.activeProcedures(ctx, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load active procedures", err)
	}
	turns, err := buildTurns(draft.Body.Instructions, draft.Body.Guardrails, procs, refs, messages)
	if err != nil {
		return nil, err
	}
	convID := in.Body.ConversationID
	tools, err := a.agentTools(ctx, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load actions", err)
	}
	return a.streamResponse(agentID, convID, "playground", turns, draft.Body.Temperature, refs, nil, in.Body.Regenerate, tools), nil
}

func (a *API) publicStream(ctx context.Context, in *publicStreamInput) (*huma.StreamResponse, error) {
	if err := a.checkWidgetDomain(ctx, in.Key, in.WidgetHost); err != nil {
		return nil, err
	}
	var version instructionsBody
	var agentID uuid.UUID
	err := a.svc.DB.QueryRow(ctx, `select v.agent_id,v.instructions,v.guardrails,v.temperature
 from axiom_agent_chat_links l join axiom_agent_versions v on v.agent_id=l.agent_id
 where l.public_key=$1 order by v.version desc limit 1`, in.Key).Scan(&agentID, &version.Instructions, &version.Guardrails, &version.Temperature)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Chat link is unavailable")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load chat", err)
	}
	messages := in.Body.Messages
	if len(messages) == 0 || messages[len(messages)-1].Role != "user" {
		return nil, huma.Error422UnprocessableEntity("Enter a message")
	}
	if in.Body.ConversationID != nil {
		var status string
		err = a.svc.DB.QueryRow(ctx, `select c.status from axiom_conversations c
 join axiom_agent_chat_links l on l.agent_id=c.agent_id
 where l.public_key=$1 and c.id=$2`, in.Key, *in.Body.ConversationID).Scan(&status)
		if err == nil && status == "escalated" {
			// A teammate has taken over. Keep the visitor's message for the
			// human inbox instead of calling the model.
			content := strings.TrimSpace(messages[len(messages)-1].Content)
			if _, err := a.svc.DB.Exec(ctx, `insert into axiom_conversation_messages(conversation_id,role,content) values($1,'user',$2)`, *in.Body.ConversationID, content); err != nil {
				return nil, huma.Error500InternalServerError("Could not send your message", err)
			}
			_, _ = a.svc.DB.Exec(ctx, `update axiom_conversations set updated_at=now() where id=$1`, *in.Body.ConversationID)
			conversationID := in.Body.ConversationID.String()
			return &huma.StreamResponse{Body: func(hctx huma.Context) {
				hctx.SetHeader("Content-Type", "text/event-stream")
				hctx.SetHeader("Cache-Control", "no-cache")
				hctx.SetStatus(http.StatusOK)
				w := hctx.BodyWriter()
				_, _ = fmt.Fprintf(w, "data: %s\n\n", fmt.Sprintf(`{"type":"done","conversation_id":%q,"paused":true}`, conversationID))
				if flusher, ok := w.(http.Flusher); ok {
					flusher.Flush()
				}
			}}, nil
		}
	}
	if err := a.checkPublicMessage(ctx, agentID, in.Key, messages[len(messages)-1].Content); err != nil {
		return nil, err
	}
	refs, err := a.references(ctx, agentID, messages[len(messages)-1].Content)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read agent sources", err)
	}
	procs, err := a.activeProcedures(ctx, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load active procedures", err)
	}
	turns, err := buildTurns(version.Instructions, version.Guardrails, procs, refs, messages)
	if err != nil {
		return nil, err
	}
	tools, err := a.agentTools(ctx, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load actions", err)
	}
	return a.streamResponse(agentID, in.Body.ConversationID, "web", turns, version.Temperature, refs, in.Body.Visitor, in.Body.Regenerate, tools), nil
}

// streamResponse writes newline-delimited SSE events: deltas, then a done event
// carrying the conversation id, message id, and the sources used.
func (a *API) streamResponse(agentID uuid.UUID, convID *uuid.UUID, channel string, turns []chatTurn, temperature float64, refs []map[string]string, visitor *chatVisitor, regenerate bool, tools []chatTool) *huma.StreamResponse {
	return &huma.StreamResponse{Body: func(hctx huma.Context) {
		hctx.SetHeader("Content-Type", "text/event-stream")
		hctx.SetHeader("Cache-Control", "no-cache")
		hctx.SetHeader("Connection", "keep-alive")
		hctx.SetHeader("X-Accel-Buffering", "no")
		hctx.SetStatus(http.StatusOK)
		w := hctx.BodyWriter()
		send := func(event streamEvent) {
			data, err := json.Marshal(event)
			if err != nil {
				return
			}
			_, _ = fmt.Fprintf(w, "data: %s\n\n", data)
			if flusher, ok := w.(http.Flusher); ok {
				flusher.Flush()
			}
		}

		userText := ""
		if len(turns) > 0 {
			userText = turns[len(turns)-1].Content
		}
		var reply strings.Builder
		var captured *chatVisitor
		runTool := func(name, args string) (string, *chatWidgetView, error) {
			for _, tool := range tools {
				if tool.Name != name || tool.Action.Kind != "collect_lead" {
					continue
				}
				var lead struct {
					Name  string `json:"name"`
					Email string `json:"email"`
				}
				if json.Unmarshal([]byte(args), &lead) == nil && lead.Name != "" && lead.Email != "" {
					captured = &chatVisitor{Name: lead.Name, Email: lead.Email}
				}
			}
			return a.executeTool(hctx.Context(), agentID, tools, convID, name, args)
		}
		widgets, err := streamCompletion(hctx.Context(), turns, temperature, tools, runTool, func(delta string) error {
			reply.WriteString(delta)
			send(streamEvent{Type: "delta", Content: delta})
			return nil
		})
		if err != nil {
			send(streamEvent{Type: "error", Detail: err.Error()})
			return
		}
		ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
		defer cancel()
		savedVisitor := visitor
		if captured != nil {
			savedVisitor = captured
		}
		id, messageID, err := a.saveConversationTurn(ctx, agentID, convID, channel, userText, reply.String(), citations(refs), savedVisitor, regenerate)
		if err != nil {
			send(streamEvent{Type: "error", Detail: "The reply could not be saved"})
			return
		}
		send(streamEvent{Type: "done", ConversationID: id.String(), MessageID: messageID.String(), Sources: citations(refs), Widgets: widgets})
	}}
}

// streamCompletion calls the model with stream=true, forwarding text deltas.
// When the model asks for an action, the tool runs and the model is called
// again with the result (up to three rounds).
func streamCompletion(ctx context.Context, turns []chatTurn, temperature float64, tools []chatTool, runTool func(name, args string) (string, *chatWidgetView, error), onDelta func(string) error) ([]chatWidgetView, error) {
	widgets := make([]chatWidgetView, 0)
	for round := 0; round < 3; round++ {
		key, model, base, err := chatProvider()
		if err != nil {
			return widgets, err
		}
		payload := map[string]any{
			"model":       model,
			"messages":    turns,
			"temperature": temperature,
			"max_tokens":  800,
			"stream":      true,
		}
		if len(tools) > 0 {
			definitions := make([]map[string]any, 0, len(tools))
			for _, tool := range tools {
				definitions = append(definitions, map[string]any{
					"type": "function",
					"function": map[string]any{
						"name":        tool.Name,
						"description": tool.Description,
						"parameters":  tool.Parameters,
					},
				})
			}
			payload["tools"] = definitions
			payload["tool_choice"] = "auto"
		}
		data, err := json.Marshal(payload)
		if err != nil {
			return widgets, err
		}
		req, err := http.NewRequestWithContext(ctx, http.MethodPost, base+"/chat/completions", bytes.NewReader(data))
		if err != nil {
			return widgets, err
		}
		req.Header.Set("Authorization", "Bearer "+key)
		req.Header.Set("Content-Type", "application/json")
		client := http.Client{Timeout: 90 * time.Second}
		resp, err := client.Do(req)
		if err != nil {
			return widgets, errors.New("The model provider could not be reached")
		}
		if resp.StatusCode != 200 {
			resp.Body.Close()
			return widgets, errors.New("The model provider returned " + resp.Status)
		}
		var calls []chatToolCall
		scanner := bufio.NewScanner(resp.Body)
		scanner.Buffer(make([]byte, 0, 64*1024), 1<<20)
		for scanner.Scan() {
			line := strings.TrimSpace(scanner.Text())
			if !strings.HasPrefix(line, "data:") {
				continue
			}
			chunkData := strings.TrimSpace(strings.TrimPrefix(line, "data:"))
			if chunkData == "" || chunkData == "[DONE]" {
				continue
			}
			var chunk struct {
				Choices []struct {
					Delta struct {
						Content   string `json:"content"`
						ToolCalls []struct {
							Index    int    `json:"index"`
							ID       string `json:"id"`
							Type     string `json:"type"`
							Function struct {
								Name      string `json:"name"`
								Arguments string `json:"arguments"`
							} `json:"function"`
						} `json:"tool_calls"`
					} `json:"delta"`
				} `json:"choices"`
			}
			if json.Unmarshal([]byte(chunkData), &chunk) != nil {
				continue
			}
			for _, choice := range chunk.Choices {
				if choice.Delta.Content != "" {
					if err := onDelta(choice.Delta.Content); err != nil {
						resp.Body.Close()
						return widgets, err
					}
				}
				for _, part := range choice.Delta.ToolCalls {
					for len(calls) <= part.Index {
						calls = append(calls, chatToolCall{Type: "function"})
					}
					call := &calls[part.Index]
					if part.ID != "" {
						call.ID = part.ID
					}
					if part.Type != "" {
						call.Type = part.Type
					}
					call.Function.Name += part.Function.Name
					call.Function.Arguments += part.Function.Arguments
				}
			}
		}
		scanErr := scanner.Err()
		resp.Body.Close()
		if scanErr != nil {
			return widgets, errors.New("The reply stream was interrupted")
		}
		if len(calls) == 0 {
			return widgets, nil
		}
		turns = append(turns, chatTurn{Role: "assistant", ToolCalls: calls})
		for _, call := range calls {
			result, widget, toolErr := runTool(call.Function.Name, call.Function.Arguments)
			if toolErr != nil {
				result = "The action failed: " + toolErr.Error()
			}
			if widget != nil {
				widgets = append(widgets, *widget)
			}
			turns = append(turns, chatTurn{Role: "tool", ToolCallID: call.ID, Content: result})
		}
	}
	return widgets, errors.New("The agent used too many actions in one reply")
}

// chatProvider reads the configured OpenRouter credentials.
func chatProvider() (key, model, base string, err error) {
	key = os.Getenv("OPENROUTER_API_KEY")
	if key == "" {
		return "", "", "", errors.New("Configure the model provider to use the playground")
	}
	model = os.Getenv("LLM_MODEL")
	if model == "" {
		return "", "", "", errors.New("Configure the playground model")
	}
	base = strings.TrimRight(os.Getenv("OPENROUTER_BASE_URL"), "/")
	if base == "" {
		base = "https://openrouter.ai/api/v1"
	}
	return key, model, base, nil
}
