-- +goose Up
alter table axiom_sources
    add column if not exists updated_at timestamptz not null default now(),
    add column if not exists chunks integer not null default 0,
    add column if not exists indexed_at timestamptz,
    add column if not exists index_error text not null default '';

create index if not exists axiom_sources_agent_updated_idx on axiom_sources (agent_id, updated_at desc);

-- +goose Down
alter table axiom_sources
    drop column if exists index_error,
    drop column if exists indexed_at,
    drop column if exists chunks,
    drop column if exists updated_at;
