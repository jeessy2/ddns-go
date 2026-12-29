package update

import (
	"fmt"
	"io"
	"log"
	"os"
	"runtime"

	"github.com/jeessy2/ddns-go/v7/util"
	"github.com/jeessy2/ddns-go/v7/util/semver"
)

const defaultRepo = "jeessy2/ddns-go"

// CheckInfo 版本检查结果
type CheckInfo struct {
	CurrentVersion string `json:"currentVersion"`
	LatestVersion  string `json:"latestVersion"`
	HasUpdate      bool   `json:"hasUpdate"`
	CanUpdate      bool   `json:"canUpdate"`
	InDocker       bool   `json:"inDocker"`
	IsDevVersion   bool   `json:"isDevVersion"`
	AssetName      string `json:"assetName,omitempty"`
	AssetURL       string `json:"-"`
	ReleaseURL     string `json:"releaseURL,omitempty"`
	ReleaseNotes   string `json:"releaseNotes,omitempty"`
}

// Check 检查 GitHub 最新版本信息
func Check(currentVersion string) (*CheckInfo, error) {
	info := &CheckInfo{
		CurrentVersion: currentVersion,
		InDocker:       util.IsRunInDocker(),
	}

	curVer, curErr := semver.NewVersion(currentVersion)
	if curErr != nil {
		info.IsDevVersion = true
	}

	latest, found, err := detectLatest(defaultRepo)
	if err != nil {
		return info, err
	}
	if !found {
		return info, fmt.Errorf("cannot find any release for %s/%s", runtime.GOOS, runtime.GOARCH)
	}

	info.LatestVersion = "v" + latest.Version.String()
	info.AssetName = latest.Name
	info.AssetURL = latest.URL
	info.ReleaseURL = latest.ReleaseURL
	info.ReleaseNotes = latest.ReleaseNotes

	if !info.IsDevVersion && !curVer.GreaterThanOrEqual(latest.Version) {
		info.HasUpdate = true
		info.CanUpdate = !info.InDocker
	}

	return info, nil
}

// Perform Web 端执行在线升级（替换磁盘上的当前可执行文件）
func Perform(currentVersion string) (*CheckInfo, error) {
	if util.IsRunInDocker() {
		return nil, fmt.Errorf("running in Docker container, please pull the latest Docker image instead")
	}

	curVer, err := semver.NewVersion(currentVersion)
	if err != nil {
		return nil, fmt.Errorf("cannot update non-release version (%s): %w", currentVersion, err)
	}

	info, err := Check(currentVersion)
	if err != nil {
		return nil, err
	}
	latestVer, err := semver.NewVersion(info.LatestVersion)
	if err != nil {
		return nil, err
	}
	if curVer.GreaterThanOrEqual(latestVer) {
		info.HasUpdate = false
		info.CanUpdate = false
		return info, nil
	}

	exe, err := os.Executable()
	if err != nil {
		return nil, fmt.Errorf("cannot find executable path: %w", err)
	}

	if err = to(info.AssetURL, info.AssetName, exe); err != nil {
		return nil, fmt.Errorf("failed to update binary: %w", err)
	}

	util.Log("成功升级至 %s", info.LatestVersion)
	return info, nil
}

// Self 命令行更新 ddns-go 到最新版本（如果可用）。
func Self(version string) {
	// 如果不为语义化版本立即退出
	v, err := semver.NewVersion(version)
	if err != nil {
		log.Printf("Cannot update because: %v", err)
		return
	}

	latest, found, err := detectLatest(defaultRepo)
	if err != nil {
		log.Printf("Error happened when detecting latest version: %v", err)
		return
	}
	if !found {
		log.Printf("Cannot find any release for %s/%s", runtime.GOOS, runtime.GOARCH)
		return
	}
	if v.GreaterThanOrEqual(latest.Version) {
		log.Printf("Current version (%s) is the latest", version)
		return
	}

	exe, err := os.Executable()
	if err != nil {
		log.Printf("Cannot find executable path: %v", err)
		return
	}

	if err = to(latest.URL, latest.Name, exe); err != nil {
		log.Printf("Error happened when updating binary: %v", err)
		return
	}

	log.Printf("Success update to v%s", latest.Version.String())
}

// to 从 assetURL 下载可执行文件，并用下载的文件替换当前的可执行文件。
func to(assetURL, assetFileName, cmdPath string) error {
	src, err := downloadAssetFromURL(assetURL)
	if err != nil {
		return err
	}
	defer src.Close()
	return decompressAndUpdate(src, assetFileName, cmdPath)
}

func downloadAssetFromURL(url string) (rc io.ReadCloser, err error) {
	client := util.CreateHTTPClient()
	resp, err := client.Get(url)
	if err != nil {
		return nil, fmt.Errorf("could not download release from %s: %v", url, err)
	}
	if resp.StatusCode >= 300 {
		resp.Body.Close()
		return nil, fmt.Errorf("could not download release from %s. Response code: %d", url, resp.StatusCode)
	}

	return resp.Body, nil
}
