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

type mission struct {
	ID         uuid.UUID  `json:"id"`
	Name       string     `json:"name"`
	Goal       string     `json:"goal"`
	Schedule   string     `json:"schedule"`
	Status     string     `json:"status"`
	NextRunAt  *time.Time `json:"next_run_at"`
	LastRunAt  *time.Time `json:"last_run_at"`
	CreatedAt  time.Time  `json:"created_at"`
	UpdatedAt  time.Time  `json:"updated_at"`
	AgentID    uuid.UUID  `json:"agent_id"`
	LastStatus string     `json:"last_status"`
	Runs       int        `json:"runs"`
}

type missionDraft struct {
	Name     string `json:"name" maxLength:"120"`
	Goal     string `json:"goal" maxLength:"4000"`
	Schedule string `json:"schedule" enum:"manual,hourly,daily,weekly"`
	Status   string `json:"status" enum:"active,paused"`
}

type missionListOutput struct {
	Body struct {
		Missions []mission `json:"missions"`
	}
}
type missionOutput struct{ Body mission }
type missionCreateInput struct {
	GetInput
	Body missionDraft
}
type missionUpdateInput struct {
	GetInput
	MissionID uuid.UUID `path:"missionID"`
	Body      missionDraft
}
type missionKey struct {
	GetInput
	MissionID uuid.UUID `path:"missionID"`
}
type missionRun struct {
	ID        int64     `json:"id"`
	Status    string    `json:"status"`
	Output    string    `json:"output"`
	CreatedAt time.Time `json:"created_at"`
}
type missionRunOutput struct{ Body missionRun }
type missionRunsOutput struct {
	Body struct {
		Runs []missionRun `json:"runs"`
	}
}

const missionColumns = `id, name, goal, schedule, status, next_run_at, last_run_at, created_at, updated_at, agent_id`

func (a *API) registerMissions(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}/agents/{agentID}/missions"
	huma.Register(api, huma.Operation{OperationID: "list-missions", Method: http.MethodGet, Path: path}, a.listMissions)
	huma.Register(api, huma.Operation{OperationID: "create-mission", Method: http.MethodPost, Path: path, DefaultStatus: http.StatusCreated}, a.createMission)
	huma.Register(api, huma.Operation{OperationID: "update-mission", Method: http.MethodPut, Path: path + "/{missionID}"}, a.updateMission)
	huma.Register(api, huma.Operation{OperationID: "delete-mission", Method: http.MethodDelete, Path: path + "/{missionID}"}, a.deleteMission)
	huma.Register(api, huma.Operation{OperationID: "run-mission", Method: http.MethodPost, Path: path + "/{missionID}/run"}, a.runMissionNow)
	huma.Register(api, huma.Operation{OperationID: "mission-runs", Method: http.MethodGet, Path: path + "/{missionID}/runs"}, a.missionRuns)
}

func missionInterval(schedule string) time.Duration {
	switch schedule {
	case "hourly":
		return time.Hour
	case "daily":
		return 24 * time.Hour
	case "weekly":
		return 7 * 24 * time.Hour
	}
	return 0
}

func nextMissionRun(schedule string) *time.Time {
	interval := missionInterval(schedule)
	if interval == 0 {
		return nil
	}
	next := time.Now().Add(interval)
	return &next
}

func validateMission(draft *missionDraft) error {
	draft.Name = strings.TrimSpace(draft.Name)
	draft.Goal = strings.TrimSpace(draft.Goal)
	if draft.Name == "" || draft.Goal == "" {
		return huma.Error422UnprocessableEntity("Name the mission and describe its goal")
	}
	if draft.Schedule == "" {
		draft.Schedule = "manual"
	}
	if draft.Status == "" {
		draft.Status = "active"
	}
	return nil
}

func (a *API) listMissions(ctx context.Context, in *GetInput) (*missionListOutput, error) {
	agentID, err := a.authorizedAgent(ctx, *in, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, `select `+missionColumns+`,
 coalesce((select r.status from axiom_mission_runs r where r.mission_id=axiom_agent_missions.id order by r.id desc limit 1),''),
 coalesce((select count(*) from axiom_mission_runs r where r.mission_id=axiom_agent_missions.id),0)
 from axiom_agent_missions where agent_id=$1 order by created_at desc`, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load missions", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[mission])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read missions", err)
	}
	out := &missionListOutput{}
	out.Body.Missions = items
	return out, nil
}

func (a *API) createMission(ctx context.Context, in *missionCreateInput) (*missionOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	draft := in.Body
	if err := validateMission(&draft); err != nil {
		return nil, err
	}
	next := nextMissionRun(draft.Schedule)
	if draft.Status != "active" {
		next = nil
	}
	item := mission{}
	err = a.svc.DB.QueryRow(ctx, `insert into axiom_agent_missions(agent_id,name,goal,schedule,status,next_run_at)
 values($1,$2,$3,$4,$5,$6) returning `+missionColumns,
		agentID, draft.Name, draft.Goal, draft.Schedule, draft.Status, next).Scan(
		&item.ID, &item.Name, &item.Goal, &item.Schedule, &item.Status, &item.NextRunAt, &item.LastRunAt, &item.CreatedAt, &item.UpdatedAt, &item.AgentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not create mission", err)
	}
	return &missionOutput{Body: item}, nil
}

func (a *API) updateMission(ctx context.Context, in *missionUpdateInput) (*missionOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	draft := in.Body
	if err := validateMission(&draft); err != nil {
		return nil, err
	}
	next := nextMissionRun(draft.Schedule)
	if draft.Status != "active" {
		next = nil
	}
	item := mission{}
	err = a.svc.DB.QueryRow(ctx, `update axiom_agent_missions
 set name=$3,goal=$4,schedule=$5,status=$6,next_run_at=$7,updated_at=now()
 where agent_id=$1 and id=$2 returning `+missionColumns,
		agentID, in.MissionID, draft.Name, draft.Goal, draft.Schedule, draft.Status, next).Scan(
		&item.ID, &item.Name, &item.Goal, &item.Schedule, &item.Status, &item.NextRunAt, &item.LastRunAt, &item.CreatedAt, &item.UpdatedAt, &item.AgentID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Mission not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not update mission", err)
	}
	return &missionOutput{Body: item}, nil
}

func (a *API) deleteMission(ctx context.Context, in *missionKey) (*struct{}, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	if _, err := a.svc.DB.Exec(ctx, "delete from axiom_agent_missions where agent_id=$1 and id=$2", agentID, in.MissionID); err != nil {
		return nil, huma.Error500InternalServerError("Could not delete mission", err)
	}
	return nil, nil
}

func (a *API) mission(ctx context.Context, agentID, missionID uuid.UUID) (mission, error) {
	item := mission{}
	err := a.svc.DB.QueryRow(ctx, "select "+missionColumns+" from axiom_agent_missions where agent_id=$1 and id=$2", agentID, missionID).
		Scan(&item.ID, &item.Name, &item.Goal, &item.Schedule, &item.Status, &item.NextRunAt, &item.LastRunAt, &item.CreatedAt, &item.UpdatedAt, &item.AgentID)
	return item, err
}

// missionSnapshot gathers the facts a scheduled mission may report on.
func (a *API) missionSnapshot(ctx context.Context, agentID uuid.UUID) map[string]any {
	snapshot := map[string]any{}
	var name, status string
	_ = a.svc.DB.QueryRow(ctx, `select name,status from axiom_agents where id=$1`, agentID).Scan(&name, &status)
	snapshot["agent"] = map[string]string{"name": name, "status": status}

	var total, open, resolved, escalated int
	_ = a.svc.DB.QueryRow(ctx, `select count(*),
 count(*) filter (where status='open'),
 count(*) filter (where status='resolved'),
 count(*) filter (where status='escalated')
 from axiom_conversations where agent_id=$1 and created_at >= now() - interval '7 days'`, agentID).
		Scan(&total, &open, &resolved, &escalated)
	snapshot["conversations_7d"] = map[string]int{"total": total, "open": open, "resolved": resolved, "escalated": escalated}

	var up, down, withSources, withoutSources int
	_ = a.svc.DB.QueryRow(ctx, `select
 count(*) filter (where m.feedback='up'),
 count(*) filter (where m.feedback='down'),
 count(*) filter (where coalesce(jsonb_array_length(m.sources),0) > 0),
 count(*) filter (where coalesce(jsonb_array_length(m.sources),0) = 0)
 from axiom_conversation_messages m join axiom_conversations c on c.id=m.conversation_id
 where c.agent_id=$1 and m.role='assistant' and c.created_at >= now() - interval '7 days'`, agentID).
		Scan(&up, &down, &withSources, &withoutSources)
	snapshot["feedback_7d"] = map[string]int{"up": up, "down": down}
	snapshot["grounded_7d"] = map[string]int{"with_sources": withSources, "without_sources": withoutSources}

	var sourceCount, sourceBytes int
	_ = a.svc.DB.QueryRow(ctx, `select count(*), coalesce(sum(octet_length(content)+octet_length(answer)),0)
 from axiom_sources where agent_id=$1`, agentID).Scan(&sourceCount, &sourceBytes)
	snapshot["sources"] = map[string]int{"count": sourceCount, "bytes": sourceBytes}

	var testCount, suiteTotal, suitePassed int
	_ = a.svc.DB.QueryRow(ctx, `select count(*) from axiom_agent_tests where agent_id=$1`, agentID).Scan(&testCount)
	tests := map[string]any{"count": testCount}
	if err := a.svc.DB.QueryRow(ctx, `select total,passed from axiom_agent_test_suites where agent_id=$1 order by created_at desc,id desc limit 1`, agentID).
		Scan(&suiteTotal, &suitePassed); err == nil {
		tests["latest_suite"] = map[string]int{"total": suiteTotal, "passed": suitePassed}
	}
	snapshot["tests"] = tests

	rows, err := a.svc.DB.Query(ctx, `select title,status,channel from axiom_conversations
 where agent_id=$1 order by updated_at desc limit 8`, agentID)
	if err == nil {
		recent := make([]map[string]string, 0, 8)
		for rows.Next() {
			var title, state, channel string
			if rows.Scan(&title, &state, &channel) == nil {
				recent = append(recent, map[string]string{"title": truncateText(title, 120), "status": state, "channel": channel})
			}
		}
		rows.Close()
		snapshot["recent_conversations"] = recent
	}

	// Unanswered questions are the most useful input for a knowledge review.
	openRows, openErr := a.svc.DB.Query(ctx, `with turns as (
 select m.created_at, coalesce(jsonb_array_length(m.sources),0) as refs, m.feedback,
        prev.content as question
 from axiom_conversation_messages m
 join axiom_conversations c on c.id=m.conversation_id
 join lateral (
   select p.content from axiom_conversation_messages p
   where p.conversation_id=m.conversation_id and p.id<m.id and p.role='user'
   order by p.id desc limit 1
 ) prev on true
 where c.agent_id=$1 and m.role='assistant' and m.created_at >= now() - interval '7 days'
)
select btrim(question) as question, count(*)::int
from turns
where question is not null and length(btrim(question)) > 8 and (feedback='down' or refs=0)
group by 1 order by 2 desc limit 8`, agentID)
	if openErr == nil {
		gaps := make([]map[string]any, 0)
		for openRows.Next() {
			var question string
			var count int
			if openRows.Scan(&question, &count) == nil {
				gaps = append(gaps, map[string]any{"question": question, "count": count})
			}
		}
		openRows.Close()
		snapshot["knowledge_gaps_7d"] = gaps
	}
	return snapshot
}

func (a *API) runMission(ctx context.Context, item mission) (missionRun, error) {
	snapshot := a.missionSnapshot(ctx, item.AgentID)
	encoded, err := json.Marshal(snapshot)
	if err != nil {
		return missionRun{}, err
	}
	system := `You are running the scheduled mission "` + item.Name + `" for a customer-experience agent.
Mission goal: ` + item.Goal + `
Use only the snapshot below. Produce a concise report (under 220 words) with: 1) what you found, 2) the most important issue, 3) concrete next steps with the page to use.
If nothing needs attention, say so plainly. Do not invent numbers.
Snapshot: ` + string(encoded)

	out, err := completeChat(ctx, []chatTurn{
		{Role: "system", Content: system},
		{Role: "user", Content: "Run the mission and write the report."},
	}, 0.2)
	status, output := "ok", ""
	if err != nil {
		status, output = "error", err.Error()
	} else {
		output = truncateText(strings.TrimSpace(out.Body.Reply), 6000)
	}
	run := missionRun{}
	err = a.svc.DB.QueryRow(ctx, `insert into axiom_mission_runs(mission_id,agent_id,status,output)
 values($1,$2,$3,$4) returning id,status,output,created_at`, item.ID, item.AgentID, status, output).
		Scan(&run.ID, &run.Status, &run.Output, &run.CreatedAt)
	if err != nil {
		return missionRun{}, err
	}
	_, _ = a.svc.DB.Exec(ctx, `update axiom_agent_missions set last_run_at=now(), updated_at=now() where id=$1`, item.ID)
	if status == "error" {
		return run, errors.New(output)
	}
	return run, nil
}

func (a *API) runMissionNow(ctx context.Context, in *missionKey) (*missionRunOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	item, err := a.mission(ctx, agentID, in.MissionID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Mission not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load mission", err)
	}
	run, err := a.runMission(ctx, item)
	if err != nil && run.Status != "error" {
		return nil, huma.Error500InternalServerError("Could not run mission", err)
	}
	return &missionRunOutput{Body: run}, nil
}

func (a *API) missionRuns(ctx context.Context, in *missionKey) (*missionRunsOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, `select id,status,output,created_at from axiom_mission_runs
 where mission_id=$1 and agent_id=$2 order by id desc limit 50`, in.MissionID, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load mission runs", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[missionRun])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read mission runs", err)
	}
	out := &missionRunsOutput{}
	out.Body.Runs = items
	return out, nil
}

// startMissions runs due missions in the background while the API is up.
func (a *API) startMissions() {
	go func() {
		ticker := time.NewTicker(45 * time.Second)
		defer ticker.Stop()
		for range ticker.C {
			a.runScheduledMissions()
		}
	}()
}

func (a *API) runScheduledMissions() {
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	rows, err := a.svc.DB.Query(ctx, `select `+missionColumns+`, ''::text, 0 from axiom_agent_missions
 where status='active' and schedule<>'manual' and next_run_at is not null and next_run_at <= now()
 order by next_run_at limit 5`)
	if err != nil {
		return
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[mission])
	if err != nil {
		return
	}
	for _, item := range items {
		next := nextMissionRun(item.Schedule)
		tag, err := a.svc.DB.Exec(ctx, `update axiom_agent_missions set next_run_at=$2, updated_at=now()
 where id=$1 and status='active' and next_run_at <= now()`, item.ID, next)
		if err != nil || tag.RowsAffected() == 0 {
			continue
		}
		go func(mission mission) {
			runCtx, runCancel := context.WithTimeout(context.Background(), 90*time.Second)
			defer runCancel()
			_, _ = a.runMission(runCtx, mission)
		}(item)
	}
}
