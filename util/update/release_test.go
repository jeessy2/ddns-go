package update

import (
	"bytes"
	"fmt"
	"io"
	"log"
	"net/http"
	"runtime"
	"strings"
	"testing"
)

type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(req *http.Request) (*http.Response, error) {
	return f(req)
}

func makeResponse(status int, body string, headers map[string]string) *http.Response {
	h := make(http.Header)
	for k, v := range headers {
		h.Set(k, v)
	}
	return &http.Response{
		StatusCode: status,
		Header:     h,
		Body:       io.NopCloser(strings.NewReader(body)),
	}
}

func mockReleaseHTTP(t *testing.T, fn roundTripFunc) {
	t.Helper()
	orig := newHTTPClient
	newHTTPClient = func() *http.Client {
		return &http.Client{Transport: fn}
	}
	t.Cleanup(func() {
		newHTTPClient = orig
	})
}

func testAssetNameForCurrentPlatform(ver string) string {
	arch := runtime.GOARCH
	if arch == "amd64" {
		arch = "x86_64"
	} else if arch == "386" {
		arch = "i386"
	}
	ext := ".tar.gz"
	if runtime.GOOS == "windows" {
		ext = ".zip"
	}
	return fmt.Sprintf("ddns-go_%s_%s_%s%s", ver, runtime.GOOS, arch, ext)
}

func TestGetLatestFromAPI(t *testing.T) {
	assetName := testAssetNameForCurrentPlatform("7.0.2")
	mockReleaseHTTP(t, func(req *http.Request) (*http.Response, error) {
		if req.URL.String() != "https://api.github.com/repos/jeessy2/ddns-go/releases/latest" {
			t.Fatalf("unexpected URL: %s", req.URL.String())
		}
		body := fmt.Sprintf(`{
			"tag_name": "v7.0.2",
			"html_url": "https://github.com/jeessy2/ddns-go/releases/tag/v7.0.2",
			"body": "release notes",
			"assets": [{"name": %q, "browser_download_url": "https://github.com/jeessy2/ddns-go/releases/download/v7.0.2/%s"}]
		}`, assetName, assetName)
		return makeResponse(http.StatusOK, body, map[string]string{"Content-Type": "application/json"}), nil
	})

	latest, found, err := detectLatest(defaultRepo)
	if err != nil {
		t.Fatalf("detectLatest failed: %v", err)
	}
	if !found {
		t.Fatalf("expected asset to be found")
	}
	if latest.Version.String() != "7.0.2" || latest.Name != assetName {
		t.Fatalf("unexpected latest: %+v", latest)
	}
}

func TestGetLatestFallbackToWebOnRateLimit(t *testing.T) {
	assetName := testAssetNameForCurrentPlatform("7.0.2")
	mockReleaseHTTP(t, func(req *http.Request) (*http.Response, error) {
		switch req.URL.String() {
		case "https://api.github.com/repos/jeessy2/ddns-go/releases/latest":
			return makeResponse(http.StatusForbidden, `{"message":"API rate limit exceeded for 101.0.15.1"}`, nil), nil
		case "https://github.com/jeessy2/ddns-go/releases/latest":
			return makeResponse(http.StatusFound, "", map[string]string{
				"Location": "https://github.com/jeessy2/ddns-go/releases/tag/v7.0.2",
			}), nil
		case "https://github.com/jeessy2/ddns-go/releases/download/v7.0.2/checksums.txt":
			return makeResponse(http.StatusOK, fmt.Sprintf("deadbeef  %s\n", assetName), nil), nil
		default:
			t.Fatalf("unexpected URL: %s", req.URL.String())
			return nil, nil
		}
	})

	latest, found, err := detectLatest(defaultRepo)
	if err != nil {
		t.Fatalf("detectLatest fallback failed: %v", err)
	}
	if !found {
		t.Fatalf("expected asset to be found via web fallback")
	}
	if latest.Version.String() != "7.0.2" {
		t.Fatalf("expected version 7.0.2, got %s", latest.Version.String())
	}
	if latest.Name != assetName {
		t.Fatalf("expected asset %s, got %s", assetName, latest.Name)
	}
	expectedURL := fmt.Sprintf("https://github.com/jeessy2/ddns-go/releases/download/v7.0.2/%s", assetName)
	if latest.URL != expectedURL {
		t.Fatalf("expected URL %s, got %s", expectedURL, latest.URL)
	}
}

func TestGetLatestFallbackWithoutChecksums(t *testing.T) {
	assetName := testAssetNameForCurrentPlatform("7.0.2")
	mockReleaseHTTP(t, func(req *http.Request) (*http.Response, error) {
		switch req.URL.String() {
		case "https://api.github.com/repos/jeessy2/ddns-go/releases/latest":
			return makeResponse(http.StatusForbidden, `{"message":"API rate limit exceeded"}`, nil), nil
		case "https://github.com/jeessy2/ddns-go/releases/latest":
			return makeResponse(http.StatusFound, "", map[string]string{
				"Location": "/jeessy2/ddns-go/releases/tag/v7.0.2",
			}), nil
		case "https://github.com/jeessy2/ddns-go/releases/download/v7.0.2/checksums.txt":
			return makeResponse(http.StatusNotFound, "", nil), nil
		default:
			t.Fatalf("unexpected URL: %s", req.URL.String())
			return nil, nil
		}
	})

	latest, found, err := detectLatest(defaultRepo)
	if err != nil {
		t.Fatalf("detectLatest fallback without checksums failed: %v", err)
	}
	if !found {
		t.Fatalf("expected synthetic fallback asset to be found")
	}
	if latest.Name != assetName {
		t.Fatalf("expected asset %s, got %s", assetName, latest.Name)
	}
}

func TestGetLatestBothFailNoRawBodyOrLog(t *testing.T) {
	var logBuf bytes.Buffer
	origOut := log.Writer()
	log.SetOutput(&logBuf)
	t.Cleanup(func() {
		log.SetOutput(origOut)
	})

	mockReleaseHTTP(t, func(req *http.Request) (*http.Response, error) {
		switch req.URL.String() {
		case "https://api.github.com/repos/jeessy2/ddns-go/releases/latest":
			return makeResponse(http.StatusForbidden, `{"message":"API rate limit exceeded for 1.1.1.1"}`, nil), nil
		case "https://github.com/jeessy2/ddns-go/releases/latest":
			return makeResponse(http.StatusBadGateway, "Bad Gateway", nil), nil
		default:
			t.Fatalf("unexpected URL: %s", req.URL.String())
			return nil, nil
		}
	})

	_, _, err := detectLatest(defaultRepo)
	if err == nil {
		t.Fatalf("expected error when both API and web fallback fail")
	}
	if strings.Contains(err.Error(), "API rate limit exceeded") || strings.Contains(err.Error(), "Response body") {
		t.Fatalf("expected simplified error without raw API body, got: %v", err)
	}
	if logBuf.Len() != 0 {
		t.Fatalf("expected no log output on failed update check, got: %q", logBuf.String())
	}
}
