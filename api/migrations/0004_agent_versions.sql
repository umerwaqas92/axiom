-- +goose Up
create table axiom_agent_versions (
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    version integer not null,
    instructions text not null,
    guardrails text not null,
    temperature numeric not null,
    published_at timestamptz not null default now(),
    primary key (agent_id, version)
);

-- +goose Down
drop table axiom_agent_versions;
