-- +goose Up
alter table axiom_agent_widgets
    add column if not exists placeholder text not null default 'Message...',
    add column if not exists footer text not null default '',
    add column if not exists show_branding boolean not null default true;

-- +goose Down
alter table axiom_agent_widgets
    drop column if exists placeholder,
    drop column if exists footer,
    drop column if exists show_branding;
