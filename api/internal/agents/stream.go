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
	Type           string       `json:"type"`
	Content        string       `json:"content,omitempty"`
	ConversationID string       `json:"conversation_id,omitempty"`
	MessageID      string       `json:"message_id,omitempty"`
	Sources        []chatSource `json:"sources,omitempty"`
	Detail         string       `json:"detail,omitempty"`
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
	Key  string `path:"key" format:"uuid"`
	Body struct {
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
	return a.streamResponse(agentID, convID, "playground", turns, draft.Body.Temperature, refs, nil, in.Body.Regenerate), nil
}

func (a *API) publicStream(ctx context.Context, in *publicStreamInput) (*huma.StreamResponse, error) {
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
	return a.streamResponse(agentID, in.Body.ConversationID, "web", turns, version.Temperature, refs, in.Body.Visitor, in.Body.Regenerate), nil
}

// streamResponse writes newline-delimited SSE events: deltas, then a done event
// carrying the conversation id, message id, and the sources used.
func (a *API) streamResponse(agentID uuid.UUID, convID *uuid.UUID, channel string, turns []chatTurn, temperature float64, refs []map[string]string, visitor *chatVisitor, regenerate bool) *huma.StreamResponse {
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
		err := streamCompletion(hctx.Context(), turns, temperature, func(delta string) error {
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
		id, messageID, err := a.saveConversationTurn(ctx, agentID, convID, channel, userText, reply.String(), citations(refs), visitor, regenerate)
		if err != nil {
			send(streamEvent{Type: "error", Detail: "The reply could not be saved"})
			return
		}
		send(streamEvent{Type: "done", ConversationID: id.String(), MessageID: messageID.String(), Sources: citations(refs)})
	}}
}

// streamCompletion calls the model with stream=true and forwards each text delta.
func streamCompletion(ctx context.Context, turns []chatTurn, temperature float64, onDelta func(string) error) error {
	key, model, base, err := chatProvider()
	if err != nil {
		return err
	}
	payload, err := json.Marshal(map[string]any{
		"model":       model,
		"messages":    turns,
		"temperature": temperature,
		"max_tokens":  800,
		"stream":      true,
	})
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, base+"/chat/completions", bytes.NewReader(payload))
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+key)
	req.Header.Set("Content-Type", "application/json")
	client := http.Client{Timeout: 90 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return errors.New("The model provider could not be reached")
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return errors.New("The model provider returned " + resp.Status)
	}
	scanner := bufio.NewScanner(resp.Body)
	scanner.Buffer(make([]byte, 0, 64*1024), 1<<20)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if !strings.HasPrefix(line, "data:") {
			continue
		}
		data := strings.TrimSpace(strings.TrimPrefix(line, "data:"))
		if data == "" || data == "[DONE]" {
			continue
		}
		var chunk struct {
			Choices []struct {
				Delta struct {
					Content string `json:"content"`
				} `json:"delta"`
			} `json:"choices"`
		}
		if json.Unmarshal([]byte(data), &chunk) != nil {
			continue
		}
		for _, choice := range chunk.Choices {
			if choice.Delta.Content == "" {
				continue
			}
			if err := onDelta(choice.Delta.Content); err != nil {
				return err
			}
		}
	}
	if err := scanner.Err(); err != nil {
		return errors.New("The reply stream was interrupted")
	}
	return nil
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
