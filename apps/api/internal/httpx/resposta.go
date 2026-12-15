// Package httpx reúne as peças HTTP compartilhadas: respostas JSON e middlewares.
package httpx

import (
	"encoding/json"
	"net/http"
)

// Erro é o corpo padrão de erro da API: {"erro": {"codigo": "...", "mensagem": "..."}}.
type Erro struct {
	Codigo   string `json:"codigo"`
	Mensagem string `json:"mensagem"`
}

// EscreverJSON responde com status e corpo JSON.
func EscreverJSON(w http.ResponseWriter, status int, corpo any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	// Depois do WriteHeader não há como avisar o cliente; o erro de escrita só significa
	// que a conexão caiu.
	_ = json.NewEncoder(w).Encode(corpo)
}

// EscreverErro responde com o corpo padrão de erro. A mensagem vai para quem usa o site:
// nunca coloque detalhes internos (consultas, caminhos, pilhas de chamada).
func EscreverErro(w http.ResponseWriter, status int, codigo, mensagem string) {
	EscreverJSON(w, status, map[string]Erro{"erro": {Codigo: codigo, Mensagem: mensagem}})
}
