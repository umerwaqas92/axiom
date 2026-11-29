-- +goose Up
create table if not exists axiom_agent_actions (
    id uuid primary key default gen_random_uuid(),
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    name text not null,
    description text not null default '',
    kind text not null default 'webhook' check (kind in ('webhook','collect_lead')),
    url text not null default '',
    method text not null default 'POST',
    enabled boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists axiom_agent_actions_agent_idx
    on axiom_agent_actions(agent_id, created_at desc);

create table if not exists axiom_action_runs (
    id bigserial primary key,
    action_id uuid not null references axiom_agent_actions(id) on delete cascade,
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    conversation_id uuid,
    status text not null,
    request text not null default '',
    response text not null default '',
    created_at timestamptz not null default now()
);
create index if not exists axiom_action_runs_action_idx
    on axiom_action_runs(action_id, created_at desc);

-- +goose Down
drop table if exists axiom_action_runs;
drop table if exists axiom_agent_actions;
