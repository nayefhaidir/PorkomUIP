package httpapi

import (
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"uip-meeting-backend/internal/application"
)

type Storage = application.Storage

type Server struct {
	store       Storage
	loginMu     sync.Mutex
	loginFailed map[string]loginFailure
}

type loginFailure struct {
	count   int
	resetAt time.Time
}

func NewHandler(storage Storage) http.Handler {
	server := &Server{store: storage}
	return requestLog(cors(server.auth(server.routes())))
}

func cors(next http.Handler) http.Handler {
	allowed := map[string]bool{}
	for _, origin := range strings.Split(os.Getenv("CORS_ALLOWED_ORIGINS"), ",") {
		if origin = strings.TrimSpace(origin); origin != "" {
			allowed[origin] = true
		}
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if origin != "" && len(allowed) > 0 && !allowed[origin] && !safeCorsMethod(r.Method) {
			http.Error(w, "Cross-origin request denied", http.StatusForbidden)
			return
		}
		if origin != "" && allowed[origin] {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Access-Control-Allow-Credentials", "true")
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS")
			w.Header().Set("Access-Control-Allow-Headers", "Content-Type, X-CSRF-Token")
			w.Header().Add("Vary", "Origin")
			if r.Method == http.MethodOptions {
				w.WriteHeader(http.StatusNoContent)
				return
			}
		} else if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusForbidden)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func safeCorsMethod(method string) bool {
	return method == http.MethodGet || method == http.MethodHead || method == http.MethodOptions
}
