package agents

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type outboundCampaign struct {
	ID          uuid.UUID  `json:"id"`
	Name        string     `json:"name"`
	Channel     string     `json:"channel"`
	Subject     string     `json:"subject"`
	Body        string     `json:"body"`
	Audience    string     `json:"audience"`
	Status      string     `json:"status"`
	ScheduledAt *time.Time `json:"scheduled_at"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`
	AgentID     uuid.UUID  `json:"agent_id"`
	Total       int        `json:"total"`
	Sent        int        `json:"sent"`
	Pending     int        `json:"pending"`
}

type outboundDraft struct {
	Name        string     `json:"name" maxLength:"120"`
	Channel     string     `json:"channel" enum:"email,sms"`
	Subject     string     `json:"subject" maxLength:"200"`
	Body        string     `json:"body" maxLength:"10000"`
	Audience    string     `json:"audience" enum:"all,with_email"`
	ScheduledAt *time.Time `json:"scheduled_at,omitempty"`
}

type outboundDelivery struct {
	ID        int64      `json:"id"`
	Name      string     `json:"name"`
	Email     string     `json:"email"`
	Status    string     `json:"status"`
	Error     string     `json:"error"`
	SentAt    *time.Time `json:"sent_at"`
	CreatedAt time.Time  `json:"created_at"`
}

type outboundListOutput struct {
	Body struct {
		Campaigns     []outboundCampaign `json:"campaigns"`
		ProviderReady bool               `json:"provider_ready"`
	}
}
type outboundOutput struct{ Body outboundCampaign }
type outboundCreateInput struct {
	GetInput
	Body outboundDraft
}
type outboundUpdateInput struct {
	GetInput
	CampaignID uuid.UUID `path:"campaignID"`
	Body       outboundDraft
}
type outboundKey struct {
	GetInput
	CampaignID uuid.UUID `path:"campaignID"`
}
type outboundSendOutput struct {
	Body struct {
		Queued  int    `json:"queued"`
		Sent    int    `json:"sent"`
		Failed  int    `json:"failed"`
		Pending int    `json:"pending"`
		Status  string `json:"status"`
		Detail  string `json:"detail"`
	}
}
type outboundDeliveriesOutput struct {
	Body struct {
		Deliveries []outboundDelivery `json:"deliveries"`
	}
}

const outboundColumns = `id, name, channel, subject, body, audience, status, scheduled_at, created_at, updated_at, agent_id`

func (a *API) registerOutbound(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}/agents/{agentID}/outbound"
	huma.Register(api, huma.Operation{OperationID: "list-outbound", Method: http.MethodGet, Path: path}, a.listOutbound)
	huma.Register(api, huma.Operation{OperationID: "create-outbound", Method: http.MethodPost, Path: path, DefaultStatus: http.StatusCreated}, a.createOutbound)
	huma.Register(api, huma.Operation{OperationID: "update-outbound", Method: http.MethodPut, Path: path + "/{campaignID}"}, a.updateOutbound)
	huma.Register(api, huma.Operation{OperationID: "delete-outbound", Method: http.MethodDelete, Path: path + "/{campaignID}"}, a.deleteOutbound)
	huma.Register(api, huma.Operation{OperationID: "send-outbound", Method: http.MethodPost, Path: path + "/{campaignID}/send"}, a.sendOutboundNow)
	huma.Register(api, huma.Operation{OperationID: "outbound-deliveries", Method: http.MethodGet, Path: path + "/{campaignID}/deliveries"}, a.outboundDeliveries)
}

func outboundProviderReady() bool {
	return strings.TrimSpace(os.Getenv("RESEND_API_KEY")) != "" && strings.TrimSpace(os.Getenv("OUTBOUND_FROM")) != ""
}

func (a *API) listOutbound(ctx context.Context, in *GetInput) (*outboundListOutput, error) {
	agentID, err := a.authorizedAgent(ctx, *in, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, `select `+outboundColumns+`,
 coalesce((select count(*) from axiom_outbound_deliveries d where d.campaign_id=axiom_outbound_campaigns.id),0),
 coalesce((select count(*) from axiom_outbound_deliveries d where d.campaign_id=axiom_outbound_campaigns.id and d.status='sent'),0),
 coalesce((select count(*) from axiom_outbound_deliveries d where d.campaign_id=axiom_outbound_campaigns.id and d.status='pending'),0)
 from axiom_outbound_campaigns where agent_id=$1 order by created_at desc`, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load campaigns", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[outboundCampaign])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read campaigns", err)
	}
	out := &outboundListOutput{}
	out.Body.Campaigns = items
	out.Body.ProviderReady = outboundProviderReady()
	return out, nil
}

func validateOutbound(draft *outboundDraft) error {
	draft.Name = strings.TrimSpace(draft.Name)
	draft.Subject = strings.TrimSpace(draft.Subject)
	draft.Body = strings.TrimSpace(draft.Body)
	if draft.Channel == "" {
		draft.Channel = "email"
	}
	if draft.Audience == "" {
		draft.Audience = "with_email"
	}
	if draft.Name == "" || draft.Body == "" {
		return huma.Error422UnprocessableEntity("Name the campaign and write the message")
	}
	if draft.Channel == "email" && draft.Subject == "" {
		return huma.Error422UnprocessableEntity("Add a subject line")
	}
	return nil
}

func (a *API) createOutbound(ctx context.Context, in *outboundCreateInput) (*outboundOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	draft := in.Body
	if err := validateOutbound(&draft); err != nil {
		return nil, err
	}
	status := "draft"
	if draft.ScheduledAt != nil {
		status = "scheduled"
	}
	item := outboundCampaign{}
	err = a.svc.DB.QueryRow(ctx, `insert into axiom_outbound_campaigns(agent_id,name,channel,subject,body,audience,status,scheduled_at)
 values($1,$2,$3,$4,$5,$6,$7,$8) returning `+outboundColumns,
		agentID, draft.Name, draft.Channel, draft.Subject, draft.Body, draft.Audience, status, draft.ScheduledAt).Scan(
		&item.ID, &item.Name, &item.Channel, &item.Subject, &item.Body, &item.Audience, &item.Status, &item.ScheduledAt, &item.CreatedAt, &item.UpdatedAt, &item.AgentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not create campaign", err)
	}
	return &outboundOutput{Body: item}, nil
}

func (a *API) updateOutbound(ctx context.Context, in *outboundUpdateInput) (*outboundOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	draft := in.Body
	if err := validateOutbound(&draft); err != nil {
		return nil, err
	}
	status := "draft"
	if draft.ScheduledAt != nil {
		status = "scheduled"
	}
	item := outboundCampaign{}
	err = a.svc.DB.QueryRow(ctx, `update axiom_outbound_campaigns
 set name=$3,channel=$4,subject=$5,body=$6,audience=$7,status=$8,scheduled_at=$9,updated_at=now()
 where agent_id=$1 and id=$2 and status not in ('sending','sent') returning `+outboundColumns,
		agentID, in.CampaignID, draft.Name, draft.Channel, draft.Subject, draft.Body, draft.Audience, status, draft.ScheduledAt).Scan(
		&item.ID, &item.Name, &item.Channel, &item.Subject, &item.Body, &item.Audience, &item.Status, &item.ScheduledAt, &item.CreatedAt, &item.UpdatedAt, &item.AgentID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error409Conflict("Only drafts and scheduled campaigns can be edited")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not update campaign", err)
	}
	return &outboundOutput{Body: item}, nil
}

func (a *API) deleteOutbound(ctx context.Context, in *outboundKey) (*struct{}, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	if _, err := a.svc.DB.Exec(ctx, "delete from axiom_outbound_campaigns where agent_id=$1 and id=$2", agentID, in.CampaignID); err != nil {
		return nil, huma.Error500InternalServerError("Could not delete campaign", err)
	}
	return nil, nil
}

func (a *API) outboundCampaign(ctx context.Context, agentID, campaignID uuid.UUID) (outboundCampaign, error) {
	item := outboundCampaign{}
	err := a.svc.DB.QueryRow(ctx, "select "+outboundColumns+" from axiom_outbound_campaigns where agent_id=$1 and id=$2", agentID, campaignID).
		Scan(&item.ID, &item.Name, &item.Channel, &item.Subject, &item.Body, &item.Audience, &item.Status, &item.ScheduledAt, &item.CreatedAt, &item.UpdatedAt, &item.AgentID)
	return item, err
}

// enqueueOutbound snapshots the audience into deliveries and attempts sends
// when an email provider is configured.
func (a *API) enqueueOutbound(ctx context.Context, item outboundCampaign) (int, int, int, int, string) {
	rows, err := a.svc.DB.Query(ctx, `select id,name,email from axiom_contacts
 where agent_id=$1 and ($2='all' or email<>'') order by created_at limit 200`, item.AgentID, item.Audience)
	if err != nil {
		return 0, 0, 0, 0, "Could not read contacts."
	}
	type contact struct {
		ID    uuid.UUID
		Name  string
		Email string
	}
	contacts := make([]contact, 0)
	for rows.Next() {
		var c contact
		if rows.Scan(&c.ID, &c.Name, &c.Email) == nil {
			contacts = append(contacts, c)
		}
	}
	rows.Close()
	if len(contacts) == 0 {
		return 0, 0, 0, 0, "No contacts with an email address yet."
	}
	queued := 0
	for _, c := range contacts {
		tag, err := a.svc.DB.Exec(ctx, `insert into axiom_outbound_deliveries(campaign_id,agent_id,contact_id,name,email,status)
 values($1,$2,$3,$4,$5,'pending') on conflict (campaign_id,contact_id) do nothing`,
			item.ID, item.AgentID, c.ID, c.Name, c.Email)
		if err == nil && tag.RowsAffected() > 0 {
			queued++
		}
	}
	if !outboundProviderReady() || item.Channel != "email" {
		_, _ = a.svc.DB.Exec(ctx, `update axiom_outbound_campaigns set status='sending', updated_at=now() where id=$1`, item.ID)
		return queued, 0, 0, queued, "Queued. Connect an email provider (RESEND_API_KEY and OUTBOUND_FROM) to deliver."
	}
	sent, failed := 0, 0
	deliveryRows, err := a.svc.DB.Query(ctx, `select id,email from axiom_outbound_deliveries
 where campaign_id=$1 and status='pending' order by id limit 25`, item.ID)
	if err != nil {
		return queued, 0, 0, queued, "Queued, but deliveries could not be read."
	}
	type row struct {
		ID    int64
		Email string
	}
	pending := make([]row, 0)
	for deliveryRows.Next() {
		var r row
		if deliveryRows.Scan(&r.ID, &r.Email) == nil {
			pending = append(pending, r)
		}
	}
	deliveryRows.Close()
	for _, r := range pending {
		if err := sendOutboundEmail(ctx, item, r.Email); err != nil {
			failed++
			_, _ = a.svc.DB.Exec(ctx, `update axiom_outbound_deliveries set status='failed', error=$2 where id=$1`, r.ID, truncateText(err.Error(), 400))
		} else {
			sent++
			_, _ = a.svc.DB.Exec(ctx, `update axiom_outbound_deliveries set status='sent', sent_at=now(), error='' where id=$1`, r.ID)
		}
	}
	remaining := 0
	_ = a.svc.DB.QueryRow(ctx, `select count(*) from axiom_outbound_deliveries where campaign_id=$1 and status='pending'`, item.ID).Scan(&remaining)
	status := "sending"
	if remaining == 0 && failed == 0 && sent > 0 {
		status = "sent"
	}
	_, _ = a.svc.DB.Exec(ctx, `update axiom_outbound_campaigns set status=$2, updated_at=now() where id=$1`, item.ID, status)
	return queued, sent, failed, remaining, "Delivery attempted."
}

func sendOutboundEmail(ctx context.Context, item outboundCampaign, to string) error {
	key := strings.TrimSpace(os.Getenv("RESEND_API_KEY"))
	from := strings.TrimSpace(os.Getenv("OUTBOUND_FROM"))
	if key == "" || from == "" {
		return errors.New("email provider is not configured")
	}
	payload, _ := json.Marshal(map[string]any{
		"from":    from,
		"to":      []string{to},
		"subject": item.Subject,
		"text":    item.Body,
	})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://api.resend.com/emails", bytes.NewReader(payload))
	if err != nil {
		return err
	}
	req.Header.Set("Authorization", "Bearer "+key)
	req.Header.Set("Content-Type", "application/json")
	client := http.Client{Timeout: 15 * time.Second}
	res, err := client.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode >= 300 {
		data, _ := io.ReadAll(io.LimitReader(res.Body, 1024))
		return fmt.Errorf("provider returned %s: %s", res.Status, strings.TrimSpace(string(data)))
	}
	return nil
}

func (a *API) sendOutboundNow(ctx context.Context, in *outboundKey) (*outboundSendOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	item, err := a.outboundCampaign(ctx, agentID, in.CampaignID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Campaign not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load campaign", err)
	}
	queued, sent, failed, pending, detail := a.enqueueOutbound(ctx, item)
	out := &outboundSendOutput{}
	out.Body.Queued = queued
	out.Body.Sent = sent
	out.Body.Failed = failed
	out.Body.Pending = pending
	out.Body.Detail = detail
	_ = a.svc.DB.QueryRow(ctx, `select status from axiom_outbound_campaigns where id=$1`, item.ID).Scan(&out.Body.Status)
	return out, nil
}

func (a *API) outboundDeliveries(ctx context.Context, in *outboundKey) (*outboundDeliveriesOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, `select id,name,email,status,error,sent_at,created_at from axiom_outbound_deliveries
 where campaign_id=$1 and agent_id=$2 order by id desc limit 200`, in.CampaignID, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load deliveries", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[outboundDelivery])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read deliveries", err)
	}
	out := &outboundDeliveriesOutput{}
	out.Body.Deliveries = items
	return out, nil
}

// startOutbound processes due scheduled campaigns in the background.
func (a *API) startOutbound() {
	go func() {
		ticker := time.NewTicker(45 * time.Second)
		defer ticker.Stop()
		for range ticker.C {
			a.processScheduledOutbound()
		}
	}()
}

func (a *API) processScheduledOutbound() {
	ctx, cancel := context.WithTimeout(context.Background(), 60*time.Second)
	defer cancel()
	rows, err := a.svc.DB.Query(ctx, `select `+outboundColumns+`, 0, 0, 0 from axiom_outbound_campaigns
 where status='scheduled' and scheduled_at is not null and scheduled_at <= now() order by scheduled_at limit 5`)
	if err != nil {
		return
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[outboundCampaign])
	if err != nil {
		return
	}
	for _, item := range items {
		tag, err := a.svc.DB.Exec(ctx, `update axiom_outbound_campaigns set status='sending', updated_at=now()
 where id=$1 and status='scheduled'`, item.ID)
		if err != nil || tag.RowsAffected() == 0 {
			continue
		}
		a.enqueueOutbound(ctx, item)
	}
}
