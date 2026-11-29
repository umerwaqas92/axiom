-- +goose Up
create table if not exists axiom_agent_tests (
    id uuid primary key default gen_random_uuid(),
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    name text not null,
    question text not null,
    expected_text text not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (agent_id, name)
);
create index if not exists axiom_agent_tests_agent_idx on axiom_agent_tests(agent_id, created_at desc);

create table if not exists axiom_agent_test_runs (
    id bigserial primary key,
    test_id uuid not null references axiom_agent_tests(id) on delete cascade,
    passed boolean not null,
    reply text not null,
    created_at timestamptz not null default now()
);
create index if not exists axiom_agent_test_runs_latest_idx on axiom_agent_test_runs(test_id, created_at desc);

-- +goose Down
drop table if exists axiom_agent_test_runs;
drop table if exists axiom_agent_tests;
