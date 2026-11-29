package agents

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/axiom/api/internal/rag"
)

type source struct {
	ID         uuid.UUID  `json:"id"`
	Kind       string     `json:"kind"`
	Name       string     `json:"name"`
	Bytes      int        `json:"bytes"`
	Chunks     int        `json:"chunks"`
	IndexError string     `json:"index_error"`
	IndexedAt  *time.Time `json:"indexed_at"`
	CreatedAt  time.Time  `json:"created_at"`
	UpdatedAt  time.Time  `json:"updated_at"`
}

type sourceList struct {
	Body struct {
		Sources []source `json:"sources"`
	}
}

type sourceKey struct {
	GetInput
	SourceID uuid.UUID `path:"sourceID"`
}

type sourceDraft struct {
	Kind    string   `json:"kind" enum:"text,qa,file,website"`
	Name    string   `json:"name" maxLength:"160"`
	Content string   `json:"content" maxLength:"65536"`
	Answer  string   `json:"answer,omitempty" maxLength:"65536"`
	Links   []string `json:"links,omitempty" maxItems:"12" doc:"Website links selected after a crawl preview"`
}

type discoverInput struct {
	GetInput
	Body struct {
		URL string `json:"url" maxLength:"2000"`
	}
}

type discoverOutput struct {
	Body struct {
		Links []string `json:"links"`
	}
}

type bulkDeleteInput struct {
	GetInput
	Body struct {
		IDs []uuid.UUID `json:"ids" maxItems:"200"`
	}
}

type bulkDeleteOutput struct {
	Body struct {
		Deleted int64 `json:"deleted"`
	}
}

type sitemapInput struct {
	GetInput
	Body struct {
		URL string `json:"url" maxLength:"2000"`
	}
}

type sitemapOutput struct {
	Body struct {
		Links []string `json:"links"`
	}
}

type sourceCreate struct {
	GetInput
	Body sourceDraft
}

type sourceUpdate struct {
	GetInput
	SourceID uuid.UUID `path:"sourceID"`
	Body     sourceDraft
}

type sourceCreated struct {
	Body source
}

type sourcePreview struct {
	Body struct {
		Kind       string    `json:"kind"`
		Name       string    `json:"name"`
		Content    string    `json:"content"`
		Answer     string    `json:"answer"`
		Chunks     int       `json:"chunks"`
		IndexError string    `json:"index_error"`
		UpdatedAt  time.Time `json:"updated_at"`
	}
}

const sourceColumns = "id, kind, name, octet_length(content) + octet_length(answer), chunks, index_error, indexed_at, created_at, updated_at"

func (a *API) registerSources(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}/agents/{agentID}/sources"
	huma.Register(api, huma.Operation{OperationID: "list-sources", Method: http.MethodGet, Path: path}, a.listSources)
	huma.Register(api, huma.Operation{
		OperationID: "create-source", Method: http.MethodPost, Path: path,
		DefaultStatus: http.StatusCreated, MaxBodyBytes: 900000,
	}, a.createSource)
	huma.Register(api, huma.Operation{OperationID: "preview-source", Method: http.MethodGet, Path: path + "/{sourceID}"}, a.previewSource)
	huma.Register(api, huma.Operation{
		OperationID: "update-source", Method: http.MethodPut, Path: path + "/{sourceID}",
		MaxBodyBytes: 900000,
	}, a.updateSource)
	huma.Register(api, huma.Operation{OperationID: "delete-source", Method: http.MethodDelete, Path: path + "/{sourceID}"}, a.deleteSource)
	huma.Register(api, huma.Operation{OperationID: "discover-source-links", Method: http.MethodPost, Path: path + "/discover"}, a.discoverLinks)
	huma.Register(api, huma.Operation{OperationID: "sitemap-source-links", Method: http.MethodPost, Path: path + "/sitemap"}, a.sitemapLinks)
	huma.Register(api, huma.Operation{OperationID: "reindex-agent-sources", Method: http.MethodPost, Path: path + "/reindex"}, a.reindexSources)
	huma.Register(api, huma.Operation{OperationID: "reindex-source", Method: http.MethodPost, Path: path + "/{sourceID}/reindex"}, a.reindexSource)
	huma.Register(api, huma.Operation{OperationID: "bulk-delete-sources", Method: http.MethodPost, Path: path + "/bulk-delete", MaxBodyBytes: 65536}, a.bulkDeleteSources)
}

func (a *API) authorizedAgent(ctx context.Context, in GetInput, write bool) (uuid.UUID, error) {
	workspaceID, err := a.member(ctx, in.Session, in.WorkspaceID, write)
	if err != nil {
		return uuid.Nil, err
	}
	agentID, err := uuid.Parse(in.AgentID)
	if err != nil {
		return uuid.Nil, huma.Error422UnprocessableEntity("Invalid agent id")
	}
	_, err = a.svc.Get(ctx, workspaceID, agentID)
	if errors.Is(err, pgx.ErrNoRows) {
		return uuid.Nil, huma.Error404NotFound("Agent not found")
	}
	if err != nil {
		return uuid.Nil, huma.Error500InternalServerError("Could not load the agent", err)
	}
	return agentID, nil
}

func (a *API) listSources(ctx context.Context, in *GetInput) (*sourceList, error) {
	agentID, err := a.authorizedAgent(ctx, *in, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, "select "+sourceColumns+" from axiom_sources where agent_id = $1 order by created_at desc, id", agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load sources", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[source])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load sources", err)
	}
	out := &sourceList{}
	out.Body.Sources = items
	return out, nil
}

// prepare turns a draft into pages to index. Website sources are crawled so the
// stored text and the vectors cover the whole site, not just the URL.
func prepareSource(ctx context.Context, draft sourceDraft) ([]rag.Page, string, error) {
	switch draft.Kind {
	case "website":
		links := draft.Links
		if len(links) == 0 {
			links = storedWebsiteLinks(draft.Content)
		}
		root := websiteRoot(draft.Content)
		var pages []rag.Page
		var err error
		if len(links) > 0 {
			if len(links) > 12 {
				links = links[:12]
			}
			seen := map[string]bool{}
			for _, link := range links {
				if seen[link] {
					continue
				}
				seen[link] = true
				got, crawlErr := rag.Crawl(ctx, link, 1)
				if crawlErr != nil {
					continue
				}
				pages = append(pages, got...)
			}
			if len(pages) == 0 {
				return nil, "", huma.Error422UnprocessableEntity("Could not read the selected links")
			}
		} else {
			pages, err = rag.Crawl(ctx, root, 20)
			if err != nil {
				return nil, "", huma.Error422UnprocessableEntity("Could not read that website: " + err.Error())
			}
		}
		var builder strings.Builder
		fmt.Fprintf(&builder, "[%s]\n", root)
		if len(links) > 0 {
			fmt.Fprintf(&builder, "[links] %s\n", strings.Join(links, " "))
		}
		for _, page := range pages {
			fmt.Fprintf(&builder, "[%s]\n%s\n\n", page.URL, page.Text)
		}
		stored := strings.TrimSpace(builder.String())
		if len(stored) > 200000 {
			stored = stored[:200000]
		}
		return pages, stored, nil
	case "qa":
		return []rag.Page{{Text: draft.Content + "\n\n" + draft.Answer}}, draft.Content, nil
	default:
		return []rag.Page{{Text: draft.Content}}, draft.Content, nil
	}
}

// websiteRoot reads the site URL from the first stored line, with or without
// the "[url]" wrapper used in the crawled text.
func websiteRoot(content string) string {
	first := strings.TrimSpace(strings.Split(content, "\n")[0])
	return strings.TrimSuffix(strings.TrimPrefix(first, "["), "]")
}

// storedWebsiteLinks reads the selected crawl links kept in the source header.
func storedWebsiteLinks(content string) []string {
	lines := strings.Split(content, "\n")
	for index, line := range lines {
		if index == 0 || index > 3 {
			continue
		}
		if strings.HasPrefix(line, "[links] ") {
			return strings.Fields(strings.TrimPrefix(line, "[links] "))
		}
	}
	return nil
}

// checkSourceBudget keeps an agent under the 1 MB free-plan knowledge limit.
func (a *API) checkSourceBudget(ctx context.Context, agentID uuid.UUID, add int, exclude uuid.UUID) error {
	var total int
	var excludeArg *uuid.UUID
	if exclude != uuid.Nil {
		excludeArg = &exclude
	}
	err := a.svc.DB.QueryRow(ctx, `select coalesce(sum(octet_length(content)+octet_length(answer)),0)
 from axiom_sources where agent_id=$1 and id is distinct from $2`, agentID, excludeArg).Scan(&total)
	if err != nil {
		return huma.Error500InternalServerError("Could not check the source limit", err)
	}
	limit := 1 << 20
	if value := os.Getenv("SOURCE_BUDGET_BYTES"); value != "" {
		if parsed, err := strconv.Atoi(value); err == nil && parsed > 0 {
			limit = parsed
		}
	}
	if total+add > limit {
		used := total / 1024
		return huma.Error422UnprocessableEntity(fmt.Sprintf("This source would exceed the %d MB plan limit (%d KB already used). Remove a source or trim this one.", limit/(1<<20), used))
	}
	return nil
}

func (a *API) indexSource(ctx context.Context, agentID, sourceID uuid.UUID, name string, pages []rag.Page) {
	chunks, err := rag.Index(ctx, agentID, sourceID, name, pages)
	if err != nil {
		_, _ = a.svc.DB.Exec(ctx, "update axiom_sources set chunks=0, indexed_at=now(), index_error=$2 where id=$1", sourceID, err.Error())
		return
	}
	_, _ = a.svc.DB.Exec(ctx, "update axiom_sources set chunks=$2, indexed_at=now(), index_error='' where id=$1", sourceID, chunks)
}

func (a *API) getSource(ctx context.Context, agentID, sourceID uuid.UUID) (source, error) {
	item := source{}
	err := a.svc.DB.QueryRow(ctx, "select "+sourceColumns+" from axiom_sources where agent_id=$1 and id=$2", agentID, sourceID).
		Scan(&item.ID, &item.Kind, &item.Name, &item.Bytes, &item.Chunks, &item.IndexError, &item.IndexedAt, &item.CreatedAt, &item.UpdatedAt)
	return item, err
}

func validateSource(draft *sourceDraft) error {
	draft.Name = strings.TrimSpace(draft.Name)
	draft.Content = strings.TrimSpace(draft.Content)
	draft.Answer = strings.TrimSpace(draft.Answer)
	if draft.Name == "" || draft.Content == "" || (draft.Kind == "qa" && draft.Answer == "") {
		return huma.Error422UnprocessableEntity("Complete all source fields")
	}
	if strings.ContainsRune(draft.Name+draft.Content+draft.Answer, 0) {
		return huma.Error422UnprocessableEntity("Source fields must contain plain text")
	}
	if draft.Kind != "qa" {
		draft.Answer = ""
	}
	if draft.Kind == "website" {
		link, err := url.Parse(draft.Content)
		if err != nil || (link.Scheme != "http" && link.Scheme != "https") || link.Hostname() == "" || link.User != nil {
			return huma.Error422UnprocessableEntity("Enter an HTTP or HTTPS URL")
		}
	}
	return nil
}

func (a *API) createSource(ctx context.Context, in *sourceCreate) (*sourceCreated, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	draft := in.Body
	if err := validateSource(&draft); err != nil {
		return nil, err
	}
	pages, stored, err := prepareSource(ctx, draft)
	if err != nil {
		return nil, err
	}
	if err := a.checkSourceBudget(ctx, agentID, len(stored)+len(draft.Answer), uuid.Nil); err != nil {
		return nil, err
	}
	var sourceID uuid.UUID
	err = a.svc.DB.QueryRow(ctx, "insert into axiom_sources (agent_id, kind, name, content, answer) values ($1, $2, $3, $4, $5) returning id",
		agentID, draft.Kind, draft.Name, stored, draft.Answer).Scan(&sourceID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not save source", err)
	}
	a.indexSource(ctx, agentID, sourceID, draft.Name, pages)
	item, err := a.getSource(ctx, agentID, sourceID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load source", err)
	}
	return &sourceCreated{Body: item}, nil
}

func (a *API) updateSource(ctx context.Context, in *sourceUpdate) (*sourceCreated, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	draft := in.Body
	if err := validateSource(&draft); err != nil {
		return nil, err
	}
	pages, stored, err := prepareSource(ctx, draft)
	if err != nil {
		return nil, err
	}
	if err := a.checkSourceBudget(ctx, agentID, len(stored)+len(draft.Answer), in.SourceID); err != nil {
		return nil, err
	}
	tag, err := a.svc.DB.Exec(ctx, "update axiom_sources set kind=$3, name=$4, content=$5, answer=$6, updated_at=now() where agent_id=$1 and id=$2",
		agentID, in.SourceID, draft.Kind, draft.Name, stored, draft.Answer)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not update source", err)
	}
	if tag.RowsAffected() == 0 {
		return nil, huma.Error404NotFound("Source not found")
	}
	a.indexSource(ctx, agentID, in.SourceID, draft.Name, pages)
	item, err := a.getSource(ctx, agentID, in.SourceID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load source", err)
	}
	return &sourceCreated{Body: item}, nil
}

func (a *API) previewSource(ctx context.Context, in *sourceKey) (*sourcePreview, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, false)
	if err != nil {
		return nil, err
	}
	out := &sourcePreview{}
	err = a.svc.DB.QueryRow(ctx, "select kind, name, content, answer, chunks, index_error, updated_at from axiom_sources where agent_id = $1 and id = $2", agentID, in.SourceID).
		Scan(&out.Body.Kind, &out.Body.Name, &out.Body.Content, &out.Body.Answer, &out.Body.Chunks, &out.Body.IndexError, &out.Body.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Source not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not preview source", err)
	}
	return out, nil
}

func (a *API) deleteSource(ctx context.Context, in *sourceKey) (*struct{}, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	_ = rag.Delete(ctx, in.SourceID)
	_, err = a.svc.DB.Exec(ctx, "delete from axiom_sources where agent_id = $1 and id = $2", agentID, in.SourceID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not remove source", err)
	}
	return nil, nil
}

func (a *API) discoverLinks(ctx context.Context, in *discoverInput) (*discoverOutput, error) {
	if _, err := a.authorizedAgent(ctx, in.GetInput, false); err != nil {
		return nil, err
	}
	link := strings.TrimSpace(in.Body.URL)
	parsed, err := url.Parse(link)
	if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https") || parsed.Hostname() == "" {
		return nil, huma.Error422UnprocessableEntity("Enter an HTTP or HTTPS URL")
	}
	links, err := rag.Discover(ctx, link, 40)
	if err != nil {
		return nil, huma.Error422UnprocessableEntity("Could not read that website: " + err.Error())
	}
	out := &discoverOutput{}
	out.Body.Links = links
	return out, nil
}

func (a *API) sitemapLinks(ctx context.Context, in *sitemapInput) (*sitemapOutput, error) {
	if _, err := a.authorizedAgent(ctx, in.GetInput, false); err != nil {
		return nil, err
	}
	link := strings.TrimSpace(in.Body.URL)
	parsed, err := url.Parse(link)
	if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https") || parsed.Hostname() == "" {
		return nil, huma.Error422UnprocessableEntity("Enter an HTTP or HTTPS sitemap URL")
	}
	links, err := rag.Sitemap(ctx, link, 100)
	if err != nil {
		return nil, huma.Error422UnprocessableEntity("Could not read that sitemap: " + err.Error())
	}
	out := &sitemapOutput{}
	out.Body.Links = links
	return out, nil
}

func (a *API) reindex(ctx context.Context, agentID, sourceID uuid.UUID) (source, error) {
	var kind, name, content, answer string
	err := a.svc.DB.QueryRow(ctx, "select kind, name, content, answer from axiom_sources where agent_id=$1 and id=$2", agentID, sourceID).
		Scan(&kind, &name, &content, &answer)
	if err != nil {
		return source{}, err
	}
	pages, stored, err := prepareSource(ctx, sourceDraft{Kind: kind, Name: name, Content: content, Answer: answer})
	if err != nil {
		_, _ = a.svc.DB.Exec(ctx, "update axiom_sources set chunks=0, indexed_at=now(), index_error=$3 where agent_id=$1 and id=$2", agentID, sourceID, "Could not read the source")
		return a.getSource(ctx, agentID, sourceID)
	}
	if _, err := a.svc.DB.Exec(ctx, "update axiom_sources set content=$3, updated_at=now() where agent_id=$1 and id=$2", agentID, sourceID, stored); err != nil {
		return source{}, err
	}
	a.indexSource(ctx, agentID, sourceID, name, pages)
	return a.getSource(ctx, agentID, sourceID)
}

func (a *API) reindexSource(ctx context.Context, in *sourceKey) (*sourceCreated, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	item, err := a.reindex(ctx, agentID, in.SourceID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Source not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not resync source", err)
	}
	return &sourceCreated{Body: item}, nil
}

type reindexOutput struct {
	Body struct {
		Reindexed int `json:"reindexed"`
	}
}

func (a *API) reindexSources(ctx context.Context, in *GetInput) (*reindexOutput, error) {
	agentID, err := a.authorizedAgent(ctx, *in, true)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, "select id from axiom_sources where agent_id=$1 order by created_at", agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load sources", err)
	}
	ids, err := pgx.CollectRows(rows, pgx.RowTo[uuid.UUID])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load sources", err)
	}
	out := &reindexOutput{}
	for _, id := range ids {
		if _, err := a.reindex(ctx, agentID, id); err == nil {
			out.Body.Reindexed++
		}
	}
	return out, nil
}

func (a *API) bulkDeleteSources(ctx context.Context, in *bulkDeleteInput) (*bulkDeleteOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	out := &bulkDeleteOutput{}
	for _, id := range in.Body.IDs {
		_ = rag.Delete(ctx, id)
		tag, err := a.svc.DB.Exec(ctx, "delete from axiom_sources where agent_id=$1 and id=$2", agentID, id)
		if err != nil {
			return nil, huma.Error500InternalServerError("Could not remove sources", err)
		}
		out.Body.Deleted += tag.RowsAffected()
	}
	return out, nil
}

// references returns the closest chunks for a question, falling back to the
// keyword index when vectors are unavailable.
func (a *API) references(ctx context.Context, agentID uuid.UUID, question string) ([]map[string]string, error) {
	if hits, err := rag.Search(ctx, agentID, question, 4); err == nil && len(hits) > 0 {
		refs := make([]map[string]string, 0, len(hits))
		for _, hit := range hits {
			ref := map[string]string{"name": hit.SourceName, "content": hit.Text}
			if hit.URL != "" {
				ref["url"] = hit.URL
			}
			refs = append(refs, ref)
		}
		return refs, nil
	}
	rows, err := a.svc.DB.Query(ctx, `select name, left(content, 3200), left(answer, 1600)
      from axiom_sources
      where agent_id=$1 and kind in ('text','qa','file','website')
      order by ts_rank(to_tsvector('simple', name || ' ' || content || ' ' || answer),
                       plainto_tsquery('simple', $2)) desc, created_at desc, id
      limit 4`, agentID, question)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read agent sources", err)
	}
	defer rows.Close()
	var references []map[string]string
	for rows.Next() {
		var name, content, answer string
		if err := rows.Scan(&name, &content, &answer); err != nil {
			return nil, huma.Error500InternalServerError("Could not read source", err)
		}
		references = append(references, map[string]string{"name": name, "content": content, "answer": answer})
	}
	return references, rows.Err()
}
