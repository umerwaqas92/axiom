package agents

import (
	"context"
	"errors"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/jackc/pgx/v5"
)

type publishedVersion struct {
	Version      int       `json:"version"`
	Instructions string    `json:"instructions"`
	Guardrails   string    `json:"guardrails"`
	Temperature  float64   `json:"temperature"`
	PublishedAt  time.Time `json:"published_at"`
}

type versionOutput struct{ Body publishedVersion }
type versionList struct {
	Body struct {
		Versions []publishedVersion `json:"versions"`
	}
}

const versionFields = "version, instructions, guardrails, temperature, published_at"

func (a *API) versions(ctx context.Context, in *GetInput) (*versionList, error) {
	id, err := a.authorizedAgent(ctx, *in, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, "select "+versionFields+" from axiom_agent_versions where agent_id=$1 order by version desc", id)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load versions", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[publishedVersion])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read versions", err)
	}
	out := &versionList{}
	out.Body.Versions = items
	return out, nil
}

func (a *API) publish(ctx context.Context, in *GetInput) (*versionOutput, error) {
	id, err := a.authorizedAgent(ctx, *in, true)
	if err != nil {
		return nil, err
	}
	tx, err := a.svc.DB.Begin(ctx)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not start publication", err)
	}
	defer tx.Rollback(ctx)
	var draft instructionsBody
	err = tx.QueryRow(ctx, "select instructions,guardrails,temperature from axiom_agents where id=$1 for update", id).Scan(&draft.Instructions, &draft.Guardrails, &draft.Temperature)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read draft", err)
	}
	out := &versionOutput{}
	v := &out.Body
	err = tx.QueryRow(ctx, "select "+versionFields+" from axiom_agent_versions where agent_id=$1 order by version desc limit 1", id).Scan(&v.Version, &v.Instructions, &v.Guardrails, &v.Temperature, &v.PublishedAt)
	if err == nil && draft.Instructions == v.Instructions && draft.Guardrails == v.Guardrails && draft.Temperature == v.Temperature {
		return out, nil
	}
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error500InternalServerError("Could not read last version", err)
	}
	err = tx.QueryRow(ctx, "insert into axiom_agent_versions(agent_id,version,instructions,guardrails,temperature) values($1,$2,$3,$4,$5) returning "+versionFields, id, v.Version+1, draft.Instructions, draft.Guardrails, draft.Temperature).Scan(&v.Version, &v.Instructions, &v.Guardrails, &v.Temperature, &v.PublishedAt)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not save version", err)
	}
	if _, err = tx.Exec(ctx, "update axiom_agents set status='live' where id=$1", id); err != nil {
		return nil, huma.Error500InternalServerError("Could not publish agent", err)
	}
	if err = tx.Commit(ctx); err != nil {
		return nil, huma.Error500InternalServerError("Could not finish publication", err)
	}
	return out, nil
}
