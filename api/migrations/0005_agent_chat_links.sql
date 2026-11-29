-- +goose Up
create table axiom_agent_chat_links (
    agent_id uuid primary key references axiom_agents(id) on delete cascade,
    public_key uuid not null unique default gen_random_uuid()
);

-- +goose Down
drop table axiom_agent_chat_links;
