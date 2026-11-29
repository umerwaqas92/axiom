package agents

import (
	"context"
	"net/http"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

// suggestion is a knowledge gap found in real conversations: a question the
// agent answered without sources, or an answer a visitor marked unhelpful.
type suggestion struct {
	Question string    `json:"question"`
	Reason   string    `json:"reason"`
	Count    int       `json:"count"`
	Sample   string    `json:"sample"`
	LastSeen time.Time `json:"last_seen"`
}

type suggestionListInput struct {
	GetInput
	Filter string `query:"filter" enum:"all,missing,unhelpful" default:"all"`
	Sort   string `query:"sort" enum:"critical,newest" default:"critical"`
}

type suggestionListOutput struct {
	Body struct {
		Suggestions []suggestion `json:"suggestions"`
	}
}

type suggestionDismissInput struct {
	GetInput
	Body struct {
		Question string `json:"question" maxLength:"4000"`
	}
}

type suggestionCreateInput struct {
	GetInput
	Body struct {
		Question string `json:"question" maxLength:"4000"`
		Answer   string `json:"answer" maxLength:"65536"`
		Name     string `json:"name,omitempty" maxLength:"160"`
	}
}

func (a *API) registerSuggestions(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}/agents/{agentID}/suggestions"
	huma.Register(api, huma.Operation{OperationID: "list-suggestions", Method: http.MethodGet, Path: path}, a.listSuggestions)
	huma.Register(api, huma.Operation{OperationID: "dismiss-suggestion", Method: http.MethodPost, Path: path + "/dismiss"}, a.dismissSuggestion)
	huma.Register(api, huma.Operation{OperationID: "create-from-suggestion", Method: http.MethodPost, Path: path + "/create"}, a.createFromSuggestion)
}

func (a *API) listSuggestions(ctx context.Context, in *suggestionListInput) (*suggestionListOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, false)
	if err != nil {
		return nil, err
	}
	order := "count desc, last_seen desc"
	if in.Sort == "newest" {
		order = "last_seen desc, count desc"
	}
	rows, err := a.svc.DB.Query(ctx, `
with turns as (
  select m.created_at, m.content as reply, m.feedback,
         coalesce(jsonb_array_length(m.sources), 0) as refs,
         prev.content as question
  from axiom_conversation_messages m
  join axiom_conversations c on c.id = m.conversation_id
  join lateral (
    select p.content
    from axiom_conversation_messages p
    where p.conversation_id = m.conversation_id and p.id < m.id and p.role = 'user'
    order by p.id desc
    limit 1
  ) prev on true
  where c.agent_id = $1 and m.role = 'assistant'
), grouped as (
  select min(btrim(question)) as question,
         case when bool_or(feedback = 'down') then 'unhelpful' else 'missing' end as reason,
         count(*)::int as count,
         (array_agg(reply order by created_at desc))[1] as sample,
         max(created_at) as last_seen,
         md5(lower(btrim(min(question)))) as hash
  from turns
  where question is not null
    and length(btrim(question)) > 8
    and btrim(question) !~* '^(hi|hello|hey|thanks|thank you|yo|good (morning|afternoon|evening))[!,. ]*$'
    and (feedback = 'down' or refs = 0)
  group by md5(lower(btrim(question)))
)
select question, reason, count, sample, last_seen
from grouped
where not exists (
        select 1 from axiom_suggestion_dismissals d
        where d.agent_id = $1 and d.question_hash = grouped.hash
      )
  and ($2 = 'all' or $2 = reason)
order by `+order+`
limit 100`, agentID, in.Filter)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load suggestions", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[suggestion])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read suggestions", err)
	}
	out := &suggestionListOutput{}
	out.Body.Suggestions = items
	return out, nil
}

func (a *API) dismissSuggestion(ctx context.Context, in *suggestionDismissInput) (*struct{}, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	question := strings.TrimSpace(in.Body.Question)
	if question == "" {
		return nil, huma.Error422UnprocessableEntity("Question is required")
	}
	_, err = a.svc.DB.Exec(ctx, `insert into axiom_suggestion_dismissals(agent_id, question_hash)
 values($1, md5(lower(btrim($2)))) on conflict do nothing`, agentID, question)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not dismiss suggestion", err)
	}
	return nil, nil
}

func (a *API) createFromSuggestion(ctx context.Context, in *suggestionCreateInput) (*sourceCreated, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	question := strings.TrimSpace(in.Body.Question)
	answer := strings.TrimSpace(in.Body.Answer)
	name := strings.TrimSpace(in.Body.Name)
	if name == "" {
		name = question
		if runes := []rune(name); len(runes) > 120 {
			name = string(runes[:120])
		}
	}
	draft := sourceDraft{Kind: "qa", Name: name, Content: question, Answer: answer}
	if err := validateSource(&draft); err != nil {
		return nil, err
	}
	pages, stored, err := prepareSource(ctx, draft)
	if err != nil {
		return nil, err
	}
	var sourceID uuid.UUID
	err = a.svc.DB.QueryRow(ctx, "insert into axiom_sources (agent_id, kind, name, content, answer) values ($1, $2, $3, $4, $5) returning id",
		agentID, draft.Kind, draft.Name, stored, draft.Answer).Scan(&sourceID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not save source", err)
	}
	a.indexSource(ctx, agentID, sourceID, draft.Name, pages)
	_, _ = a.svc.DB.Exec(ctx, `insert into axiom_suggestion_dismissals(agent_id, question_hash)
 values($1, md5(lower(btrim($2)))) on conflict do nothing`, agentID, question)
	item, err := a.getSource(ctx, agentID, sourceID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load source", err)
	}
	return &sourceCreated{Body: item}, nil
}
