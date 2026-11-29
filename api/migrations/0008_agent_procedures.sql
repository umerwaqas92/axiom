-- +goose Up
create table if not exists axiom_agent_procedures (
    id uuid primary key default gen_random_uuid(),
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    name text not null,
    description text not null default '',
    steps text[] not null default '{}',
    status text not null default 'draft' check (status in ('active','draft')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (agent_id, name)
);
create index if not exists axiom_agent_procedures_active_idx
    on axiom_agent_procedures(agent_id, status, name);

-- +goose Down
drop table if exists axiom_agent_procedures;
