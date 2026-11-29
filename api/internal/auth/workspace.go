package auth

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type workspaceMember struct {
	UserID   uuid.UUID `json:"user_id"`
	Name     string    `json:"name"`
	Email    string    `json:"email"`
	Role     string    `json:"role"`
	JoinedAt time.Time `json:"joined_at"`
}

type workspaceDetail struct {
	ID      uuid.UUID         `json:"id"`
	Name    string            `json:"name"`
	Slug    string            `json:"slug"`
	Plan    string            `json:"plan"`
	Role    string            `json:"role"`
	Members []workspaceMember `json:"members"`
}

type workspaceGetInput struct {
	WorkspaceID string `path:"workspaceID" format:"uuid"`
	Session     string `cookie:"ax_session" required:"false"`
}
type workspaceGetOutput struct{ Body workspaceDetail }

type workspaceRenameInput struct {
	WorkspaceID string `path:"workspaceID" format:"uuid"`
	Session     string `cookie:"ax_session" required:"false"`
	Body        struct {
		Name string `json:"name" minLength:"1" maxLength:"80"`
	}
}
type workspaceRenameOutput struct {
	Body struct {
		Name string `json:"name"`
	}
}

type memberAddInput struct {
	WorkspaceID string `path:"workspaceID" format:"uuid"`
	Session     string `cookie:"ax_session" required:"false"`
	Body        struct {
		Email string `json:"email" required:"true" format:"email"`
		Role  string `json:"role" enum:"owner,member,support,viewer"`
	}
}
type memberAddOutput struct{ Body workspaceMember }

type memberUpdateInput struct {
	WorkspaceID string    `path:"workspaceID" format:"uuid"`
	UserID      uuid.UUID `path:"userID" format:"uuid"`
	Session     string    `cookie:"ax_session" required:"false"`
	Body        struct {
		Role string `json:"role" enum:"owner,member,support,viewer"`
	}
}
type memberUpdateOutput struct {
	Body struct {
		Role string `json:"role"`
	}
}

type memberDeleteInput struct {
	WorkspaceID string    `path:"workspaceID" format:"uuid"`
	UserID      uuid.UUID `path:"userID" format:"uuid"`
	Session     string    `cookie:"ax_session" required:"false"`
}

func (a *API) registerWorkspace(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}"
	huma.Register(api, huma.Operation{OperationID: "workspace-detail", Method: http.MethodGet, Path: path}, a.workspaceDetail)
	huma.Register(api, huma.Operation{OperationID: "rename-workspace", Method: http.MethodPatch, Path: path}, a.renameWorkspace)
	huma.Register(api, huma.Operation{OperationID: "delete-workspace", Method: http.MethodDelete, Path: path}, a.deleteWorkspace)
	huma.Register(api, huma.Operation{OperationID: "add-member", Method: http.MethodPost, Path: path + "/members", DefaultStatus: http.StatusCreated}, a.addMember)
	huma.Register(api, huma.Operation{OperationID: "update-member", Method: http.MethodPatch, Path: path + "/members/{userID}"}, a.updateMember)
	huma.Register(api, huma.Operation{OperationID: "remove-member", Method: http.MethodDelete, Path: path + "/members/{userID}"}, a.removeMember)
}

// context resolves the signed-in user and their workspace role.
func (a *API) workspaceContext(ctx context.Context, session, workspaceID string) (uuid.UUID, User, string, error) {
	wsID, err := uuid.Parse(workspaceID)
	if err != nil {
		return uuid.Nil, User{}, "", huma.Error422UnprocessableEntity("Invalid workspace id")
	}
	user, err := a.svc.SessionUser(ctx, session)
	if errors.Is(err, ErrNoSession) {
		return uuid.Nil, User{}, "", huma.Error401Unauthorized("Not signed in")
	}
	if err != nil {
		return uuid.Nil, User{}, "", huma.Error500InternalServerError("Could not verify your session", err)
	}
	role, err := a.svc.Role(ctx, user.ID, wsID)
	if errors.Is(err, ErrNotMember) {
		return uuid.Nil, User{}, "", huma.Error403Forbidden("You do not have access to this workspace")
	}
	if err != nil {
		return uuid.Nil, User{}, "", huma.Error500InternalServerError("Could not verify workspace access", err)
	}
	return wsID, *user, role, nil
}

func (a *API) workspaceDetail(ctx context.Context, in *workspaceGetInput) (*workspaceGetOutput, error) {
	wsID, _, role, err := a.workspaceContext(ctx, in.Session, in.WorkspaceID)
	if err != nil {
		return nil, err
	}
	out := &workspaceGetOutput{}
	err = a.svc.DB.QueryRow(ctx, `select id,name,slug,plan from axiom_workspaces where id=$1`, wsID).
		Scan(&out.Body.ID, &out.Body.Name, &out.Body.Slug, &out.Body.Plan)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Workspace not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load workspace", err)
	}
	out.Body.Role = role
	rows, err := a.svc.DB.Query(ctx, `select u.id,u.name,u.email,m.role,m.created_at
 from axiom_members m join axiom_users u on u.id=m.user_id
 where m.workspace_id=$1 order by m.created_at`, wsID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load members", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[workspaceMember])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read members", err)
	}
	out.Body.Members = items
	return out, nil
}

func (a *API) renameWorkspace(ctx context.Context, in *workspaceRenameInput) (*workspaceRenameOutput, error) {
	wsID, _, role, err := a.workspaceContext(ctx, in.Session, in.WorkspaceID)
	if err != nil {
		return nil, err
	}
	if role != "owner" {
		return nil, huma.Error403Forbidden("Only the workspace owner can rename it")
	}
	name := strings.TrimSpace(in.Body.Name)
	if name == "" {
		return nil, huma.Error422UnprocessableEntity("Enter a workspace name")
	}
	if _, err := a.svc.DB.Exec(ctx, "update axiom_workspaces set name=$2 where id=$1", wsID, name); err != nil {
		return nil, huma.Error500InternalServerError("Could not rename workspace", err)
	}
	out := &workspaceRenameOutput{}
	out.Body.Name = name
	return out, nil
}

func (a *API) deleteWorkspace(ctx context.Context, in *workspaceGetInput) (*struct{}, error) {
	wsID, _, role, err := a.workspaceContext(ctx, in.Session, in.WorkspaceID)
	if err != nil {
		return nil, err
	}
	if role != "owner" {
		return nil, huma.Error403Forbidden("Only the workspace owner can delete it")
	}
	if _, err := a.svc.DB.Exec(ctx, "delete from axiom_workspaces where id=$1", wsID); err != nil {
		return nil, huma.Error500InternalServerError("Could not delete workspace", err)
	}
	return nil, nil
}

func (a *API) addMember(ctx context.Context, in *memberAddInput) (*memberAddOutput, error) {
	wsID, _, role, err := a.workspaceContext(ctx, in.Session, in.WorkspaceID)
	if err != nil {
		return nil, err
	}
	if role != "owner" && role != "member" {
		return nil, huma.Error403Forbidden("You cannot add members to this workspace")
	}
	targetRole := in.Body.Role
	if targetRole == "" {
		targetRole = "member"
	}
	var member workspaceMember
	err = a.svc.DB.QueryRow(ctx, `select id,name,email from axiom_users where lower(email)=lower($1)`,
		strings.TrimSpace(in.Body.Email)).Scan(&member.UserID, &member.Name, &member.Email)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error422UnprocessableEntity("No account with that email yet. Ask them to sign up first.")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not find that account", err)
	}
	tag, err := a.svc.DB.Exec(ctx, `insert into axiom_members(workspace_id,user_id,role) values($1,$2,$3)
 on conflict (workspace_id,user_id) do nothing`, wsID, member.UserID, targetRole)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not add member", err)
	}
	if tag.RowsAffected() == 0 {
		return nil, huma.Error409Conflict("That person is already a member")
	}
	member.Role = targetRole
	member.JoinedAt = time.Now()
	return &memberAddOutput{Body: member}, nil
}

func (a *API) updateMember(ctx context.Context, in *memberUpdateInput) (*memberUpdateOutput, error) {
	wsID, _, role, err := a.workspaceContext(ctx, in.Session, in.WorkspaceID)
	if err != nil {
		return nil, err
	}
	if role != "owner" {
		return nil, huma.Error403Forbidden("Only the workspace owner can change roles")
	}
	if in.Body.Role != "owner" {
		var current string
		if err := a.svc.DB.QueryRow(ctx, `select role from axiom_members where workspace_id=$1 and user_id=$2`, wsID, in.UserID).Scan(&current); err != nil {
			return nil, huma.Error404NotFound("Member not found")
		}
		if current == "owner" {
			var owners int
			if err := a.svc.DB.QueryRow(ctx, `select count(*) from axiom_members where workspace_id=$1 and role='owner'`, wsID).Scan(&owners); err != nil {
				return nil, huma.Error500InternalServerError("Could not check owners", err)
			}
			if owners <= 1 {
				return nil, huma.Error422UnprocessableEntity("A workspace needs at least one owner")
			}
		}
	}
	if _, err := a.svc.DB.Exec(ctx, `update axiom_members set role=$3 where workspace_id=$1 and user_id=$2`, wsID, in.UserID, in.Body.Role); err != nil {
		return nil, huma.Error500InternalServerError("Could not update role", err)
	}
	out := &memberUpdateOutput{}
	out.Body.Role = in.Body.Role
	return out, nil
}

func (a *API) removeMember(ctx context.Context, in *memberDeleteInput) (*struct{}, error) {
	wsID, user, role, err := a.workspaceContext(ctx, in.Session, in.WorkspaceID)
	if err != nil {
		return nil, err
	}
	if role != "owner" {
		return nil, huma.Error403Forbidden("Only the workspace owner can remove members")
	}
	if in.UserID == user.ID {
		return nil, huma.Error422UnprocessableEntity("You cannot remove yourself")
	}
	var current string
	err = a.svc.DB.QueryRow(ctx, `select role from axiom_members where workspace_id=$1 and user_id=$2`, wsID, in.UserID).Scan(&current)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Member not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load member", err)
	}
	if current == "owner" {
		var owners int
		if err := a.svc.DB.QueryRow(ctx, `select count(*) from axiom_members where workspace_id=$1 and role='owner'`, wsID).Scan(&owners); err != nil {
			return nil, huma.Error500InternalServerError("Could not check owners", err)
		}
		if owners <= 1 {
			return nil, huma.Error422UnprocessableEntity("A workspace needs at least one owner")
		}
	}
	if _, err := a.svc.DB.Exec(ctx, `delete from axiom_members where workspace_id=$1 and user_id=$2`, wsID, in.UserID); err != nil {
		return nil, huma.Error500InternalServerError("Could not remove member", err)
	}
	return nil, nil
}
