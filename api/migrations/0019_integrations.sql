-- +goose Up
create table if not exists axiom_agent_integrations (
    id uuid primary key default gen_random_uuid(),
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    name text not null,
    url text not null,
    events jsonb not null default '[]'::jsonb,
    enabled boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists axiom_agent_integrations_agent_idx
    on axiom_agent_integrations(agent_id, created_at desc);

create table if not exists axiom_integration_deliveries (
    id bigserial primary key,
    integration_id uuid not null references axiom_agent_integrations(id) on delete cascade,
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    event text not null,
    status text not null,
    response text not null default '',
    created_at timestamptz not null default now()
);
create index if not exists axiom_integration_deliveries_integration_idx
    on axiom_integration_deliveries(integration_id, created_at desc);

-- +goose Down
drop table if exists axiom_integration_deliveries;
drop table if exists axiom_agent_integrations;
