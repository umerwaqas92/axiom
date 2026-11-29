// Package rag turns agent sources into vectors and retrieves the closest
// chunks at answer time. Text embeddings come from OpenRouter, vectors live in
// Qdrant. Raw source text stays in Postgres so it can be edited and re-indexed.
package rag

import (
	"bytes"
	"context"
	"encoding/json"
	"encoding/xml"
	"errors"
	"fmt"
	"html"
	"io"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"
)

// Config is resolved from the environment on first use.
type Config struct {
	QdrantURL      string
	QdrantKey      string
	Collection     string
	EmbedBase      string
	EmbedKey       string
	EmbedModel     string
	EmbedDimension int
}

func env(key, fallback string) string {
	if value := strings.TrimSpace(os.Getenv(key)); value != "" {
		return value
	}
	return fallback
}

func loadConfig() Config {
	dim, err := strconv.Atoi(env("EMBED_DIM", "1024"))
	if err != nil || dim <= 0 {
		dim = 1024
	}
	return Config{
		QdrantURL:      strings.TrimRight(env("QDRANT_URL", ""), "/"),
		QdrantKey:      env("QDRANT_API_KEY", ""),
		Collection:     env("QDRANT_COLLECTION", "chunks"),
		EmbedBase:      strings.TrimRight(env("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1"), "/"),
		EmbedKey:       env("OPENROUTER_API_KEY", ""),
		EmbedModel:     env("EMBED_MODEL", "baai/bge-m3"),
		EmbedDimension: dim,
	}
}

var (
	httpClient = &http.Client{Timeout: 60 * time.Second}

	ensureOnce sync.Once
	ensureErr  error
)

func (c Config) enabled() bool {
	return c.QdrantURL != "" && c.EmbedKey != ""
}

func (c Config) do(ctx context.Context, method, path string, body any) ([]byte, int, error) {
	var reader io.Reader
	if body != nil {
		data, err := json.Marshal(body)
		if err != nil {
			return nil, 0, err
		}
		reader = bytes.NewReader(data)
	}
	req, err := http.NewRequestWithContext(ctx, method, c.QdrantURL+path, reader)
	if err != nil {
		return nil, 0, err
	}
	req.Header.Set("Content-Type", "application/json")
	if c.QdrantKey != "" {
		req.Header.Set("api-key", c.QdrantKey)
	}
	res, err := httpClient.Do(req)
	if err != nil {
		return nil, 0, err
	}
	defer res.Body.Close()
	data, err := io.ReadAll(io.LimitReader(res.Body, 4<<20))
	if err != nil {
		return nil, res.StatusCode, err
	}
	return data, res.StatusCode, nil
}

// ensureCollection creates the vector collection on first use.
func (c Config) ensureCollection(ctx context.Context) error {
	if !c.enabled() {
		return errors.New("vector search is not configured")
	}
	ensureOnce.Do(func() {
		_, status, err := c.do(ctx, http.MethodGet, "/collections/"+c.Collection, nil)
		if err != nil {
			ensureErr = err
			return
		}
		if status != http.StatusOK {
			body := map[string]any{
				"vectors": map[string]any{"size": c.EmbedDimension, "distance": "Cosine"},
			}
			if _, status, err := c.do(ctx, http.MethodPut, "/collections/"+c.Collection, body); err != nil {
				ensureErr = err
				return
			} else if status >= 300 {
				ensureErr = fmt.Errorf("qdrant create collection: status %d", status)
				return
			}
		}
		// Filterable payload fields need an index on Qdrant Cloud.
		for _, field := range []string{"agent_id", "source_id"} {
			index := map[string]any{"field_name": field, "field_schema": "keyword"}
			data, status, err := c.do(ctx, http.MethodPut, "/collections/"+c.Collection+"/index?wait=true", index)
			if err != nil {
				ensureErr = err
				return
			}
			if status >= 300 && !strings.Contains(string(data), "already exists") {
				ensureErr = fmt.Errorf("qdrant index %s: status %d", field, status)
				return
			}
		}
	})
	return ensureErr
}

// Embed turns text batches into vectors. Batches are capped so one request
// never exceeds provider limits.
func Embed(ctx context.Context, texts []string) ([][]float32, error) {
	cfg := loadConfig()
	if cfg.EmbedKey == "" {
		return nil, errors.New("embedding provider is not configured")
	}
	out := make([][]float32, 0, len(texts))
	for start := 0; start < len(texts); start += 32 {
		end := start + 32
		if end > len(texts) {
			end = len(texts)
		}
		payload := map[string]any{"model": cfg.EmbedModel, "input": texts[start:end]}
		data, err := json.Marshal(payload)
		if err != nil {
			return nil, err
		}
		req, err := http.NewRequestWithContext(ctx, http.MethodPost, cfg.EmbedBase+"/embeddings", bytes.NewReader(data))
		if err != nil {
			return nil, err
		}
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("Authorization", "Bearer "+cfg.EmbedKey)
		res, err := httpClient.Do(req)
		if err != nil {
			return nil, err
		}
		body, readErr := io.ReadAll(io.LimitReader(res.Body, 32<<20))
		res.Body.Close()
		if readErr != nil {
			return nil, readErr
		}
		if res.StatusCode >= 300 {
			return nil, fmt.Errorf("embedding request failed: %s", strings.TrimSpace(string(body)))
		}
		var parsed struct {
			Data []struct {
				Embedding []float32 `json:"embedding"`
			} `json:"data"`
		}
		if err := json.Unmarshal(body, &parsed); err != nil {
			return nil, err
		}
		if len(parsed.Data) != end-start {
			return nil, errors.New("embedding provider returned an unexpected batch size")
		}
		for _, item := range parsed.Data {
			if len(item.Embedding) != cfg.EmbedDimension {
				return nil, fmt.Errorf("embedding dimension %d does not match EMBED_DIM %d", len(item.Embedding), cfg.EmbedDimension)
			}
			out = append(out, item.Embedding)
		}
	}
	return out, nil
}

// Page is one unit of source content: a crawled URL or the source body.
type Page struct {
	URL  string
	Text string
}

// Chunk splits text into overlapping windows at paragraph boundaries.
func Chunk(text string, size, overlap int) []string {
	text = strings.TrimSpace(text)
	if text == "" {
		return nil
	}
	if size <= 0 {
		size = 1200
	}
	if overlap < 0 || overlap >= size {
		overlap = 150
	}
	runes := []rune(text)
	if len(runes) <= size {
		return []string{text}
	}
	var chunks []string
	for start := 0; start < len(runes); {
		end := start + size
		if end > len(runes) {
			end = len(runes)
		}
		window := string(runes[start:end])
		if end < len(runes) {
			if cut := strings.LastIndex(window, "\n\n"); cut > size/2 {
				window = window[:cut]
				end = start + len([]rune(window))
			} else if cut := strings.LastIndex(window, ". "); cut > size/2 {
				window = window[:cut+1]
				end = start + len([]rune(window))
			}
		}
		chunks = append(chunks, strings.TrimSpace(window))
		if end >= len(runes) {
			break
		}
		next := end - overlap
		if next <= start {
			next = end
		}
		start = next
	}
	return chunks
}

// Index replaces every vector for a source with the supplied pages.
func Index(ctx context.Context, agentID, sourceID uuid.UUID, sourceName string, pages []Page) (int, error) {
	cfg := loadConfig()
	if err := cfg.ensureCollection(ctx); err != nil {
		return 0, err
	}
	if err := Delete(ctx, sourceID); err != nil {
		return 0, err
	}

	type pending struct {
		id     string
		text   string
		url    string
		ord    int
		tokens int
	}
	var queue []pending
	for _, page := range pages {
		for i, text := range Chunk(page.Text, 1200, 150) {
			queue = append(queue, pending{
				id:     uuid.NewSHA1(uuid.NameSpaceURL, []byte(sourceID.String()+":"+page.URL+":"+strconv.Itoa(i))).String(),
				text:   text,
				url:    page.URL,
				ord:    i,
				tokens: len([]rune(text)) / 4,
			})
		}
	}
	if len(queue) == 0 {
		return 0, nil
	}

	const batch = 32
	for start := 0; start < len(queue); start += batch {
		end := start + batch
		if end > len(queue) {
			end = len(queue)
		}
		texts := make([]string, 0, end-start)
		for _, item := range queue[start:end] {
			texts = append(texts, item.text)
		}
		vectors, err := Embed(ctx, texts)
		if err != nil {
			return start, err
		}
		points := make([]map[string]any, 0, end-start)
		for i, item := range queue[start:end] {
			points = append(points, map[string]any{
				"id":     item.id,
				"vector": vectors[i],
				"payload": map[string]any{
					"agent_id":    agentID.String(),
					"source_id":   sourceID.String(),
					"source_name": sourceName,
					"url":         item.url,
					"ord":         item.ord,
					"text":        item.text,
					"tokens":      item.tokens,
				},
			})
		}
		if _, status, err := cfg.do(ctx, http.MethodPut, "/collections/"+cfg.Collection+"/points?wait=true", map[string]any{"points": points}); err != nil {
			return start, err
		} else if status >= 300 {
			return start, fmt.Errorf("qdrant upsert: status %d", status)
		}
	}
	return len(queue), nil
}

// Delete removes all vectors that belong to a source.
func Delete(ctx context.Context, sourceID uuid.UUID) error {
	cfg := loadConfig()
	if !cfg.enabled() {
		return nil
	}
	body := map[string]any{"filter": map[string]any{"must": []map[string]any{{
		"key": "source_id", "match": map[string]any{"value": sourceID.String()},
	}}}}
	if _, status, err := cfg.do(ctx, http.MethodPost, "/collections/"+cfg.Collection+"/points/delete?wait=true", body); err != nil {
		return err
	} else if status >= 300 && status != http.StatusNotFound {
		return fmt.Errorf("qdrant delete: status %d", status)
	}
	return nil
}

// Hit is one retrieved chunk.
type Hit struct {
	Text       string
	SourceName string
	URL        string
	Ord        int
	Score      float64
}

// Search returns the chunks closest to the query for one agent.
func Search(ctx context.Context, agentID uuid.UUID, query string, limit int) ([]Hit, error) {
	cfg := loadConfig()
	if err := cfg.ensureCollection(ctx); err != nil {
		return nil, err
	}
	if limit <= 0 {
		limit = 4
	}
	vectors, err := Embed(ctx, []string{query})
	if err != nil {
		return nil, err
	}
	body := map[string]any{
		"vector":       vectors[0],
		"limit":        limit,
		"with_payload": true,
		"filter": map[string]any{"must": []map[string]any{{
			"key": "agent_id", "match": map[string]any{"value": agentID.String()},
		}}},
	}
	data, status, err := cfg.do(ctx, http.MethodPost, "/collections/"+cfg.Collection+"/points/search", body)
	if err != nil {
		return nil, err
	}
	if status >= 300 {
		return nil, fmt.Errorf("qdrant search: status %d", status)
	}
	var parsed struct {
		Result []struct {
			Score   float64        `json:"score"`
			Payload map[string]any `json:"payload"`
		} `json:"result"`
	}
	if err := json.Unmarshal(data, &parsed); err != nil {
		return nil, err
	}
	hits := make([]Hit, 0, len(parsed.Result))
	for _, item := range parsed.Result {
		hit := Hit{Score: item.Score}
		if text, ok := item.Payload["text"].(string); ok {
			hit.Text = text
		}
		if name, ok := item.Payload["source_name"].(string); ok {
			hit.SourceName = name
		}
		if link, ok := item.Payload["url"].(string); ok {
			hit.URL = link
		}
		if ord, ok := item.Payload["ord"].(float64); ok {
			hit.Ord = int(ord)
		}
		if hit.Text != "" {
			hits = append(hits, hit)
		}
	}
	return hits, nil
}

var (
	scriptStyle = regexp.MustCompile(`(?is)<script[^>]*>.*?</script>|<style[^>]*>.*?</style>|<noscript[^>]*>.*?</noscript>|<svg[^>]*>.*?</svg>`)
	tagPattern  = regexp.MustCompile(`(?s)<[^>]+>`)
	linkPattern = regexp.MustCompile(`(?is)<a[^>]+href\s*=\s*["']([^"']+)["']`)
	spaceRun    = regexp.MustCompile(`\s+`)
	skipExt     = regexp.MustCompile(`(?i)\.(png|jpe?g|gif|webp|svg|ico|css|js|json|xml|pdf|zip|gz|mp4|mov|woff2?|ttf)$`)
)

// ExtractText strips markup down to readable text.
func ExtractText(markup string) string {
	cleaned := scriptStyle.ReplaceAllString(markup, " ")
	cleaned = tagPattern.ReplaceAllString(cleaned, " ")
	cleaned = html.UnescapeString(cleaned)
	return strings.TrimSpace(spaceRun.ReplaceAllString(cleaned, " "))
}

func extractLinks(base *url.URL, markup string) []string {
	seen := map[string]bool{}
	var out []string
	for _, match := range linkPattern.FindAllStringSubmatch(markup, -1) {
		raw := strings.TrimSpace(match[1])
		if raw == "" || strings.HasPrefix(raw, "#") || strings.HasPrefix(raw, "mailto:") || strings.HasPrefix(raw, "tel:") || strings.HasPrefix(raw, "javascript:") {
			continue
		}
		ref, err := url.Parse(raw)
		if err != nil {
			continue
		}
		next := base.ResolveReference(ref)
		next.Fragment = ""
		if next.Scheme != "http" && next.Scheme != "https" {
			continue
		}
		if !strings.EqualFold(next.Hostname(), base.Hostname()) {
			continue
		}
		if skipExt.MatchString(next.Path) {
			continue
		}
		key := next.String()
		if seen[key] {
			continue
		}
		seen[key] = true
		out = append(out, key)
	}
	return out
}

func fetch(ctx context.Context, link string) (string, string, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, link, nil)
	if err != nil {
		return "", "", err
	}
	req.Header.Set("User-Agent", "AxiomBot/1.0 (+https://axiom.local)")
	res, err := httpClient.Do(req)
	if err != nil {
		return "", "", err
	}
	defer res.Body.Close()
	if res.StatusCode >= 300 {
		return "", "", fmt.Errorf("%s returned status %d", link, res.StatusCode)
	}
	if contentType := res.Header.Get("Content-Type"); contentType != "" && !strings.Contains(contentType, "text/html") && !strings.Contains(contentType, "text/plain") {
		return "", "", fmt.Errorf("%s is not an HTML page", link)
	}
	body, err := io.ReadAll(io.LimitReader(res.Body, 2<<20))
	if err != nil {
		return "", "", err
	}
	return ExtractText(string(body)), string(body), nil
}

// Discover lists the pages a crawl would start from: the root URL plus the
// same-host links found on it, without downloading every page.
func Discover(ctx context.Context, raw string, max int) ([]string, error) {
	start, err := url.Parse(strings.TrimSpace(raw))
	if err != nil || start.Hostname() == "" {
		return nil, errors.New("enter a valid URL")
	}
	if max <= 0 {
		max = 12
	}
	_, markup, err := fetch(ctx, start.String())
	if err != nil {
		return nil, err
	}
	links := []string{start.String()}
	seen := map[string]bool{strings.TrimSuffix(start.String(), "/"): true}
	for _, next := range extractLinks(start, markup) {
		key := strings.TrimSuffix(next, "/")
		if seen[key] || len(links) >= max {
			continue
		}
		seen[key] = true
		links = append(links, next)
	}
	return links, nil
}

// Crawl reads a page plus same-host links (breadth first, capped) and returns
// the readable text of each page.
func Crawl(ctx context.Context, raw string, maxPages int) ([]Page, error) {
	start, err := url.Parse(raw)
	if err != nil || start.Hostname() == "" {
		return nil, errors.New("enter a valid URL")
	}
	if maxPages <= 0 {
		maxPages = 6
	}
	queue := []string{start.String()}
	visited := map[string]bool{start.String(): true}
	var pages []Page
	var firstErr error
	for len(queue) > 0 && len(pages) < maxPages {
		link := queue[0]
		queue = queue[1:]
		text, markup, err := fetch(ctx, link)
		if err != nil {
			if firstErr == nil {
				firstErr = err
			}
			continue
		}
		if len(text) >= 120 {
			pages = append(pages, Page{URL: link, Text: text})
		}
		base, err := url.Parse(link)
		if err != nil {
			continue
		}
		for _, next := range extractLinks(base, markup) {
			if visited[next] || len(visited) >= maxPages*3 {
				continue
			}
			visited[next] = true
			queue = append(queue, next)
		}
	}
	if len(pages) == 0 {
		if firstErr != nil {
			return nil, firstErr
		}
		return nil, errors.New("no readable text found at that URL")
	}
	return pages, nil
}

// Sitemap reads a sitemap (or sitemap index) and returns the page URLs it lists.
func Sitemap(ctx context.Context, raw string, max int) ([]string, error) {
	start, err := url.Parse(strings.TrimSpace(raw))
	if err != nil || start.Hostname() == "" {
		return nil, errors.New("enter a valid sitemap URL")
	}
	if max <= 0 {
		max = 100
	}
	links := make([]string, 0, max)
	seen := map[string]bool{}
	add := func(loc string) {
		loc = strings.TrimSpace(loc)
		if loc == "" || seen[loc] || len(links) >= max {
			return
		}
		parsed, err := url.Parse(loc)
		if err != nil || (parsed.Scheme != "http" && parsed.Scheme != "https") {
			return
		}
		seen[loc] = true
		links = append(links, loc)
	}
	var walk func(target string, depth int)
	walk = func(target string, depth int) {
		body, err := fetchRaw(ctx, target)
		if err != nil {
			return
		}
		var doc struct {
			URLs []struct {
				Loc string `xml:"loc"`
			} `xml:"url"`
			Sitemaps []struct {
				Loc string `xml:"loc"`
			} `xml:"sitemap"`
		}
		if xml.Unmarshal(body, &doc) != nil {
			return
		}
		for _, item := range doc.URLs {
			add(item.Loc)
		}
		if depth == 0 {
			for _, child := range doc.Sitemaps {
				if len(links) >= max {
					return
				}
				walk(child.Loc, depth+1)
			}
		}
	}
	walk(start.String(), 0)
	if len(links) == 0 {
		// Pasting the site itself is common; try its default sitemap.
		fallback := start.Scheme + "://" + start.Host + "/sitemap.xml"
		if fallback != start.String() {
			walk(fallback, 0)
		}
	}
	if len(links) == 0 {
		return nil, errors.New("no page URLs were found in that sitemap")
	}
	return links, nil
}

func fetchRaw(ctx context.Context, link string) ([]byte, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, link, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "AxiomBot/1.0 (+https://axiom.local)")
	res, err := httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	if res.StatusCode >= 300 {
		return nil, errors.New("sitemap returned " + res.Status)
	}
	return io.ReadAll(io.LimitReader(res.Body, 4<<20))
}
