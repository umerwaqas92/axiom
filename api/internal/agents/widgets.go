package agents

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type widgetField struct {
	Name     string `json:"name"`
	Label    string `json:"label"`
	Type     string `json:"type"`
	Required bool   `json:"required"`
}

type chatWidget struct {
	ID          uuid.UUID     `json:"id"`
	Name        string        `json:"name"`
	Kind        string        `json:"kind"`
	Title       string        `json:"title"`
	Body        string        `json:"body"`
	ButtonLabel string        `json:"button_label"`
	URL         string        `json:"url"`
	Fields      []widgetField `json:"fields"`
	Enabled     bool          `json:"enabled"`
	CreatedAt   time.Time     `json:"created_at"`
	UpdatedAt   time.Time     `json:"updated_at"`
	Submissions int           `json:"submissions"`
}

type widgetDraft struct {
	Name        string        `json:"name" maxLength:"80"`
	Kind        string        `json:"kind" enum:"card,form"`
	Title       string        `json:"title" maxLength:"120"`
	Body        string        `json:"body" maxLength:"600"`
	ButtonLabel string        `json:"button_label" maxLength:"60"`
	URL         string        `json:"url" maxLength:"2000"`
	Fields      []widgetField `json:"fields" maxItems:"8"`
	Enabled     bool          `json:"enabled"`
}

type widgetListOutput struct {
	Body struct {
		Widgets []chatWidget `json:"widgets"`
	}
}
type chatWidgetOutput struct{ Body chatWidget }
type chatWidgetCreateInput struct {
	GetInput
	Body widgetDraft
}
type chatWidgetUpdateInput struct {
	GetInput
	WidgetID uuid.UUID `path:"widgetID"`
	Body     widgetDraft
}
type chatWidgetKey struct {
	GetInput
	WidgetID uuid.UUID `path:"widgetID"`
}
type chatWidgetSubmitInput struct {
	GetInput
	WidgetID uuid.UUID `path:"widgetID"`
	Body     struct {
		Values         map[string]string `json:"values"`
		ConversationID *uuid.UUID        `json:"conversation_id,omitempty"`
	}
}
type chatWidgetSubmitOutput struct {
	Body struct {
		OK bool `json:"ok"`
	}
}
type widgetSubmission struct {
	ID             int64             `json:"id"`
	Values         map[string]string `json:"values"`
	ConversationID *uuid.UUID        `json:"conversation_id"`
	CreatedAt      time.Time         `json:"created_at"`
}
type widgetSubmissionsOutput struct {
	Body struct {
		Submissions []widgetSubmission `json:"submissions"`
	}
}

const widgetColumns = `id, name, kind, title, body, button_label, url, fields, enabled, created_at, updated_at`

func (a *API) registerWidgets(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}/agents/{agentID}/widgets"
	huma.Register(api, huma.Operation{OperationID: "list-chat-widgets", Method: http.MethodGet, Path: path}, a.listChatWidgets)
	huma.Register(api, huma.Operation{OperationID: "create-chat-widget", Method: http.MethodPost, Path: path, DefaultStatus: http.StatusCreated}, a.createChatWidget)
	huma.Register(api, huma.Operation{OperationID: "update-chat-widget", Method: http.MethodPut, Path: path + "/{widgetID}"}, a.updateChatWidget)
	huma.Register(api, huma.Operation{OperationID: "delete-chat-widget", Method: http.MethodDelete, Path: path + "/{widgetID}"}, a.deleteChatWidget)
	huma.Register(api, huma.Operation{OperationID: "submit-chat-widget", Method: http.MethodPost, Path: path + "/{widgetID}/submit"}, a.submitChatWidget)
	huma.Register(api, huma.Operation{OperationID: "chat-widget-submissions", Method: http.MethodGet, Path: path + "/{widgetID}/submissions"}, a.widgetSubmissions)
	huma.Register(api, huma.Operation{OperationID: "public-submit-widget", Method: http.MethodPost, Path: "/v1/chat/{key}/widgets/{widgetID}/submit"}, a.publicSubmitWidget)
}

func (a *API) listChatWidgets(ctx context.Context, in *GetInput) (*widgetListOutput, error) {
	agentID, err := a.authorizedAgent(ctx, *in, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, `select `+widgetColumns+`,
 coalesce((select count(*) from axiom_chat_widget_submissions s where s.widget_id=axiom_chat_widgets.id),0)
 from axiom_chat_widgets where agent_id=$1 order by created_at desc`, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load widgets", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[chatWidget])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read widgets", err)
	}
	out := &widgetListOutput{}
	out.Body.Widgets = items
	return out, nil
}

func validateWidget(draft *widgetDraft) error {
	draft.Name = strings.TrimSpace(draft.Name)
	draft.Title = strings.TrimSpace(draft.Title)
	draft.Body = strings.TrimSpace(draft.Body)
	draft.ButtonLabel = strings.TrimSpace(draft.ButtonLabel)
	draft.URL = strings.TrimSpace(draft.URL)
	if draft.Kind == "" {
		draft.Kind = "card"
	}
	if draft.Name == "" || draft.Title == "" {
		return huma.Error422UnprocessableEntity("Name and title are required")
	}
	if draft.Kind == "form" {
		if len(draft.Fields) == 0 {
			return huma.Error422UnprocessableEntity("Forms need at least one field")
		}
		for index := range draft.Fields {
			field := &draft.Fields[index]
			field.Label = strings.TrimSpace(field.Label)
			field.Name = strings.TrimSpace(field.Name)
			if field.Name == "" {
				field.Name = slugName(field.Label)
			}
			if field.Label == "" || field.Name == "" {
				return huma.Error422UnprocessableEntity("Every form field needs a label")
			}
			switch field.Type {
			case "", "text":
				field.Type = "text"
			case "email", "tel", "number":
			default:
				return huma.Error422UnprocessableEntity("Unsupported field type")
			}
		}
	} else {
		draft.Fields = []widgetField{}
	}
	if draft.URL != "" {
		link, err := url.Parse(draft.URL)
		if err != nil || (link.Scheme != "http" && link.Scheme != "https") || link.Hostname() == "" {
			return huma.Error422UnprocessableEntity("Enter an HTTP or HTTPS link")
		}
	}
	if draft.ButtonLabel == "" {
		draft.ButtonLabel = "Continue"
	}
	return nil
}

func slugName(label string) string {
	var b strings.Builder
	previousUnderscore := false
	for _, r := range strings.ToLower(label) {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
			previousUnderscore = false
		} else if !previousUnderscore && b.Len() > 0 {
			b.WriteRune('_')
			previousUnderscore = true
		}
	}
	return strings.Trim(b.String(), "_")
}

func (a *API) createChatWidget(ctx context.Context, in *chatWidgetCreateInput) (*chatWidgetOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	draft := in.Body
	if err := validateWidget(&draft); err != nil {
		return nil, err
	}
	fields, _ := json.Marshal(draft.Fields)
	item := chatWidget{}
	err = a.svc.DB.QueryRow(ctx, `insert into axiom_chat_widgets(agent_id,name,kind,title,body,button_label,url,fields,enabled)
 values($1,$2,$3,$4,$5,$6,$7,$8,$9) returning `+widgetColumns,
		agentID, draft.Name, draft.Kind, draft.Title, draft.Body, draft.ButtonLabel, draft.URL, string(fields), draft.Enabled).Scan(
		&item.ID, &item.Name, &item.Kind, &item.Title, &item.Body, &item.ButtonLabel, &item.URL, &item.Fields, &item.Enabled, &item.CreatedAt, &item.UpdatedAt)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not create widget", err)
	}
	return &chatWidgetOutput{Body: item}, nil
}

func (a *API) updateChatWidget(ctx context.Context, in *chatWidgetUpdateInput) (*chatWidgetOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	draft := in.Body
	if err := validateWidget(&draft); err != nil {
		return nil, err
	}
	fields, _ := json.Marshal(draft.Fields)
	item := chatWidget{}
	err = a.svc.DB.QueryRow(ctx, `update axiom_chat_widgets
 set name=$3,kind=$4,title=$5,body=$6,button_label=$7,url=$8,fields=$9,enabled=$10,updated_at=now()
 where agent_id=$1 and id=$2 returning `+widgetColumns,
		agentID, in.WidgetID, draft.Name, draft.Kind, draft.Title, draft.Body, draft.ButtonLabel, draft.URL, string(fields), draft.Enabled).Scan(
		&item.ID, &item.Name, &item.Kind, &item.Title, &item.Body, &item.ButtonLabel, &item.URL, &item.Fields, &item.Enabled, &item.CreatedAt, &item.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Widget not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not update widget", err)
	}
	return &chatWidgetOutput{Body: item}, nil
}

func (a *API) deleteChatWidget(ctx context.Context, in *chatWidgetKey) (*struct{}, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	if _, err := a.svc.DB.Exec(ctx, "delete from axiom_chat_widgets where agent_id=$1 and id=$2", agentID, in.WidgetID); err != nil {
		return nil, huma.Error500InternalServerError("Could not delete widget", err)
	}
	return nil, nil
}

func (a *API) widget(ctx context.Context, agentID, widgetID uuid.UUID) (chatWidget, error) {
	item := chatWidget{}
	err := a.svc.DB.QueryRow(ctx, "select "+widgetColumns+" from axiom_chat_widgets where agent_id=$1 and id=$2", agentID, widgetID).
		Scan(&item.ID, &item.Name, &item.Kind, &item.Title, &item.Body, &item.ButtonLabel, &item.URL, &item.Fields, &item.Enabled, &item.CreatedAt, &item.UpdatedAt)
	return item, err
}

func (a *API) saveWidgetSubmission(ctx context.Context, widgetID, agentID uuid.UUID, convID *uuid.UUID, values map[string]string) error {
	encoded, err := json.Marshal(values)
	if err != nil {
		return err
	}
	_, err = a.svc.DB.Exec(ctx, `insert into axiom_chat_widget_submissions(widget_id,agent_id,conversation_id,values)
 values($1,$2,$3,$4)`, widgetID, agentID, convID, string(encoded))
	return err
}

func (a *API) submitChatWidget(ctx context.Context, in *chatWidgetSubmitInput) (*chatWidgetSubmitOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	if _, err := a.widget(ctx, agentID, in.WidgetID); errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Widget not found")
	} else if err != nil {
		return nil, huma.Error500InternalServerError("Could not load widget", err)
	}
	if len(in.Body.Values) == 0 {
		return nil, huma.Error422UnprocessableEntity("Fill in the form")
	}
	if err := a.saveWidgetSubmission(ctx, in.WidgetID, agentID, in.Body.ConversationID, in.Body.Values); err != nil {
		return nil, huma.Error500InternalServerError("Could not save the submission", err)
	}
	out := &chatWidgetSubmitOutput{}
	out.Body.OK = true
	return out, nil
}

type publicChatWidgetSubmitInput struct {
	Key        string    `path:"key" format:"uuid"`
	WidgetID   uuid.UUID `path:"widgetID"`
	WidgetHost string    `header:"X-Widget-Host"`
	Body       struct {
		Values         map[string]string `json:"values"`
		ConversationID *uuid.UUID        `json:"conversation_id,omitempty"`
	}
}

func (a *API) publicSubmitWidget(ctx context.Context, in *publicChatWidgetSubmitInput) (*chatWidgetSubmitOutput, error) {
	if err := a.checkWidgetDomain(ctx, in.Key, in.WidgetHost); err != nil {
		return nil, err
	}
	var agentID uuid.UUID
	err := a.svc.DB.QueryRow(ctx, `select agent_id from axiom_agent_chat_links where public_key=$1`, in.Key).Scan(&agentID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Chat link is unavailable")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load chat", err)
	}
	if _, err := a.widget(ctx, agentID, in.WidgetID); errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Widget not found")
	} else if err != nil {
		return nil, huma.Error500InternalServerError("Could not load widget", err)
	}
	if len(in.Body.Values) == 0 {
		return nil, huma.Error422UnprocessableEntity("Fill in the form")
	}
	if err := a.saveWidgetSubmission(ctx, in.WidgetID, agentID, in.Body.ConversationID, in.Body.Values); err != nil {
		return nil, huma.Error500InternalServerError("Could not save the submission", err)
	}
	out := &chatWidgetSubmitOutput{}
	out.Body.OK = true
	return out, nil
}

func (a *API) widgetSubmissions(ctx context.Context, in *chatWidgetKey) (*widgetSubmissionsOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, `select id,values,conversation_id,created_at from axiom_chat_widget_submissions
 where widget_id=$1 and agent_id=$2 order by id desc limit 50`, in.WidgetID, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load submissions", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[widgetSubmission])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read submissions", err)
	}
	out := &widgetSubmissionsOutput{}
	out.Body.Submissions = items
	return out, nil
}
