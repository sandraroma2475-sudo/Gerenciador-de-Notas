// Package servidor monta as rotas e a pilha de middlewares da API.
package servidor

import (
	"log/slog"
	"net/http"

	"gerenciador/api/internal/config"
	"gerenciador/api/internal/httpx"
	"gerenciador/api/internal/saude"
)

// Novo devolve o handler HTTP completo da API.
func Novo(cfg config.Config, logger *slog.Logger) http.Handler {
	rotas := http.NewServeMux()
	rotas.HandleFunc("GET /api/saude", saude.Handler)
	// Qualquer outra rota (ou método) responde 404 em JSON, sem revelar o que existe.
	rotas.HandleFunc("/", func(w http.ResponseWriter, _ *http.Request) {
		httpx.EscreverErro(w, http.StatusNotFound, "nao_encontrado", "Rota não encontrada.")
	})

	return httpx.Encadear(rotas,
		httpx.IDRequisicao,
		httpx.RegistrarRequisicoes(logger),
		httpx.Recuperar(logger),
		httpx.CabecalhosDeSeguranca(cfg.Ambiente == config.Producao),
		httpx.LimitarCorpo(cfg.LimiteCorpoBytes),
		httpx.ProtegerCSRF,
	)
}
