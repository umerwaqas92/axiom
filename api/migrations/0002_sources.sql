-- +goose Up
create table axiom_sources (
    id uuid primary key default gen_random_uuid(),
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    kind text not null check (kind in ('text', 'qa', 'file', 'website')),
    name text not null,
    content text not null,
    answer text not null default '',
    created_at timestamptz not null default now()
);
create index axiom_sources_agent_idx on axiom_sources (agent_id, created_at desc, id);

-- +goose Down
drop table axiom_sources;
