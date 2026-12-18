//go:build darwin

// FlightBull – macOS-Startprogramm (Teil von FlightBull.app).
//
// Entpackt die eingebettete Python-Laufzeit (falls noch nicht vorhanden) nach
// ~/Library/Application Support/FlightBull, startet den lokalen Server app.py
// ohne Terminalfenster und öffnet die App in einem eigenen Chrome-/Edge-Fenster
// (--app=...), sonst im Standardbrowser. Der Ordner "daten" liegt neben
// FlightBull.app.
package main

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	_ "embed"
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
)

const (
	defaultPort = 3012
	portCount   = 20
	runtimeName = "runtime-4.12-"
)

//go:embed payload.tar.gz
var payload []byte

func main() {
	if err := run(); err != nil {
		zeigeFehler(err)
		fmt.Fprintln(os.Stderr, "FlightBull:", err)
		os.Exit(1)
	}
}

func run() error {
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	exeDir := basisDir(exe)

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
		return fmt.Errorf("Der lokale Server antwortet nicht auf Port %d. Details stehen in fehler.log neben FlightBull.app.", firstPort())
	}
	openApp(url)
	return nil
}

// basisDir liefert den Ordner neben FlightBull.app (dort liegen "daten" und
// "fehler.log"). Liegt die Exe nicht in einem .app-Bündel, ist es ihr Ordner.
func basisDir(exe string) string {
	dir := filepath.Dir(exe)
	if filepath.Base(dir) == "MacOS" && filepath.Base(filepath.Dir(dir)) == "Contents" {
		app := filepath.Dir(filepath.Dir(dir))
		if strings.HasSuffix(app, ".app") {
			return filepath.Dir(app)
		}
	}
	return dir
}

func firstPort() int {
	if v := os.Getenv("FLIGHTBULL_PORT"); v != "" {
		if n, err := strconv.Atoi(v); err == nil && n >= 1024 && n <= 65000 {
			return n
		}
	}
	return defaultPort
}

// ensureRuntime entpackt payload.tar.gz einmalig nach
// ~/Library/Application Support/FlightBull/runtime-4.12-<hash>.
func ensureRuntime() (string, error) {
	sum := sha256.Sum256(payload)
	hash := hex.EncodeToString(sum[:])

	home, err := os.UserHomeDir()
	if err != nil || home == "" {
		home = os.TempDir()
	}
	parent := filepath.Join(home, "Library", "Application Support", "FlightBull")
	if err := os.MkdirAll(parent, 0o755); err != nil {
		return "", err
	}
	runtimeDir := filepath.Join(parent, runtimeName+hash[:12])
	py := filepath.Join(runtimeDir, "bin", "python3")
	if st, err := os.Stat(py); err == nil && !st.IsDir() {
		if _, aerr := os.Stat(filepath.Join(runtimeDir, "app.py")); aerr == nil {
			return runtimeDir, nil
		}
	}

	tmp := filepath.Join(parent, fmt.Sprintf("runtime-tmp-%d", os.Getpid()))
	_ = os.RemoveAll(tmp)
	if err := os.MkdirAll(tmp, 0o755); err != nil {
		return "", err
	}
	if err := extractTarGz(payload, tmp); err != nil {
		_ = os.RemoveAll(tmp)
		return "", err
	}
	_ = os.RemoveAll(runtimeDir)
	if err := os.Rename(tmp, runtimeDir); err != nil {
		_ = os.RemoveAll(tmp)
		return "", err
	}
	if st, err := os.Stat(py); err != nil || st.IsDir() {
		return "", fmt.Errorf("bin/python3 fehlt in der Laufzeit")
	}
	return runtimeDir, nil
}

func extractTarGz(data []byte, target string) error {
	gz, err := gzip.NewReader(bytes.NewReader(data))
	if err != nil {
		return err
	}
	defer gz.Close()
	tr := tar.NewReader(gz)
	for {
		hdr, err := tr.Next()
		if err == io.EOF {
			break
		}
		if err != nil {
			return err
		}
		ziel, err := safeJoin(target, hdr.Name)
		if err != nil {
			return err
		}
		switch hdr.Typeflag {
		case tar.TypeDir:
			if err := os.MkdirAll(ziel, 0o755); err != nil {
				return err
			}
			_ = os.Chmod(ziel, 0o755)
		case tar.TypeReg, tar.TypeRegA:
			if err := os.MkdirAll(filepath.Dir(ziel), 0o755); err != nil {
				return err
			}
			mode := os.FileMode(hdr.Mode).Perm()
			if mode == 0 {
				mode = 0o644
			}
			mode |= 0o600
			out, err := os.OpenFile(ziel, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, mode)
			if err != nil {
				return err
			}
			_, copierr := io.Copy(out, tr)
			closeerr := out.Close()
			if copierr != nil {
				return copierr
			}
			if closeerr != nil {
				return closeerr
			}
			_ = os.Chmod(ziel, mode)
		case tar.TypeSymlink:
			rel := filepath.Clean(filepath.Join(filepath.Dir(hdr.Name), filepath.FromSlash(hdr.Linkname)))
			if filepath.IsAbs(rel) || rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
				return fmt.Errorf("ungültiger Link in der Laufzeit: %s -> %s", hdr.Name, hdr.Linkname)
			}
			if err := os.MkdirAll(filepath.Dir(ziel), 0o755); err != nil {
				return err
			}
			_ = os.Remove(ziel)
			if err := os.Symlink(hdr.Linkname, ziel); err != nil {
				return err
			}
		}
	}
	return nil
}

func safeJoin(root, name string) (string, error) {
	clean := filepath.Clean(filepath.FromSlash(name))
	if clean == "." || clean == "" {
		return root, nil
	}
	if filepath.IsAbs(clean) || clean == ".." || strings.HasPrefix(clean, ".."+string(filepath.Separator)) {
		return "", fmt.Errorf("ungültiger Pfad in der Laufzeit: %s", name)
	}
	ziel := filepath.Join(root, clean)
	rel, err := filepath.Rel(root, ziel)
	if err != nil || rel == ".." || strings.HasPrefix(rel, ".."+string(filepath.Separator)) {
		return "", fmt.Errorf("ungültiger Pfad in der Laufzeit: %s", name)
	}
	return ziel, nil
}

// startServer startet bin/python3 app.py --server --port 3012 ohne Terminal.
func startServer(runtimeDir, exeDir string) error {
	py := filepath.Join(runtimeDir, "bin", "python3")
	app := filepath.Join(runtimeDir, "app.py")
	cmd := exec.Command(py, app, "--server", "--port", fmt.Sprintf("%d", firstPort()))
	cmd.Dir = runtimeDir
	env := os.Environ()
	env = append(env,
		"FLIGHTBULL_BASIS="+exeDir,
		"FLIGHTBULL_WEB="+filepath.Join(runtimeDir, "web"),
		"PYTHONUTF8=1",
		"PYTHONDONTWRITEBYTECODE=1",
	)
	cmd.Env = env
	// Eigene Sitzung: der Server läuft weiter, wenn der Starter beendet wird.
	cmd.SysProcAttr = &syscall.SysProcAttr{Setsid: true}
	if err := cmd.Start(); err != nil {
		return err
	}
	_ = cmd.Process.Release()
	return nil
}

func isOwnServer(body []byte, basisDir string) bool {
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
	soll := filepath.Join(basisDir, "daten")
	return filepath.Clean(info.Pfad) == filepath.Clean(soll)
}

func findServer(basisDir string, timeout time.Duration) (string, bool) {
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
		if rerr == nil && resp.StatusCode == 200 && isOwnServer(body, basisDir) {
			return fmt.Sprintf("http://localhost:%d/", port), true
		}
	}
	return "", false
}

func waitForServer(basisDir string, timeout time.Duration) (string, bool) {
	deadline := time.Now().Add(timeout)
	for time.Now().Before(deadline) {
		if url, ok := findServer(basisDir, 350*time.Millisecond); ok {
			return url, true
		}
		time.Sleep(180 * time.Millisecond)
	}
	return "", false
}

// openApp öffnet die App im Chrome-/Edge-/Brave-App-Fenster, sonst im
// Standardbrowser (open).
func openApp(url string) {
	if os.Getenv("FLIGHTBULL_NO_BROWSER") != "" {
		return
	}
	for _, p := range browserCandidates() {
		cmd := exec.Command(p, "--app="+url, "--window-size=1280,900")
		if err := cmd.Start(); err == nil {
			_ = cmd.Process.Release()
			return
		}
	}
	if p, err := exec.LookPath("open"); err == nil {
		cmd := exec.Command(p, url)
		if err := cmd.Start(); err == nil {
			_ = cmd.Process.Release()
			return
		}
	}
	_ = exec.Command("/usr/bin/open", url).Start()
}

func browserCandidates() []string {
	var out []string
	seen := map[string]bool{}
	add := func(p string) {
		if p == "" || seen[p] {
			return
		}
		if st, err := os.Stat(p); err == nil && !st.IsDir() {
			seen[p] = true
			out = append(out, p)
		}
	}
	home, _ := os.UserHomeDir()
	var roots []string
	if home != "" {
		roots = append(roots, filepath.Join(home, "Applications"))
	}
	roots = append(roots, "/Applications")
	apps := []string{
		"Google Chrome.app/Contents/MacOS/Google Chrome",
		"Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
		"Brave Browser.app/Contents/MacOS/Brave Browser",
		"Chromium.app/Contents/MacOS/Chromium",
		"Vivaldi.app/Contents/MacOS/Vivaldi",
	}
	for _, root := range roots {
		for _, app := range apps {
			add(filepath.Join(root, filepath.FromSlash(app)))
		}
	}
	return out
}

// zeigeFehler schreibt den Fehler nach fehler.log neben FlightBull.app und
// versucht zusätzlich einen Hinweisdialog über osascript.
func zeigeFehler(err error) {
	text := err.Error()
	if exe, e := os.Executable(); e == nil {
		basis := basisDir(exe)
		f, ferr := os.OpenFile(filepath.Join(basis, "fehler.log"), os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0o644)
		if ferr == nil {
			fmt.Fprintf(f, "%s FlightBull konnte nicht starten: %s\n", time.Now().Format(time.RFC3339), text)
			f.Close()
		}
	}
	if os.Getenv("FLIGHTBULL_NO_DIALOG") != "" {
		return
	}
	if p, e := exec.LookPath("osascript"); e == nil {
		msg := strings.NewReplacer("\\", "\\\\", "\"", "\\\"", "\n", " ").Replace(text)
		script := fmt.Sprintf("display alert \"FlightBull konnte nicht starten\" message \"%s\" as critical", msg)
		_ = exec.Command(p, "-e", script).Run()
	}
}
