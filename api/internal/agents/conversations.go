package agents

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

var errConversationMissing = errors.New("conversation not found")

type conversation struct {
	ID           uuid.UUID `json:"id"`
	Title        string    `json:"title"`
	Channel      string    `json:"channel"`
	Status       string    `json:"status"`
	Preview      string    `json:"preview"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
	VisitorName  string    `json:"visitor_name"`
	VisitorEmail string    `json:"visitor_email"`
}
type conversationListOutput struct {
	Body struct {
		Conversations []conversation `json:"conversations"`
	}
}
type conversationMessagesInput struct {
	GetInput
	ConversationID uuid.UUID `path:"conversationID"`
}
type conversationMessage struct {
	ID         int64           `json:"id"`
	Role       string          `json:"role"`
	Content    string          `json:"content"`
	CreatedAt  time.Time       `json:"created_at"`
	MessageID  uuid.UUID       `json:"message_id"`
	Sources    json.RawMessage `json:"sources"`
	Feedback   string          `json:"feedback"`
	AuthorName string          `json:"author_name"`
}
type conversationMessagesOutput struct {
	Body struct {
		Messages []conversationMessage `json:"messages"`
	}
}
type conversationStatusInput struct {
	GetInput
	ConversationID uuid.UUID `path:"conversationID"`
	Body           struct {
		Status string `json:"status" enum:"open,resolved,escalated"`
	}
}
type conversationStatusOutput struct {
	Body struct {
		Status string `json:"status"`
	}
}
type conversationDeleteInput struct {
	GetInput
	ConversationID uuid.UUID `path:"conversationID"`
}

type workspaceConversation struct {
	ID           uuid.UUID `json:"id"`
	AgentID      uuid.UUID `json:"agent_id"`
	AgentName    string    `json:"agent_name"`
	Title        string    `json:"title"`
	Channel      string    `json:"channel"`
	Status       string    `json:"status"`
	Preview      string    `json:"preview"`
	VisitorName  string    `json:"visitor_name"`
	VisitorEmail string    `json:"visitor_email"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
}

type workspaceConversationsInput struct {
	WorkspaceID string `path:"workspaceID" format:"uuid"`
	Session     string `cookie:"ax_session" required:"false"`
	Status      string `query:"status" enum:"all,open,resolved,escalated" default:"all"`
}

type workspaceConversationsOutput struct {
	Body struct {
		Conversations []workspaceConversation `json:"conversations"`
	}
}

// workspaceConversations powers the cross-agent Helpdesk inbox.
func (a *API) workspaceConversations(ctx context.Context, in *workspaceConversationsInput) (*workspaceConversationsOutput, error) {
	wsID, err := a.member(ctx, in.Session, in.WorkspaceID)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, `select c.id,c.agent_id,a.name,c.title,c.channel,c.status,
 coalesce((select left(m.content,240) from axiom_conversation_messages m where m.conversation_id=c.id order by m.id desc limit 1),''),
 c.visitor_name,c.visitor_email,c.created_at,c.updated_at
 from axiom_conversations c join axiom_agents a on a.id=c.agent_id
 where a.workspace_id=$1 and ($2='all' or c.status=$2)
 order by c.updated_at desc limit 200`, wsID, in.Status)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load conversations", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[workspaceConversation])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read conversations", err)
	}
	out := &workspaceConversationsOutput{}
	out.Body.Conversations = items
	return out, nil
}

func (a *API) registerConversations(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}/agents/{agentID}/conversations"
	huma.Register(api, huma.Operation{OperationID: "workspace-conversations", Method: http.MethodGet, Path: "/v1/workspaces/{workspaceID}/conversations"}, a.workspaceConversations)
	huma.Register(api, huma.Operation{OperationID: "list-conversations", Method: "GET", Path: path}, a.listConversations)
	huma.Register(api, huma.Operation{OperationID: "delete-agent-conversations", Method: "DELETE", Path: path}, a.deleteAgentConversations)
	huma.Register(api, huma.Operation{OperationID: "get-conversation-messages", Method: "GET", Path: path + "/{conversationID}/messages"}, a.conversationMessages)
	huma.Register(api, huma.Operation{OperationID: "update-conversation-status", Method: "PATCH", Path: path + "/{conversationID}"}, a.updateConversationStatus)
	huma.Register(api, huma.Operation{OperationID: "staff-reply", Method: http.MethodPost, Path: path + "/{conversationID}/messages", DefaultStatus: http.StatusCreated}, a.staffReply)
	huma.Register(api, huma.Operation{OperationID: "delete-conversation", Method: "DELETE", Path: path + "/{conversationID}"}, a.deleteConversation)
}

type deleteConversationsOutput struct {
	Body struct {
		Deleted int64 `json:"deleted"`
	}
}

func (a *API) deleteAgentConversations(ctx context.Context, in *GetInput) (*deleteConversationsOutput, error) {
	agentID, err := a.authorizedAgent(ctx, *in, true)
	if err != nil {
		return nil, err
	}
	out := &deleteConversationsOutput{}
	tag, err := a.svc.DB.Exec(ctx, "delete from axiom_conversations where agent_id=$1", agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not delete conversations", err)
	}
	out.Body.Deleted = tag.RowsAffected()
	return out, nil
}

func (a *API) saveConversationTurn(ctx context.Context, agentID uuid.UUID, existing *uuid.UUID, channel, userText, reply string, sources []chatSource, visitor *chatVisitor, regenerate ...bool) (uuid.UUID, uuid.UUID, error) {
	var messageID uuid.UUID
	visitorName, visitorEmail := "", ""
	if visitor != nil {
		visitorName = strings.TrimSpace(visitor.Name)
		visitorEmail = strings.TrimSpace(visitor.Email)
	}
	sourcesJSON, err := json.Marshal(sources)
	if err != nil {
		return uuid.Nil, uuid.Nil, err
	}
	tx, err := a.svc.DB.Begin(ctx)
	if err != nil {
		return uuid.Nil, uuid.Nil, err
	}
	defer func() { _ = tx.Rollback(ctx) }()
	var id uuid.UUID
	if existing == nil {
		title := strings.TrimSpace(userText)
		if runes := []rune(title); len(runes) > 120 {
			title = string(runes[:120])
		}
		if title == "" {
			title = "New conversation"
		}
		err = tx.QueryRow(ctx, `insert into axiom_conversations(agent_id,channel,title,visitor_name,visitor_email) values($1,$2,$3,$4,$5) returning id`,
			agentID, channel, title, visitorName, visitorEmail).Scan(&id)
	} else {
		err = tx.QueryRow(ctx, `update axiom_conversations set updated_at=now(),
 visitor_name=coalesce(nullif($4,''),visitor_name), visitor_email=coalesce(nullif($5,''),visitor_email)
 where id=$1 and agent_id=$2 and channel=$3 returning id`, *existing, agentID, channel, visitorName, visitorEmail).Scan(&id)
		if errors.Is(err, pgx.ErrNoRows) {
			return uuid.Nil, uuid.Nil, errConversationMissing
		}
	}
	if err != nil {
		return uuid.Nil, uuid.Nil, err
	}
	replaceTurn := len(regenerate) > 0 && regenerate[0]
	if replaceTurn {
		// Regenerating reuses the existing user turn: drop its last reply.
		if _, err = tx.Exec(ctx, `delete from axiom_conversation_messages where id=(select id from axiom_conversation_messages where conversation_id=$1 order by id desc limit 1) and role='assistant'`, id); err != nil {
			return uuid.Nil, uuid.Nil, err
		}
	} else if _, err = tx.Exec(ctx, `insert into axiom_conversation_messages(conversation_id,role,content) values($1,'user',$2)`, id, userText); err != nil {
		return uuid.Nil, uuid.Nil, err
	}
	if err = tx.QueryRow(ctx, `insert into axiom_conversation_messages(conversation_id,role,content,sources) values($1,'assistant',$2,$3) returning message_id`,
		id, reply, string(sourcesJSON)).Scan(&messageID); err != nil {
		return uuid.Nil, uuid.Nil, err
	}
	var workspaceID uuid.UUID
	if err = tx.QueryRow(ctx, `select workspace_id from axiom_agents where id=$1`, agentID).Scan(&workspaceID); err != nil {
		return uuid.Nil, uuid.Nil, err
	}
	if _, err = tx.Exec(ctx, `insert into axiom_credit_ledger(workspace_id,agent_id,conversation_id,kind,amount) values($1,$2,$3,'chat',1)`, workspaceID, agentID, id); err != nil {
		return uuid.Nil, uuid.Nil, err
	}
	if err = tx.Commit(ctx); err != nil {
		return uuid.Nil, uuid.Nil, err
	}
	if existing == nil {
		go a.dispatchEvent(context.Background(), agentID, "conversation.created", map[string]any{
			"conversation_id": id.String(),
			"title":           titleForDispatch(userText),
			"channel":         channel,
		})
	}
	return id, messageID, nil
}

func titleForDispatch(text string) string {
	title := strings.TrimSpace(text)
	if runes := []rune(title); len(runes) > 120 {
		return string(runes[:120])
	}
	return title
}

func (a *API) listConversations(ctx context.Context, in *GetInput) (*conversationListOutput, error) {
	agentID, err := a.authorizedAgent(ctx, *in, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, `select c.id,c.title,c.channel,c.status,
 coalesce((select left(m.content,240) from axiom_conversation_messages m where m.conversation_id=c.id order by m.id desc limit 1),''),
 c.created_at,c.updated_at,
 c.visitor_name,c.visitor_email
 from axiom_conversations c where c.agent_id=$1 order by c.updated_at desc limit 200`, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load conversations", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[conversation])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read conversations", err)
	}
	out := &conversationListOutput{}
	out.Body.Conversations = items
	return out, nil
}

func (a *API) conversationMessages(ctx context.Context, in *conversationMessagesInput) (*conversationMessagesOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, false)
	if err != nil {
		return nil, err
	}
	var exists bool
	if err = a.svc.DB.QueryRow(ctx, "select exists(select 1 from axiom_conversations where id=$1 and agent_id=$2)", in.ConversationID, agentID).Scan(&exists); err != nil {
		return nil, huma.Error500InternalServerError("Could not load conversation", err)
	}
	if !exists {
		return nil, huma.Error404NotFound("Conversation not found")
	}
	rows, err := a.svc.DB.Query(ctx, `select m.id,m.role,m.content,m.created_at,m.message_id,m.sources,m.feedback,m.author_name from axiom_conversation_messages m join axiom_conversations c on c.id=m.conversation_id where c.id=$1 and c.agent_id=$2 order by m.id`, in.ConversationID, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load messages", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[conversationMessage])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read messages", err)
	}
	out := &conversationMessagesOutput{}
	out.Body.Messages = items
	return out, nil
}

type staffReplyInput struct {
	GetInput
	ConversationID uuid.UUID `path:"conversationID" format:"uuid"`
	Body           struct {
		Content string `json:"content" minLength:"1" maxLength:"8000"`
	}
}

type staffReplyOutput struct {
	Body conversationMessage
}

// staffReply lets a human teammate answer from the Helpdesk inbox.
func (a *API) staffReply(ctx context.Context, in *staffReplyInput) (*staffReplyOutput, error) {
	wsID, role, err := a.memberRole(ctx, in.Session, in.WorkspaceID)
	if err != nil {
		return nil, err
	}
	if role != "owner" && role != "member" && role != "support" {
		return nil, huma.Error403Forbidden("You cannot reply to conversations")
	}
	agentID, err := uuid.Parse(in.AgentID)
	if err != nil {
		return nil, huma.Error422UnprocessableEntity("Invalid agent id")
	}
	content := strings.TrimSpace(in.Body.Content)
	if content == "" {
		return nil, huma.Error422UnprocessableEntity("Write a reply")
	}
	var exists bool
	if err := a.svc.DB.QueryRow(ctx, `select exists(
 select 1 from axiom_conversations c join axiom_agents a on a.id=c.agent_id
 where c.id=$1 and c.agent_id=$2 and a.workspace_id=$3)`, in.ConversationID, agentID, wsID).Scan(&exists); err != nil {
		return nil, huma.Error500InternalServerError("Could not load the conversation", err)
	}
	if !exists {
		return nil, huma.Error404NotFound("Conversation not found")
	}
	user, err := a.auth.SessionUser(ctx, in.Session)
	if err != nil {
		return nil, huma.Error401Unauthorized("Not signed in")
	}
	author := strings.TrimSpace(user.Name)
	if author == "" {
		author = "Support team"
	}
	item := conversationMessage{}
	err = a.svc.DB.QueryRow(ctx, `insert into axiom_conversation_messages(conversation_id,role,content,author_name)
 values($1,'staff',$2,$3) returning id,role,content,created_at,message_id,author_name`,
		in.ConversationID, content, author).Scan(&item.ID, &item.Role, &item.Content, &item.CreatedAt, &item.MessageID, &item.AuthorName)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not save the reply", err)
	}
	item.Sources = json.RawMessage("[]")
	if _, err := a.svc.DB.Exec(ctx, `update axiom_conversations set status='escalated', updated_at=now() where id=$1`, in.ConversationID); err != nil {
		return nil, huma.Error500InternalServerError("Could not update the conversation", err)
	}
	go a.dispatchEvent(context.Background(), agentID, "message.staff", map[string]any{
		"conversation_id": in.ConversationID.String(),
		"author":          author,
		"content":         content,
	})
	return &staffReplyOutput{Body: item}, nil
}

func (a *API) updateConversationStatus(ctx context.Context, in *conversationStatusInput) (*conversationStatusOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	var status string
	err = a.svc.DB.QueryRow(ctx, `update axiom_conversations set status=$3,updated_at=now() where id=$1 and agent_id=$2 returning status`, in.ConversationID, agentID, in.Body.Status).Scan(&status)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Conversation not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not update conversation", err)
	}
	out := &conversationStatusOutput{}
	out.Body.Status = status
	if status == "escalated" {
		go a.dispatchEvent(context.Background(), agentID, "conversation.escalated", map[string]any{
			"conversation_id": in.ConversationID.String(),
		})
	}
	return out, nil
}

func (a *API) deleteConversation(ctx context.Context, in *conversationDeleteInput) (*struct{}, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	tag, err := a.svc.DB.Exec(ctx, "delete from axiom_conversations where id=$1 and agent_id=$2", in.ConversationID, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not delete conversation", err)
	}
	if tag.RowsAffected() == 0 {
		return nil, huma.Error404NotFound("Conversation not found")
	}
	return nil, nil
}
