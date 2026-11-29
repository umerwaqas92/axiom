package agents

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

const defaultSpamRules = `Flag messages that contain:
1. Three or more links.
2. Long runs of repeated characters or random keyboard mashing.
3. Mostly uppercase shouting with no real question.`

type guardrails struct {
	RateLimit   int    `json:"rate_limit"`
	RateWindow  int    `json:"rate_window"`
	RateMessage string `json:"rate_message"`
	SpamEnabled bool   `json:"spam_enabled"`
	SpamRules   string `json:"spam_rules"`
	BlockedList string `json:"blocked_list"`
}

type guardrailsOutput struct{ Body guardrails }

type guardrailsInput struct {
	GetInput
	Body guardrails
}

func (a *API) registerGuardrails(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}/agents/{agentID}/guardrails"
	huma.Register(api, huma.Operation{OperationID: "get-guardrails", Method: http.MethodGet, Path: path}, a.getGuardrails)
	huma.Register(api, huma.Operation{OperationID: "update-guardrails", Method: http.MethodPut, Path: path}, a.updateGuardrails)
}

func (g *guardrails) applyDefaults() {
	if g.RateWindow <= 0 {
		g.RateWindow = 60
	}
	if g.RateLimit < 0 {
		g.RateLimit = 0
	}
	if strings.TrimSpace(g.SpamRules) == "" {
		g.SpamRules = defaultSpamRules
	}
}

func (a *API) loadGuardrails(ctx context.Context, agentID uuid.UUID) (guardrails, error) {
	item := guardrails{}
	err := a.svc.DB.QueryRow(ctx, `select rate_limit, rate_window, rate_message, spam_enabled, spam_rules, blocked_words
 from axiom_agent_guardrails where agent_id=$1`, agentID).
		Scan(&item.RateLimit, &item.RateWindow, &item.RateMessage, &item.SpamEnabled, &item.SpamRules, &item.BlockedList)
	if errors.Is(err, pgx.ErrNoRows) {
		item.applyDefaults()
		return item, nil
	}
	if err != nil {
		return item, err
	}
	item.applyDefaults()
	return item, nil
}

func (a *API) getGuardrails(ctx context.Context, in *GetInput) (*guardrailsOutput, error) {
	agentID, err := a.authorizedAgent(ctx, *in, false)
	if err != nil {
		return nil, err
	}
	item, err := a.loadGuardrails(ctx, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load guardrails", err)
	}
	return &guardrailsOutput{Body: item}, nil
}

func (a *API) updateGuardrails(ctx context.Context, in *guardrailsInput) (*guardrailsOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	body := in.Body
	body.applyDefaults()
	if body.RateLimit > 100 || body.RateWindow > 86400 {
		return nil, huma.Error422UnprocessableEntity("Rate limits are too large")
	}
	if len([]rune(body.RateMessage)) > 200 || len([]rune(body.SpamRules)) > 4000 || len([]rune(body.BlockedList)) > 4000 {
		return nil, huma.Error422UnprocessableEntity("Guardrail text is too long")
	}
	_, err = a.svc.DB.Exec(ctx, `insert into axiom_agent_guardrails
 (agent_id, rate_limit, rate_window, rate_message, spam_enabled, spam_rules, blocked_words)
 values($1,$2,$3,$4,$5,$6,$7)
 on conflict (agent_id) do update set rate_limit=excluded.rate_limit, rate_window=excluded.rate_window,
 rate_message=excluded.rate_message, spam_enabled=excluded.spam_enabled, spam_rules=excluded.spam_rules,
 blocked_words=excluded.blocked_words, updated_at=now()`,
		agentID, body.RateLimit, body.RateWindow, body.RateMessage, body.SpamEnabled, body.SpamRules, body.BlockedList)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not save guardrails", err)
	}
	return &guardrailsOutput{Body: body}, nil
}

// --- enforcement -------------------------------------------------------

var (
	limitMu   sync.Mutex
	limitHits = map[string][]time.Time{}
)

// hasRepeatedRun reports a run of the same character, e.g. "aaaaaaaaaaaa".
func hasRepeatedRun(text string, min int) bool {
	run := 1
	var prev rune
	for index, r := range text {
		if index > 0 && r == prev {
			run++
		} else {
			run = 1
		}
		if run >= min {
			return true
		}
		prev = r
	}
	return false
}

func rateLimited(key string, limit, window int) bool {
	if limit <= 0 {
		return false
	}
	now := time.Now()
	cutoff := now.Add(-time.Duration(window) * time.Second)
	limitMu.Lock()
	defer limitMu.Unlock()
	hits := limitHits[key]
	kept := hits[:0]
	for _, hit := range hits {
		if hit.After(cutoff) {
			kept = append(kept, hit)
		}
	}
	if len(kept) >= limit {
		limitHits[key] = kept
		return true
	}
	limitHits[key] = append(kept, now)
	return false
}

func looksLikeSpam(text string, rules string) bool {
	if strings.Count(text, "http://")+strings.Count(text, "https://") >= 3 {
		return true
	}
	if hasRepeatedRun(text, 12) {
		return true
	}
	letters := []rune(text)
	if len(letters) > 40 {
		upper := 0
		for _, r := range letters {
			if r >= 'A' && r <= 'Z' {
				upper++
			}
		}
		if float64(upper)/float64(len(letters)) > 0.7 {
			return true
		}
	}
	if strings.Contains(strings.ToLower(rules), "gibberish") && hasRepeatedRun(text, 12) {
		return true
	}
	return false
}

// checkPublicMessage enforces rate limits, blocklists, and spam checks before
// a message reaches the model. key scopes the rate limiter to one chat link.
func (a *API) checkPublicMessage(ctx context.Context, agentID uuid.UUID, key, text string) error {
	guard, err := a.loadGuardrails(ctx, agentID)
	if err != nil {
		return nil // never block chat when guardrails cannot be read
	}
	if rateLimited("chat:"+key, guard.RateLimit, guard.RateWindow) && guard.RateLimit > 0 {
		message := strings.TrimSpace(guard.RateMessage)
		if message == "" {
			message = "You're sending messages too quickly. Please wait a moment and try again."
		}
		return huma.Error429TooManyRequests(message)
	}
	lowered := strings.ToLower(text)
	for _, word := range strings.FieldsFunc(guard.BlockedList, func(r rune) bool {
		return r == '\n' || r == ',' || r == ';'
	}) {
		word = strings.TrimSpace(word)
		if word != "" && strings.Contains(lowered, strings.ToLower(word)) {
			return huma.Error422UnprocessableEntity("This message contains a blocked term.")
		}
	}
	if guard.SpamEnabled && looksLikeSpam(text, guard.SpamRules) {
		return huma.Error422UnprocessableEntity("This message was flagged as spam.")
	}
	return nil
}
