package auth

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
)

const CookieName = "ax_session"

type API struct {
	svc          *Service
	secureCookie bool
}

func Register(api huma.API, svc *Service, secureCookie bool) {
	a := &API{svc: svc, secureCookie: secureCookie}

	huma.Register(api, huma.Operation{
		OperationID: "signup",
		Method:      http.MethodPost,
		Path:        "/v1/auth/signup",
		Summary:     "Create an account and its first workspace",
		Tags:        []string{"auth"},
	}, a.signup)

	huma.Register(api, huma.Operation{
		OperationID: "login",
		Method:      http.MethodPost,
		Path:        "/v1/auth/login",
		Summary:     "Sign in and start a session",
		Tags:        []string{"auth"},
	}, a.login)

	huma.Register(api, huma.Operation{
		OperationID: "logout",
		Method:      http.MethodPost,
		Path:        "/v1/auth/logout",
		Summary:     "Revoke the current session",
		Tags:        []string{"auth"},
	}, a.logout)

	huma.Register(api, huma.Operation{
		OperationID: "me",
		Method:      http.MethodGet,
		Path:        "/v1/auth/me",
		Summary:     "Current user and workspaces",
		Tags:        []string{"auth"},
	}, a.me)

	a.registerWorkspace(api)
}

type signupInput struct {
	Body struct {
		Email     string `json:"email" required:"true" format:"email" maxLength:"254"`
		Password  string `json:"password" required:"true" minLength:"10" maxLength:"200"`
		Name      string `json:"name,omitempty" maxLength:"80"`
		Workspace string `json:"workspace,omitempty" maxLength:"80"`
	}
}

type loginInput struct {
	Body struct {
		Email    string `json:"email" required:"true" format:"email"`
		Password string `json:"password" required:"true"`
	}
}

type logoutInput struct {
	Session string `cookie:"ax_session" required:"false"`
}

type meInput struct {
	Session string `cookie:"ax_session" required:"false"`
}

type sessionBody struct {
	User       User        `json:"user"`
	Workspaces []Workspace `json:"workspaces"`
}

type signupOutput struct {
	SetCookie http.Cookie `header:"Set-Cookie"`
	Body      sessionBody
}

type loginOutput struct {
	SetCookie http.Cookie `header:"Set-Cookie"`
	Body      sessionBody
}

type meOutput struct {
	Body sessionBody
}

func (a *API) cookie(token string, ttl time.Duration) http.Cookie {
	return http.Cookie{
		Name:     CookieName,
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		Secure:   a.secureCookie,
		SameSite: http.SameSiteLaxMode,
		Expires:  time.Now().Add(ttl),
	}
}

func (a *API) clearedCookie() http.Cookie {
	return http.Cookie{
		Name:     CookieName,
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		Secure:   a.secureCookie,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   -1,
	}
}

func (a *API) signup(ctx context.Context, in *signupInput) (*signupOutput, error) {
	email := strings.TrimSpace(in.Body.Email)
	if email == "" {
		return nil, huma.Error422UnprocessableEntity("Email is required")
	}

	name := strings.TrimSpace(in.Body.Name)
	if name == "" {
		name = strings.SplitN(email, "@", 2)[0]
	}

	wsName := strings.TrimSpace(in.Body.Workspace)
	if wsName == "" {
		wsName = name + "'s workspace"
	}

	u, w, token, err := a.svc.Signup(ctx, email, in.Body.Password, name, wsName)
	switch {
	case errors.Is(err, ErrEmailTaken):
		return nil, huma.Error409Conflict("That email is already registered")
	case err != nil:
		return nil, huma.Error500InternalServerError("Could not create the account", err)
	}

	out := &signupOutput{}
	out.SetCookie = a.cookie(token, a.svc.TTL)
	out.Body.User = *u
	out.Body.Workspaces = []Workspace{*w}
	return out, nil
}

func (a *API) login(ctx context.Context, in *loginInput) (*loginOutput, error) {
	u, token, err := a.svc.Login(ctx, in.Body.Email, in.Body.Password, "", "")
	switch {
	case errors.Is(err, ErrInvalidCred):
		return nil, huma.Error401Unauthorized("Invalid email or password")
	case err != nil:
		return nil, huma.Error500InternalServerError("Could not sign you in", err)
	}

	_, workspaces, err := a.svc.CurrentUser(ctx, token)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load workspaces", err)
	}

	out := &loginOutput{}
	out.SetCookie = a.cookie(token, a.svc.TTL)
	out.Body.User = *u
	out.Body.Workspaces = workspaces
	return out, nil
}

func (a *API) logout(ctx context.Context, in *logoutInput) (*struct {
	SetCookie http.Cookie `header:"Set-Cookie"`
}, error) {
	if in.Session != "" {
		_ = a.svc.Logout(ctx, in.Session)
	}
	return &struct {
		SetCookie http.Cookie `header:"Set-Cookie"`
	}{SetCookie: a.clearedCookie()}, nil
}

func (a *API) me(ctx context.Context, in *meInput) (*meOutput, error) {
	u, workspaces, err := a.svc.CurrentUser(ctx, in.Session)
	switch {
	case errors.Is(err, ErrNoSession):
		return nil, huma.Error401Unauthorized("Not signed in")
	case err != nil:
		return nil, huma.Error500InternalServerError("Could not load your account", err)
	}
	return &meOutput{Body: sessionBody{User: *u, Workspaces: workspaces}}, nil
}
