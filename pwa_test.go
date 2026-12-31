package main

import (
	"encoding/json"
	"mime"
	"net/http"
	"net/http/httptest"
	"path"
	"strings"
	"testing"
)

func TestEmbeddedPWAAssets(t *testing.T) {
	_ = mime.AddExtensionType(".webmanifest", "application/manifest+json")

	// 1. Verify /favicon.ico
	favReq := httptest.NewRequest(http.MethodGet, "/favicon.ico", nil)
	favRec := httptest.NewRecorder()
	faviconFsFunc(favRec, favReq)
	if favRec.Code != http.StatusOK || favRec.Body.Len() == 0 {
		t.Fatalf("expected /favicon.ico 200 non-empty, got status=%d len=%d", favRec.Code, favRec.Body.Len())
	}

	// 2. Verify /static/manifest.webmanifest
	mReq := httptest.NewRequest(http.MethodGet, "/static/manifest.webmanifest", nil)
	mRec := httptest.NewRecorder()
	staticFsFunc(mRec, mReq)
	if mRec.Code != http.StatusOK {
		t.Fatalf("expected /static/manifest.webmanifest 200, got %d", mRec.Code)
	}
	if ct := mRec.Header().Get("Content-Type"); !strings.HasPrefix(ct, "application/manifest+json") {
		t.Fatalf("expected Content-Type application/manifest+json, got %q", ct)
	}

	var manifest struct {
		Name  string `json:"name"`
		Icons []struct {
			Src   string `json:"src"`
			Sizes string `json:"sizes"`
			Type  string `json:"type"`
		} `json:"icons"`
	}
	if err := json.Unmarshal(mRec.Body.Bytes(), &manifest); err != nil {
		t.Fatalf("unmarshal manifest failed: %v", err)
	}
	if manifest.Name != "DDNS-GO" || len(manifest.Icons) < 4 {
		t.Fatalf("unexpected manifest content: %+v", manifest)
	}

	// 3. Verify every icon referenced in manifest + apple-touch-icon.png exists in embedded static FS
	pathsToCheck := []string{"/static/apple-touch-icon.png"}
	for _, icon := range manifest.Icons {
		pathsToCheck = append(pathsToCheck, path.Join("/static", icon.Src))
	}
	for _, p := range pathsToCheck {
		req := httptest.NewRequest(http.MethodGet, p, nil)
		rec := httptest.NewRecorder()
		staticFsFunc(rec, req)
		if rec.Code != http.StatusOK || rec.Body.Len() == 0 {
			t.Fatalf("embedded asset %s failed: status=%d len=%d", p, rec.Code, rec.Body.Len())
		}
	}
}
