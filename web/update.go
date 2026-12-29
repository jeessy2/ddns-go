package web

import (
	"net/http"
	"os"
	"sync"
	"time"

	"github.com/jeessy2/ddns-go/v7/util/update"
)

var (
	updateMu    sync.Mutex
	restartFunc func()
)

// SetRestartFunc 注册升级成功后的进程/服务重启回调
func SetRestartFunc(fn func()) {
	restartFunc = fn
}

// CheckUpdate 检查是否有新版本
func CheckUpdate(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	curVersion := os.Getenv(VersionEnv)
	info, err := update.Check(curVersion)
	if err != nil {
		returnError(w, err.Error())
		return
	}
	returnOK(w, "ok", info)
}

// Update 执行在线升级并在响应返回后自动重启进程/服务
func Update(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	if r.Method != http.MethodPost {
		returnError(w, "method not allowed")
		return
	}

	if !updateMu.TryLock() {
		returnError(w, "upgrade is already in progress")
		return
	}
	defer updateMu.Unlock()

	curVersion := os.Getenv(VersionEnv)
	info, err := update.Perform(curVersion)
	if err != nil {
		returnError(w, err.Error())
		return
	}

	returnOK(w, "ok", info)
	if flusher, ok := w.(http.Flusher); ok {
		flusher.Flush()
	}

	if info != nil && info.HasUpdate && restartFunc != nil {
		fn := restartFunc
		go func() {
			time.Sleep(800 * time.Millisecond)
			fn()
		}()
	}
}
