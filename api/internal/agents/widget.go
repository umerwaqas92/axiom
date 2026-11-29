package agents

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"regexp"
	"strings"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

var hexColor = regexp.MustCompile(`^#[0-9a-fA-F]{6}$`)

const defaultWelcome = "Hi! How can I help you today?"

var defaultSuggestions = []string{
	"Where is my order?",
	"What is your return policy?",
	"I need help with my account.",
}

type widgetSettings struct {
	Title          string   `json:"title"`
	WelcomeMessage string   `json:"welcome_message"`
	AccentColor    string   `json:"accent_color"`
	Suggestions    []string `json:"suggestions"`
	LeadCapture    bool     `json:"lead_capture"`
	Placeholder    string   `json:"placeholder"`
	Footer         string   `json:"footer"`
	ShowBranding   bool     `json:"show_branding"`
	AgentName      string   `json:"agent_name,omitempty"`
}

type widgetOutput struct{ Body widgetSettings }

type widgetUpdateInput struct {
	GetInput
	Body widgetSettings
}

type publicWidgetInput struct {
	Key string `path:"key" format:"uuid"`
}

func (a *API) registerWidget(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}/agents/{agentID}/widget"
	huma.Register(api, huma.Operation{OperationID: "get-widget", Method: http.MethodGet, Path: path}, a.getWidget)
	huma.Register(api, huma.Operation{OperationID: "update-widget", Method: http.MethodPut, Path: path}, a.updateWidget)
	huma.Register(api, huma.Operation{OperationID: "public-widget", Method: http.MethodGet, Path: "/v1/chat/{key}/widget"}, a.publicWidget)
	huma.Register(api, huma.Operation{OperationID: "playground-feedback", Method: http.MethodPost, Path: "/v1/workspaces/{workspaceID}/agents/{agentID}/conversations/{conversationID}/messages/{messageID}/feedback"}, a.playgroundFeedback)
	huma.Register(api, huma.Operation{OperationID: "public-feedback", Method: http.MethodPost, Path: "/v1/chat/{key}/messages/{messageID}/feedback"}, a.publicFeedback)
}

func (s *widgetSettings) applyDefaults(agentName string) {
	s.AgentName = agentName
	if strings.TrimSpace(s.Title) == "" {
		s.Title = agentName
	}
	if strings.TrimSpace(s.WelcomeMessage) == "" {
		s.WelcomeMessage = defaultWelcome
	}
	if !hexColor.MatchString(s.AccentColor) {
		s.AccentColor = "#2F5BFF"
	}
	if len(s.Suggestions) == 0 {
		s.Suggestions = append([]string{}, defaultSuggestions...)
	}
	if strings.TrimSpace(s.Placeholder) == "" {
		s.Placeholder = "Message..."
	}
}

func scanWidget(row pgx.Row) (widgetSettings, error) {
	var item widgetSettings
	var name, title, welcome, color, placeholder, footer string
	var raw []byte
	var lead, branding bool
	err := row.Scan(&name, &title, &welcome, &color, &raw, &lead, &placeholder, &footer, &branding)
	if err != nil {
		return item, err
	}
	item = widgetSettings{Title: title, WelcomeMessage: welcome, AccentColor: color, LeadCapture: lead, Placeholder: placeholder, Footer: footer, ShowBranding: branding}
	_ = json.Unmarshal(raw, &item.Suggestions)
	item.applyDefaults(name)
	return item, nil
}

const widgetSelect = `select a.name, coalesce(w.title,''), coalesce(w.welcome_message,''),
 coalesce(w.accent_color,'#2F5BFF'), coalesce(w.suggestions,'[]'::jsonb), coalesce(w.lead_capture,false),
 coalesce(w.placeholder,'Message...'), coalesce(w.footer,''), coalesce(w.show_branding,true)`

func (a *API) getWidget(ctx context.Context, in *GetInput) (*widgetOutput, error) {
	agentID, err := a.authorizedAgent(ctx, *in, false)
	if err != nil {
		return nil, err
	}
	item, err := scanWidget(a.svc.DB.QueryRow(ctx, widgetSelect+`
 from axiom_agents a left join axiom_agent_widgets w on w.agent_id=a.id
 where a.id=$1`, agentID))
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Agent not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load widget settings", err)
	}
	return &widgetOutput{Body: item}, nil
}

func (a *API) updateWidget(ctx context.Context, in *widgetUpdateInput) (*widgetOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	body := in.Body
	body.Title = strings.TrimSpace(body.Title)
	body.WelcomeMessage = strings.TrimSpace(body.WelcomeMessage)
	body.AgentName = ""
	if body.AccentColor == "" {
		body.AccentColor = "#2F5BFF"
	}
	if !hexColor.MatchString(body.AccentColor) {
		return nil, huma.Error422UnprocessableEntity("Choose a hex color like #2F5BFF")
	}
	clean := make([]string, 0, len(body.Suggestions))
	for _, suggestion := range body.Suggestions {
		suggestion = strings.TrimSpace(suggestion)
		if suggestion == "" {
			continue
		}
		if len([]rune(suggestion)) > 120 {
			return nil, huma.Error422UnprocessableEntity("Suggested questions can be at most 120 characters")
		}
		clean = append(clean, suggestion)
	}
	if len(clean) > 6 {
		return nil, huma.Error422UnprocessableEntity("Use at most six suggested questions")
	}
	if len([]rune(body.Title)) > 120 || len([]rune(body.WelcomeMessage)) > 600 {
		return nil, huma.Error422UnprocessableEntity("Widget text is too long")
	}
	if len([]rune(body.Placeholder)) > 80 || len([]rune(body.Footer)) > 200 {
		return nil, huma.Error422UnprocessableEntity("Widget text is too long")
	}
	raw, err := json.Marshal(clean)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not save widget settings", err)
	}
	_, err = a.svc.DB.Exec(ctx, `insert into axiom_agent_widgets(agent_id,title,welcome_message,accent_color,suggestions,lead_capture,placeholder,footer,show_branding)
 values($1,$2,$3,$4,$5,$6,$7,$8,$9)
 on conflict (agent_id) do update set title=excluded.title, welcome_message=excluded.welcome_message,
 accent_color=excluded.accent_color, suggestions=excluded.suggestions, lead_capture=excluded.lead_capture,
 placeholder=excluded.placeholder, footer=excluded.footer, show_branding=excluded.show_branding, updated_at=now()`,
		agentID, body.Title, body.WelcomeMessage, body.AccentColor, string(raw), body.LeadCapture, body.Placeholder, body.Footer, body.ShowBranding)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not save widget settings", err)
	}
	body.Suggestions = clean
	item, err := scanWidget(a.svc.DB.QueryRow(ctx, widgetSelect+`
 from axiom_agents a left join axiom_agent_widgets w on w.agent_id=a.id
 where a.id=$1`, agentID))
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load widget settings", err)
	}
	return &widgetOutput{Body: item}, nil
}

func (a *API) publicWidget(ctx context.Context, in *publicWidgetInput) (*widgetOutput, error) {
	item, err := scanWidget(a.svc.DB.QueryRow(ctx, widgetSelect+`
 from axiom_agent_chat_links l join axiom_agents a on a.id=l.agent_id
 left join axiom_agent_widgets w on w.agent_id=a.id
 where l.public_key=$1`, in.Key))
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Chat link is unavailable")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load widget settings", err)
	}
	return &widgetOutput{Body: item}, nil
}

type feedbackInput struct {
	Body struct {
		MessageID uuid.UUID `json:"message_id" format:"uuid"`
		Feedback  string    `json:"feedback" enum:"up,down,none" doc:"up, down, or none to clear"`
	}
}

func feedbackValue(value string) string {
	if value == "none" {
		return ""
	}
	return value
}

func (a *API) setFeedback(ctx context.Context, messageID uuid.UUID, feedback string) error {
	_, err := a.svc.DB.Exec(ctx, `update axiom_conversation_messages set feedback=$1 where message_id=$2 and role='assistant'`, feedback, messageID)
	return err
}

type messageFeedbackInput struct {
	GetInput
	ConversationID uuid.UUID `path:"conversationID" format:"uuid"`
	MessageID      uuid.UUID `path:"messageID" format:"uuid"`
	Body           struct {
		Feedback string `json:"feedback" enum:"up,down,none"`
	}
}

type publicFeedbackInput struct {
	Key       string    `path:"key" format:"uuid"`
	MessageID uuid.UUID `path:"messageID" format:"uuid"`
	Body      struct {
		Feedback string `json:"feedback" enum:"up,down,none"`
	}
}

type feedbackOutput struct {
	Body struct {
		Feedback string `json:"feedback"`
	}
}

func (a *API) playgroundFeedback(ctx context.Context, in *messageFeedbackInput) (*feedbackOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, false)
	if err != nil {
		return nil, err
	}
	var one int
	err = a.svc.DB.QueryRow(ctx, `select 1 from axiom_conversation_messages m join axiom_conversations c on c.id=m.conversation_id
 where m.message_id=$1 and m.role='assistant' and c.agent_id=$2 and c.id=$3`, in.MessageID, agentID, in.ConversationID).Scan(&one)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Message not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not save feedback", err)
	}
	if err := a.setFeedback(ctx, in.MessageID, feedbackValue(in.Body.Feedback)); err != nil {
		return nil, huma.Error500InternalServerError("Could not save feedback", err)
	}
	return &feedbackOutput{Body: struct {
		Feedback string `json:"feedback"`
	}{Feedback: in.Body.Feedback}}, nil
}

func (a *API) publicFeedback(ctx context.Context, in *publicFeedbackInput) (*feedbackOutput, error) {
	var one int
	err := a.svc.DB.QueryRow(ctx, `select 1 from axiom_conversation_messages m
 join axiom_conversations c on c.id=m.conversation_id
 join axiom_agent_chat_links l on l.agent_id=c.agent_id
 where m.message_id=$1 and m.role='assistant' and l.public_key=$2`, in.MessageID, in.Key).Scan(&one)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Message not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not save feedback", err)
	}
	if err := a.setFeedback(ctx, in.MessageID, feedbackValue(in.Body.Feedback)); err != nil {
		return nil, huma.Error500InternalServerError("Could not save feedback", err)
	}
	return &feedbackOutput{Body: struct {
		Feedback string `json:"feedback"`
	}{Feedback: in.Body.Feedback}}, nil
}
