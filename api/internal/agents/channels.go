package agents

import (
	"context"
	"errors"
	"net/http"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type chatLinkInput struct {
	GetInput
	Body struct {
		Enabled bool `json:"enabled"`
	}
}

type chatLinkOutput struct {
	Body struct {
		Key string `json:"key"`
	}
}

func (a *API) registerChannels(api huma.API) {
	huma.Register(api, huma.Operation{OperationID: "public-chat", Method: http.MethodPost, Path: "/v1/chat/{key}/messages", MaxBodyBytes: 65536}, a.publicChat)
	huma.Register(api, huma.Operation{OperationID: "public-staff-messages", Method: http.MethodGet, Path: "/v1/chat/{key}/staff-messages"}, a.publicStaffMessages)
	const path = "/v1/workspaces/{workspaceID}/agents/{agentID}/channels/chat-link"
	huma.Register(api, huma.Operation{OperationID: "get-chat-link", Method: http.MethodGet, Path: path}, a.chatLink)
	huma.Register(api, huma.Operation{OperationID: "update-chat-link", Method: http.MethodPut, Path: path}, a.updateChatLink)
}

func (a *API) chatLink(ctx context.Context, in *GetInput) (*chatLinkOutput, error) {
	id, err := a.authorizedAgent(ctx, *in, false)
	if err != nil {
		return nil, err
	}
	out := &chatLinkOutput{}
	err = a.svc.DB.QueryRow(ctx, "select public_key::text from axiom_agent_chat_links where agent_id=$1", id).Scan(&out.Body.Key)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error500InternalServerError("Could not load chat link", err)
	}
	return out, nil
}

func (a *API) updateChatLink(ctx context.Context, in *chatLinkInput) (*chatLinkOutput, error) {
	id, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	out := &chatLinkOutput{}
	if !in.Body.Enabled {
		_, err = a.svc.DB.Exec(ctx, "delete from axiom_agent_chat_links where agent_id=$1", id)
		if err != nil {
			return nil, huma.Error500InternalServerError("Could not disable chat link", err)
		}
		return out, nil
	}
	err = a.svc.DB.QueryRow(ctx, `
		insert into axiom_agent_chat_links (agent_id)
		select $1 where exists (select 1 from axiom_agent_versions where agent_id=$1)
		on conflict (agent_id) do update set agent_id=excluded.agent_id
		returning public_key::text`, id).Scan(&out.Body.Key)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error409Conflict("Publish the agent before enabling its chat link")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not enable chat link", err)
	}
	return out, nil
}

type publicChatInput struct {
	Key        string `path:"key" format:"uuid"`
	WidgetHost string `header:"X-Widget-Host"`
	Body       struct {
		Messages       []chatTurn   `json:"messages" minItems:"1" maxItems:"12"`
		ConversationID *uuid.UUID   `json:"conversation_id,omitempty"`
		Visitor        *chatVisitor `json:"visitor,omitempty"`
	}
}

type publicStaffMessagesInput struct {
	Key            string    `path:"key" format:"uuid"`
	ConversationID uuid.UUID `query:"conversation_id" required:"true"`
	After          int64     `query:"after" default:"0"`
	WidgetHost     string    `header:"X-Widget-Host"`
}

type publicStaffMessage struct {
	ID        int64     `json:"id"`
	Content   string    `json:"content"`
	Author    string    `json:"author"`
	CreatedAt time.Time `json:"created_at"`
}

type publicStaffMessagesOutput struct {
	Body struct {
		Messages []publicStaffMessage `json:"messages"`
		Status   string               `json:"status"`
	}
}

// publicStaffMessages lets the widget poll for replies a teammate sent from
// the Helpdesk inbox or the agent's Conversations page.
func (a *API) publicStaffMessages(ctx context.Context, in *publicStaffMessagesInput) (*publicStaffMessagesOutput, error) {
	if err := a.checkWidgetDomain(ctx, in.Key, in.WidgetHost); err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, `select m.id,m.content,m.author_name,m.created_at
 from axiom_conversation_messages m
 join axiom_conversations c on c.id=m.conversation_id
 join axiom_agent_chat_links l on l.agent_id=c.agent_id
 where l.public_key=$1 and c.id=$2 and m.id>$3 and m.role='staff'
 order by m.id`, in.Key, in.ConversationID, in.After)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load replies", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[publicStaffMessage])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read replies", err)
	}
	var status string
	err = a.svc.DB.QueryRow(ctx, `select c.status from axiom_conversations c
 join axiom_agent_chat_links l on l.agent_id=c.agent_id
 where l.public_key=$1 and c.id=$2`, in.Key, in.ConversationID).Scan(&status)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error500InternalServerError("Could not read the conversation", err)
	}
	out := &publicStaffMessagesOutput{}
	out.Body.Messages = items
	out.Body.Status = status
	return out, nil
}

func (a *API) publicChat(ctx context.Context, in *publicChatInput) (*chatOutput, error) {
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
	if err := a.checkPublicMessage(ctx, agentID, in.Key, messages[len(messages)-1].Content); err != nil {
		return nil, err
	}
	procs, err := a.activeProcedures(ctx, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load active procedures", err)
	}
	refs, err := a.references(ctx, agentID, messages[len(messages)-1].Content)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read agent sources", err)
	}
	turns, err := buildTurns(version.Instructions, version.Guardrails, procs, refs, messages)
	if err != nil {
		return nil, err
	}
	out, err := completeChat(ctx, turns, version.Temperature)
	if err != nil {
		return nil, err
	}
	sources := citations(refs)
	id, messageID, err := a.saveConversationTurn(ctx, agentID, in.Body.ConversationID, "web", messages[len(messages)-1].Content, out.Body.Reply, sources, in.Body.Visitor)
	if errors.Is(err, errConversationMissing) {
		return nil, huma.Error404NotFound("Conversation not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not save the conversation", err)
	}
	out.Body.ConversationID = id
	out.Body.MessageID = messageID
	out.Body.Sources = sources
	return out, nil
}
