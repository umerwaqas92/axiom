package agents

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"net/http"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type keyItem struct {
	ID         uuid.UUID  `json:"id"`
	Name       string     `json:"name"`
	Prefix     string     `json:"prefix"`
	Scopes     []string   `json:"scopes"`
	CreatedAt  time.Time  `json:"created_at"`
	LastUsedAt *time.Time `json:"last_used_at"`
}
type KeysInput struct {
	WorkspaceID string `path:"workspaceID" format:"uuid"`
	Session     string `cookie:"ax_session" required:"false"`
}
type keysOutput struct {
	Body struct {
		Keys []keyItem `json:"keys"`
	}
}
type keyCreateInput struct {
	KeysInput
	Body struct {
		Name  string `json:"name" minLength:"1" maxLength:"80"`
		Scope string `json:"scope" enum:"full,read,conversations"`
	}
}
type keyCreateOutput struct {
	Body struct {
		Key    keyItem `json:"key"`
		Secret string  `json:"secret"`
	}
}
type keyDeleteInput struct {
	KeysInput
	KeyID uuid.UUID `path:"keyID"`
}

func (a *API) registerKeys(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}/api-keys"
	huma.Register(api, huma.Operation{OperationID: "list-api-keys", Method: http.MethodGet, Path: path}, a.listKeys)
	huma.Register(api, huma.Operation{OperationID: "create-api-key", Method: http.MethodPost, Path: path, DefaultStatus: http.StatusCreated}, a.createKey)
	huma.Register(api, huma.Operation{OperationID: "revoke-api-key", Method: http.MethodDelete, Path: path + "/{keyID}"}, a.revokeKey)
}
func (a *API) listKeys(ctx context.Context, in *KeysInput) (*keysOutput, error) {
	ws, err := a.member(ctx, in.Session, in.WorkspaceID)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, `select id,name,prefix,scopes,created_at,last_used_at from axiom_api_keys where workspace_id=$1 and revoked_at is null order by created_at desc`, ws)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load API keys", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[keyItem])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read API keys", err)
	}
	out := &keysOutput{}
	out.Body.Keys = items
	return out, nil
}
func (a *API) createKey(ctx context.Context, in *keyCreateInput) (*keyCreateOutput, error) {
	ws, err := a.member(ctx, in.Session, in.WorkspaceID, true)
	if err != nil {
		return nil, err
	}
	name := strings.TrimSpace(in.Body.Name)
	if name == "" {
		return nil, huma.Error422UnprocessableEntity("Key name is required")
	}
	bytes := make([]byte, 32)
	if _, err = rand.Read(bytes); err != nil {
		return nil, huma.Error500InternalServerError("Could not generate API key", err)
	}
	secret := "axm_live_" + base64.RawURLEncoding.EncodeToString(bytes)
	sum := sha256.Sum256([]byte(secret))
	scopes := []string{in.Body.Scope}
	out := &keyCreateOutput{}
	out.Body.Secret = secret
	err = a.svc.DB.QueryRow(ctx, `insert into axiom_api_keys(workspace_id,name,prefix,token_hash,scopes) values($1,$2,$3,$4,$5)
 returning id,name,prefix,scopes,created_at,last_used_at`, ws, name, secret[:18], sum[:], scopes).Scan(&out.Body.Key.ID, &out.Body.Key.Name, &out.Body.Key.Prefix, &out.Body.Key.Scopes, &out.Body.Key.CreatedAt, &out.Body.Key.LastUsedAt)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not create API key", err)
	}
	return out, nil
}
func (a *API) revokeKey(ctx context.Context, in *keyDeleteInput) (*struct{}, error) {
	ws, err := a.member(ctx, in.Session, in.WorkspaceID, true)
	if err != nil {
		return nil, err
	}
	tag, err := a.svc.DB.Exec(ctx, "update axiom_api_keys set revoked_at=now() where id=$1 and workspace_id=$2 and revoked_at is null", in.KeyID, ws)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not revoke API key", err)
	}
	if tag.RowsAffected() == 0 {
		return nil, huma.Error404NotFound("API key not found")
	}
	return nil, nil
}
