//go:build windows

// FlightBull – Windows-Startprogramm.
//
// Entpackt die eingebettete Python-Laufzeit (falls noch nicht vorhanden),
// startet den lokalen Server app.py ohne Konsole und öffnet die App in einem
// eigenen Edge-/Chrome-Fenster (--app=...), sonst im Standardbrowser.
package main

import (
	"archive/zip"
	_ "embed"
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"syscall"
	"time"
	"unsafe"
)

const (
	defaultPort = 3012
	portCount   = 20
)

func firstPort() int {
	if v := os.Getenv("FLIGHTBULL_PORT"); v != "" {
		if n, err := strconv.Atoi(v); err == nil && n >= 1024 && n <= 65000 {
			return n
		}
	}
	return defaultPort
}

//go:embed payload.zip
var payload []byte

func main() {
	if err := run(); err != nil {
		if os.Getenv("FLIGHTBULL_NO_DIALOG") != "" {
			fmt.Fprintln(os.Stderr, "FlightBull:", err)
		} else {
			messageBox("FlightBull konnte nicht starten:\n\n" + err.Error())
		}
		os.Exit(1)
	}
}

func run() error {
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	exeDir := filepath.Dir(exe)

	if url, ok := findServer(exeDir, 500*time.Millisecond); ok {
		openApp(url)
		return nil
	}

	runtimeDir, err := ensureRuntime()
	if err != nil {
		return fmt.Errorf("Die eingebaute Laufzeit konnte nicht entpackt werden: %v", err)
	}
	if err := startServer(runtimeDir, exeDir); err != nil {
		return fmt.Errorf("Der lokale Server konnte nicht gestartet werden: %v", err)
	}
	url, ok := waitForServer(exeDir, 40*time.Second)
	if !ok {
		return fmt.Errorf("Der lokale Server antwortet nicht auf Port %d. Details stehen in fehler.log neben der Exe.", firstPort())
	}
	openApp(url)
	return nil
}

// ensureRuntime entpackt payload.zip einmalig nach %LOCALAPPDATA%\FlightBull.
func ensureRuntime() (string, error) {
	sum := sha256.Sum256(payload)
	hash := hex.EncodeToString(sum[:])

	base := os.Getenv("LOCALAPPDATA")
	if base == "" {
		base = os.TempDir()
	}
	parent := filepath.Join(base, "FlightBull")
	if err := os.MkdirAll(parent, 0o755); err != nil {
		return "", err
	}
	runtimeDir := filepath.Join(parent, "runtime-4.10-"+hash[:12])
	pyw := filepath.Join(runtimeDir, "pythonw.exe")
	if st, err := os.Stat(pyw); err == nil && !st.IsDir() {
		return runtimeDir, nil
	}

	tmp := filepath.Join(parent, fmt.Sprintf("runtime-tmp-%d", os.Getpid()))
	_ = os.RemoveAll(tmp)
	if err := unzipTo(payload, tmp); err != nil {
		_ = os.RemoveAll(tmp)
		return "", err
	}
	_ = os.RemoveAll(runtimeDir)
	if err := os.Rename(tmp, runtimeDir); err != nil {
		_ = os.RemoveAll(tmp)
		return "", err
	}
	if st, err := os.Stat(pyw); err != nil || st.IsDir() {
		return "", fmt.Errorf("pythonw.exe fehlt in der Laufzeit")
	}
	return runtimeDir, nil
}

func unzipTo(data []byte, target string) error {
	zr, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
	if err != nil {
		return err
	}
	for _, f := range zr.File {
		name := filepath.FromSlash(f.Name)
		if name == "" || filepath.IsAbs(name) || strings.Contains(name, "..") {
			return fmt.Errorf("ungültiger Pfad in der Laufzeit: %s", f.Name)
		}
		ziel := filepath.Join(target, name)
		if f.FileInfo().IsDir() {
			if err := os.MkdirAll(ziel, 0o755); err != nil {
				return err
			}
			continue
		}
		if err := os.MkdirAll(filepath.Dir(ziel), 0o755); err != nil {
			return err
		}
		rc, err := f.Open()
		if err != nil {
			return err
		}
		out, err := os.OpenFile(ziel, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0o644)
		if err != nil {
			rc.Close()
			return err
		}
		_, copierr := io.Copy(out, rc)
		closeerr := out.Close()
		rc.Close()
		if copierr != nil {
			return copierr
		}
		if closeerr != nil {
			return closeerr
		}
	}
	return nil
}

// startServer startet pythonw.exe app.py --server --port 3012 ohne Fenster.
func startServer(runtimeDir, exeDir string) error {
	py := filepath.Join(runtimeDir, "pythonw.exe")
	app := filepath.Join(runtimeDir, "app.py")
	cmd := exec.Command(py, app, "--server", "--port", fmt.Sprintf("%d", firstPort()))
	cmd.Dir = runtimeDir
	env := os.Environ()
	env = append(env,
		"FLIGHTBULL_BASIS="+exeDir,
		"FLIGHTBULL_WEB="+filepath.Join(runtimeDir, "web"),
		"PYTHONUTF8=1",
	)
	cmd.Env = env
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	if err := cmd.Start(); err != nil {
		return err
	}
	// Der Server läuft weiter, wenn der Starter die App geöffnet hat.
	_ = cmd.Process.Release()
	return nil
}

func isOwnServer(body []byte, exeDir string) bool {
	var info struct {
		Pfad    string `json:"pfad"`
		Datei   string `json:"datei"`
		Version string `json:"version"`
		Kamera  *struct {
			Verfuegbar bool `json:"verfuegbar"`
		} `json:"kamera"`
	}
	if err := json.Unmarshal(body, &info); err != nil {
		return false
	}
	if info.Version == "" || info.Kamera == nil || info.Datei == "" || info.Pfad == "" {
		return false
	}
	soll := filepath.Join(exeDir, "daten")
	ist := filepath.Clean(info.Pfad)
	return strings.EqualFold(ist, filepath.Clean(soll))
}

func findServer(exeDir string, timeout time.Duration) (string, bool) {
	client := &http.Client{Timeout: timeout}
	start := firstPort()
	for port := start; port < start+portCount; port++ {
		url := fmt.Sprintf("http://127.0.0.1:%d/api/info", port)
		resp, err := client.Get(url)
		if err != nil {
			continue
		}
		body, rerr := io.ReadAll(io.LimitReader(resp.Body, 65536))
		resp.Body.Close()
		if rerr == nil && resp.StatusCode == 200 && isOwnServer(body, exeDir) {
			return fmt.Sprintf("http://localhost:%d/", port), true
		}
	}
	return "", false
}

func waitForServer(exeDir string, timeout time.Duration) (string, bool) {
	deadline := time.Now().Add(timeout)
	for time.Now().Before(deadline) {
		if url, ok := findServer(exeDir, 350*time.Millisecond); ok {
			return url, true
		}
		time.Sleep(180 * time.Millisecond)
	}
	return "", false
}

// openApp öffnet die App im Edge-/Chrome-App-Fenster, sonst im Standardbrowser.
func openApp(url string) {
	if os.Getenv("FLIGHTBULL_NO_BROWSER") != "" {
		return
	}
	for _, p := range browserCandidates() {
		if st, err := os.Stat(p); err == nil && !st.IsDir() {
			cmd := exec.Command(p, "--app="+url, "--window-size=1280,900")
			if err := cmd.Start(); err == nil {
				_ = cmd.Process.Release()
				return
			}
		}
	}
	// Fallback: Standardbrowser über die Windows-URL-Weitergabe öffnen.
	cmd := exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", url)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	if err := cmd.Start(); err == nil {
		_ = cmd.Process.Release()
		return
	}
	// Letzter Fallback: ShellExecute über cmd (selten nötig).
	_ = exec.Command("cmd", "/c", "start", "", url).Start()
}

func browserCandidates() []string {
	var dirs []string
	if v := os.Getenv("ProgramFiles(x86)"); v != "" {
		dirs = append(dirs, v)
	}
	if v := os.Getenv("ProgramFiles"); v != "" {
		dirs = append(dirs, v)
	}
	if v := os.Getenv("LOCALAPPDATA"); v != "" {
		dirs = append(dirs, filepath.Join(v, "Microsoft", "Edge", "Application"))
	}
	seen := map[string]bool{}
	var out []string
	add := func(p string) {
		if p != "" && !seen[strings.ToLower(p)] {
			seen[strings.ToLower(p)] = true
			out = append(out, p)
		}
	}
	for _, d := range dirs {
		if strings.HasSuffix(strings.ToLower(d), filepath.Join("microsoft", "edge", "application")) {
			add(filepath.Join(d, "msedge.exe"))
			continue
		}
		add(filepath.Join(d, "Microsoft", "Edge", "Application", "msedge.exe"))
		add(filepath.Join(d, "Google", "Chrome", "Application", "chrome.exe"))
	}
	if v := os.Getenv("LOCALAPPDATA"); v != "" {
		add(filepath.Join(v, "Google", "Chrome", "Application", "chrome.exe"))
		add(filepath.Join(v, "Chromium", "Application", "chrome.exe"))
	}
	return out
}

func messageBox(text string) {
	user32 := syscall.NewLazyDLL("user32.dll")
	proc := user32.NewProc("MessageBoxW")
	t, err1 := syscall.UTF16PtrFromString(text)
	caption, err2 := syscall.UTF16PtrFromString("FlightBull")
	if err1 != nil || err2 != nil {
		fmt.Fprintln(os.Stderr, text)
		return
	}
	_, _, _ = proc.Call(0, uintptr(unsafe.Pointer(t)), uintptr(unsafe.Pointer(caption)), 0x10)
}
