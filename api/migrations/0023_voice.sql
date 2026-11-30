-- +goose Up
create table if not exists axiom_agent_voice (
    agent_id uuid primary key references axiom_agents(id) on delete cascade,
    provider text not null default 'openai' check (provider in ('openai','elevenlabs')),
    voice_id text not null default '',
    language text not null default 'en',
    greeting text not null default '',
    enabled boolean not null default false,
    updated_at timestamptz not null default now()
);

-- +goose Down
drop table if exists axiom_agent_voice;
