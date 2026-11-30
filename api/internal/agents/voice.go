package agents

import (
	"context"
	"errors"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/jackc/pgx/v5"
)

type voiceSettings struct {
	Provider      string    `json:"provider"`
	VoiceID       string    `json:"voice_id"`
	Language      string    `json:"language"`
	Greeting      string    `json:"greeting"`
	Enabled       bool      `json:"enabled"`
	ProviderReady bool      `json:"provider_ready"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type voiceOutput struct{ Body voiceSettings }

type voiceUpdateInput struct {
	GetInput
	Body struct {
		Provider string `json:"provider" enum:"openai,elevenlabs"`
		VoiceID  string `json:"voice_id" maxLength:"120"`
		Language string `json:"language" maxLength:"20"`
		Greeting string `json:"greeting" maxLength:"600"`
		Enabled  bool   `json:"enabled"`
	}
}

func voiceProviderReady() bool {
	return strings.TrimSpace(os.Getenv("VOICE_PROVIDER_KEY")) != "" ||
		strings.TrimSpace(os.Getenv("ELEVENLABS_API_KEY")) != ""
}

func (a *API) registerVoice(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}/agents/{agentID}/voice"
	huma.Register(api, huma.Operation{OperationID: "get-voice", Method: http.MethodGet, Path: path}, a.getVoice)
	huma.Register(api, huma.Operation{OperationID: "update-voice", Method: http.MethodPut, Path: path}, a.updateVoice)
}

func (a *API) getVoice(ctx context.Context, in *GetInput) (*voiceOutput, error) {
	agentID, err := a.authorizedAgent(ctx, *in, false)
	if err != nil {
		return nil, err
	}
	out := &voiceOutput{}
	out.Body.Provider = "openai"
	out.Body.Language = "en"
	out.Body.ProviderReady = voiceProviderReady()
	err = a.svc.DB.QueryRow(ctx, `select provider,voice_id,language,greeting,enabled,updated_at
 from axiom_agent_voice where agent_id=$1`, agentID).
		Scan(&out.Body.Provider, &out.Body.VoiceID, &out.Body.Language, &out.Body.Greeting, &out.Body.Enabled, &out.Body.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return out, nil
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load voice settings", err)
	}
	return out, nil
}

func (a *API) updateVoice(ctx context.Context, in *voiceUpdateInput) (*voiceOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	body := in.Body
	if body.Provider == "" {
		body.Provider = "openai"
	}
	if body.Language == "" {
		body.Language = "en"
	}
	ready := voiceProviderReady()
	if body.Enabled && !ready {
		return nil, huma.Error422UnprocessableEntity("Add VOICE_PROVIDER_KEY or ELEVENLABS_API_KEY before enabling voice")
	}
	_, err = a.svc.DB.Exec(ctx, `insert into axiom_agent_voice(agent_id,provider,voice_id,language,greeting,enabled)
 values($1,$2,$3,$4,$5,$6)
 on conflict (agent_id) do update set provider=excluded.provider, voice_id=excluded.voice_id,
 language=excluded.language, greeting=excluded.greeting, enabled=excluded.enabled, updated_at=now()`,
		agentID, body.Provider, body.VoiceID, body.Language, body.Greeting, body.Enabled)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not save voice settings", err)
	}
	out := &voiceOutput{}
	out.Body = voiceSettings{
		Provider: body.Provider, VoiceID: body.VoiceID, Language: body.Language,
		Greeting: body.Greeting, Enabled: body.Enabled, ProviderReady: ready, UpdatedAt: time.Now(),
	}
	return out, nil
}
