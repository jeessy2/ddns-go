// Based on https://github.com/creativeprojects/go-selfupdate/blob/v1.1.1/github_release.go
// and https://github.com/creativeprojects/go-selfupdate/blob/v1.1.1/github_source.go

package update

import (
	"bufio"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"runtime"
	"strings"

	"github.com/jeessy2/ddns-go/v7/util"
)

var (
	githubAPIBaseURL = "https://api.github.com"
	githubWebBaseURL = "https://github.com"
	newHTTPClient    = util.CreateHTTPClient
)

type Release struct {
	tagName string
	htmlURL string
	body    string
	assets  []Asset
}

type Asset struct {
	name string
	url  string
}

// ReleaseResp 表示仓库中的 GitHub release 和 asset。
type ReleaseResp struct {
	TagName string `json:"tag_name,omitempty"`
	HTMLURL string `json:"html_url,omitempty"`
	Body    string `json:"body,omitempty"`
	Assets  []struct {
		Name               string `json:"name,omitempty"`
		BrowserDownloadURL string `json:"browser_download_url,omitempty"`
	} `json:"assets,omitempty"`
}

// getLatest 列出仓库的最新 release 并返回包装过的 Release。
// 当 GitHub API 请求失败（如匿名 403 限流）时，自动降级到不受 API 限流的网页端 releases/latest。
//
// GitHub API 文档：https://docs.github.com/en/rest/releases/releases?apiVersion=2022-11-28#get-the-latest-release
func getLatest(repo string) (*Release, error) {
	rel, apiErr := getLatestFromAPI(repo)
	if apiErr == nil {
		return rel, nil
	}

	webRel, webErr := getLatestFromWeb(repo)
	if webErr == nil {
		return webRel, nil
	}

	return nil, webErr
}

func getLatestFromAPI(repo string) (*Release, error) {
	u := fmt.Sprintf("%s/repos/%s/releases/latest", githubAPIBaseURL, repo)

	client := newHTTPClient()
	resp, err := client.Get(u)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= http.StatusMultipleChoices {
		io.Copy(io.Discard, resp.Body)
		return nil, fmt.Errorf("failed to fetch latest release from %s (status %d)", u, resp.StatusCode)
	}

	var result ReleaseResp
	if err := json.NewDecoder(io.LimitReader(resp.Body, 1024*1024)).Decode(&result); err != nil {
		return nil, err
	}

	return newRelease(&result), nil
}

// getLatestFromWeb 通过 GitHub 网页端 releases/latest 重定向获取最新版本号，不受 REST API 限流影响。
func getLatestFromWeb(repo string) (*Release, error) {
	u := fmt.Sprintf("%s/%s/releases/latest", githubWebBaseURL, repo)

	client := newHTTPClient()
	client.CheckRedirect = func(*http.Request, []*http.Request) error {
		return http.ErrUseLastResponse
	}

	resp, err := client.Get(u)
	if err != nil {
		return nil, err
	}
	io.Copy(io.Discard, resp.Body)
	resp.Body.Close()

	tagName := extractTagFromLocation(resp.Header.Get("Location"))
	if tagName == "" {
		return nil, fmt.Errorf("failed to resolve latest release tag from %s (status %d)", u, resp.StatusCode)
	}

	htmlURL := fmt.Sprintf("%s/%s/releases/tag/%s", githubWebBaseURL, repo, tagName)
	assets := fetchAssetsFromChecksums(repo, tagName)
	if len(assets) == 0 {
		assets = buildFallbackAssets(repo, tagName)
	}

	return &Release{
		tagName: tagName,
		htmlURL: htmlURL,
		assets:  assets,
	}, nil
}

func extractTagFromLocation(loc string) string {
	const marker = "/releases/tag/"
	idx := strings.Index(loc, marker)
	if idx < 0 {
		return ""
	}
	tag := loc[idx+len(marker):]
	if i := strings.IndexAny(tag, "?#"); i >= 0 {
		tag = tag[:i]
	}
	return strings.Trim(tag, "/")
}

func fetchAssetsFromChecksums(repo, tagName string) []Asset {
	u := fmt.Sprintf("%s/%s/releases/download/%s/checksums.txt", githubWebBaseURL, repo, tagName)
	client := newHTTPClient()
	resp, err := client.Get(u)
	if err != nil {
		return nil
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		io.Copy(io.Discard, resp.Body)
		return nil
	}

	var assets []Asset
	scanner := bufio.NewScanner(io.LimitReader(resp.Body, 256*1024))
	for scanner.Scan() {
		fields := strings.Fields(scanner.Text())
		if len(fields) < 2 {
			continue
		}
		name := strings.TrimPrefix(fields[1], "*")
		if name == "" {
			continue
		}
		assets = append(assets, Asset{
			name: name,
			url:  fmt.Sprintf("%s/%s/releases/download/%s/%s", githubWebBaseURL, repo, tagName, name),
		})
	}
	return assets
}

func buildFallbackAssets(repo, tagName string) []Asset {
	project := repo
	if idx := strings.LastIndex(repo, "/"); idx >= 0 {
		project = repo[idx+1:]
	}
	ver := strings.TrimPrefix(tagName, "v")
	ext := ".tar.gz"
	if runtime.GOOS == "windows" {
		ext = ".zip"
	}

	arches := append(generateAdditionalArch(), runtime.GOARCH)

	seen := make(map[string]struct{}, len(arches))
	assets := make([]Asset, 0, len(arches))
	for _, arch := range arches {
		if _, ok := seen[arch]; ok {
			continue
		}
		seen[arch] = struct{}{}
		name := fmt.Sprintf("%s_%s_%s_%s%s", project, ver, runtime.GOOS, arch, ext)
		assets = append(assets, Asset{
			name: name,
			url:  fmt.Sprintf("%s/%s/releases/download/%s/%s", githubWebBaseURL, repo, tagName, name),
		})
	}
	return assets
}

func newRelease(from *ReleaseResp) *Release {
	release := &Release{
		tagName: from.TagName,
		htmlURL: from.HTMLURL,
		body:    from.Body,
		assets:  make([]Asset, len(from.Assets)),
	}
	for i, fromAsset := range from.Assets {
		release.assets[i] = Asset{
			name: fromAsset.Name,
			url:  fromAsset.BrowserDownloadURL,
		}
	}
	return release
}
