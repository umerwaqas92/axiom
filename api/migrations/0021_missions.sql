-- +goose Up
create table if not exists axiom_agent_missions (
    id uuid primary key default gen_random_uuid(),
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    name text not null,
    goal text not null,
    schedule text not null default 'manual' check (schedule in ('manual','hourly','daily','weekly')),
    status text not null default 'active' check (status in ('active','paused')),
    next_run_at timestamptz,
    last_run_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists axiom_agent_missions_agent_idx
    on axiom_agent_missions(agent_id, created_at desc);
create index if not exists axiom_agent_missions_due_idx
    on axiom_agent_missions(next_run_at) where status = 'active';

create table if not exists axiom_mission_runs (
    id bigserial primary key,
    mission_id uuid not null references axiom_agent_missions(id) on delete cascade,
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    status text not null,
    output text not null default '',
    created_at timestamptz not null default now()
);
create index if not exists axiom_mission_runs_mission_idx
    on axiom_mission_runs(mission_id, created_at desc);

-- +goose Down
drop table if exists axiom_mission_runs;
drop table if exists axiom_agent_missions;
