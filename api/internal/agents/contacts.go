package agents

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

type contact struct {
	ID         uuid.UUID `json:"id"`
	Name       string    `json:"name"`
	Email      string    `json:"email"`
	ExternalID string    `json:"external_id"`
	Phone      string    `json:"phone"`
	Plan       string    `json:"plan"`
	CreatedAt  time.Time `json:"created_at"`
}

type contactsInput struct{ GetInput }
type contactsOutput struct {
	Body struct {
		Contacts []contact `json:"contacts"`
	}
}
type contactCreateInput struct {
	GetInput
	Body struct {
		Name       string `json:"name" maxLength:"160"`
		Email      string `json:"email" maxLength:"320"`
		ExternalID string `json:"external_id" maxLength:"200"`
		Phone      string `json:"phone" maxLength:"80"`
		Plan       string `json:"plan" maxLength:"120"`
	}
}
type contactCreated struct{ Body contact }
type contactKey struct {
	GetInput
	ContactID uuid.UUID `path:"contactID"`
}

const contactColumns = "id,name,email,coalesce(external_id,''),phone,plan,created_at"

func (a *API) registerContacts(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}/agents/{agentID}/contacts"
	huma.Register(api, huma.Operation{OperationID: "list-contacts", Method: http.MethodGet, Path: path}, a.listContacts)
	huma.Register(api, huma.Operation{OperationID: "create-contact", Method: http.MethodPost, Path: path, DefaultStatus: http.StatusCreated}, a.createContact)
	huma.Register(api, huma.Operation{OperationID: "delete-contact", Method: http.MethodDelete, Path: path + "/{contactID}"}, a.deleteContact)
}

func (a *API) listContacts(ctx context.Context, in *contactsInput) (*contactsOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, "select "+contactColumns+" from axiom_contacts where agent_id=$1 order by created_at desc,id", agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load contacts", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[contact])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read contacts", err)
	}
	out := &contactsOutput{}
	out.Body.Contacts = items
	return out, nil
}

func (a *API) createContact(ctx context.Context, in *contactCreateInput) (*contactCreated, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	b := in.Body
	b.Name, b.Email, b.ExternalID = strings.TrimSpace(b.Name), strings.TrimSpace(b.Email), strings.TrimSpace(b.ExternalID)
	b.Phone, b.Plan = strings.TrimSpace(b.Phone), strings.TrimSpace(b.Plan)
	if b.Name == "" {
		return nil, huma.Error422UnprocessableEntity("Contact name is required")
	}
	if strings.ContainsAny(b.Name+b.Email+b.ExternalID+b.Phone+b.Plan, "\x00\r\n") {
		return nil, huma.Error422UnprocessableEntity("Contact fields contain invalid characters")
	}
	out := &contactCreated{}
	err = a.svc.DB.QueryRow(ctx, "insert into axiom_contacts(agent_id,name,email,external_id,phone,plan) values($1,$2,$3,nullif($4,''),$5,$6) returning "+contactColumns,
		agentID, b.Name, b.Email, b.ExternalID, b.Phone, b.Plan).Scan(&out.Body.ID, &out.Body.Name, &out.Body.Email, &out.Body.ExternalID, &out.Body.Phone, &out.Body.Plan, &out.Body.CreatedAt)
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return nil, huma.Error409Conflict("This external ID already belongs to a contact")
		}
		return nil, huma.Error500InternalServerError("Could not save contact", err)
	}
	return out, nil
}

func (a *API) deleteContact(ctx context.Context, in *contactKey) (*struct{}, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	tag, err := a.svc.DB.Exec(ctx, "delete from axiom_contacts where agent_id=$1 and id=$2", agentID, in.ContactID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not remove contact", err)
	}
	if tag.RowsAffected() == 0 {
		return nil, huma.Error404NotFound("Contact not found")
	}
	return nil, nil
}
