-- +goose Up
create table if not exists axiom_suggestion_dismissals (
    agent_id uuid not null references axiom_agents(id) on delete cascade,
    question_hash text not null,
    created_at timestamptz not null default now(),
    primary key (agent_id, question_hash)
);

-- +goose Down
drop table if exists axiom_suggestion_dismissals;
