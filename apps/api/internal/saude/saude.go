// Package saude responde se a API está no ar. Não toca no banco nem expõe versão.
package saude

import (
	"net/http"

	"gerenciador/api/internal/httpx"
)

// Resposta do endpoint de saúde.
type Resposta struct {
	Status string `json:"status"`
}

// Handler responde GET /api/saude.
func Handler(w http.ResponseWriter, _ *http.Request) {
	httpx.EscreverJSON(w, http.StatusOK, Resposta{Status: "ok"})
}
