-- +goose Up
create table if not exists axiom_agent_test_suites (
    id bigserial primary key,
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    total int not null default 0,
    passed int not null default 0,
    results jsonb not null default '[]'::jsonb,
    created_at timestamptz not null default now()
);
create index if not exists axiom_agent_test_suites_agent_idx
    on axiom_agent_test_suites(agent_id, created_at desc);

-- +goose Down
drop table if exists axiom_agent_test_suites;
