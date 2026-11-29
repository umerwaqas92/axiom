-- +goose Up
alter table axiom_agents add column instructions text not null default '';
alter table axiom_agents add column guardrails text not null default '';
alter table axiom_agents add column temperature numeric not null default 0.3 check (temperature between 0 and 1);

-- +goose Down
alter table axiom_agents drop column temperature, drop column guardrails, drop column instructions;
