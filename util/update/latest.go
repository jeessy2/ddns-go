// Based on https://github.com/creativeprojects/go-selfupdate/blob/v1.1.1/release.go

package update

import "github.com/jeessy2/ddns-go/v7/util/semver"

// Latest 表示当前操作系统和架构的最新 release asset。
type Latest struct {
	// Name 是 asset 的文件名
	Name string
	// URL 是 release 上传文件的 URL
	URL string
	// Version 是解析后的 *Version
	Version *semver.Version
	// ReleaseURL 是 GitHub Release 页面地址
	ReleaseURL string
	// ReleaseNotes 是版本更新说明
	ReleaseNotes string
}

func newLatest(asset *Asset, ver *semver.Version, rel *Release) *Latest {
	latest := &Latest{
		Name:    asset.name,
		URL:     asset.url,
		Version: ver,
	}
	if rel != nil {
		latest.ReleaseURL = rel.htmlURL
		latest.ReleaseNotes = rel.body
	}

	return latest
}
