package httpx

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"log/slog"
	"mime"
	"net/http"
	"net/url"
	"time"
)

// Middleware embrulha um handler.
type Middleware func(http.Handler) http.Handler

// Encadear aplica os middlewares na ordem dada: o primeiro é o mais externo.
func Encadear(h http.Handler, middlewares ...Middleware) http.Handler {
	for i := len(middlewares) - 1; i >= 0; i-- {
		h = middlewares[i](h)
	}
	return h
}

type chaveContexto struct{}

// IDDaRequisicao devolve o id gerado para a requisição (vazio se não houver).
func IDDaRequisicao(ctx context.Context) string {
	id, _ := ctx.Value(chaveContexto{}).(string)
	return id
}

// IDRequisicao gera um id aleatório por requisição, devolvido no cabeçalho X-Request-Id
// e usado nos logs, para rastrear um erro relatado sem guardar dados da pessoa.
func IDRequisicao(proximo http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		bytes := make([]byte, 12)
		_, _ = rand.Read(bytes) // crypto/rand.Read não falha (Go 1.24+).
		id := hex.EncodeToString(bytes)
		w.Header().Set("X-Request-Id", id)
		proximo.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), chaveContexto{}, id)))
	})
}

// CabecalhosDeSeguranca define os cabeçalhos de segurança das respostas da API.
// HSTS só em produção (no desenvolvimento a API roda em http://localhost).
func CabecalhosDeSeguranca(producao bool) Middleware {
	return func(proximo http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			h := w.Header()
			h.Set("X-Content-Type-Options", "nosniff")
			h.Set("Referrer-Policy", "no-referrer")
			h.Set("X-Frame-Options", "DENY")
			h.Set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
			h.Set("Cross-Origin-Opener-Policy", "same-origin")
			h.Set("Cross-Origin-Resource-Policy", "same-origin")
			h.Set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
			h.Set("Cache-Control", "no-store")
			if producao {
				h.Set("Strict-Transport-Security", "max-age=63072000; includeSubDomains")
			}
			proximo.ServeHTTP(w, r)
		})
	}
}

// LimitarCorpo corta corpos maiores que o limite (o handler recebe *http.MaxBytesError ao ler).
func LimitarCorpo(limite int64) Middleware {
	return func(proximo http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			r.Body = http.MaxBytesReader(w, r.Body, limite)
			proximo.ServeHTTP(w, r)
		})
	}
}

// CorpoGrandeDemais diz se o erro de leitura veio do limite de tamanho.
func CorpoGrandeDemais(err error) bool {
	var limite *http.MaxBytesError
	return errors.As(err, &limite)
}

func metodoSeguro(metodo string) bool {
	return metodo == http.MethodGet || metodo == http.MethodHead || metodo == http.MethodOptions
}

// ProtegerCSRF barra requisições que alteram dados vindas de outro site.
//
// Usa Sec-Fetch-Site (enviado pelos navegadores atuais) e, na falta dele, compara o
// Origin com o Host. Requisições sem nenhum dos dois não vêm de navegador e passam:
// CSRF é um ataque via navegador. Exige também corpo JSON, o que impede formulários
// HTML de outro site de enviar dados sem passar pelo CORS.
// Quando o go.mod subir para Go 1.25+, trocar por http.CrossOriginProtection.
func ProtegerCSRF(proximo http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if metodoSeguro(r.Method) {
			proximo.ServeHTTP(w, r)
			return
		}
		switch r.Header.Get("Sec-Fetch-Site") {
		case "same-origin", "none":
		case "":
			if origem := r.Header.Get("Origin"); origem != "" {
				endereco, err := url.Parse(origem)
				if err != nil || endereco.Host != r.Host {
					EscreverErro(w, http.StatusForbidden, "origem_recusada", "Requisição de outro site recusada.")
					return
				}
			}
		default:
			EscreverErro(w, http.StatusForbidden, "origem_recusada", "Requisição de outro site recusada.")
			return
		}
		if r.ContentLength != 0 {
			tipo, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
			if err != nil || tipo != "application/json" {
				EscreverErro(w, http.StatusUnsupportedMediaType, "tipo_nao_suportado", "Envie os dados em JSON.")
				return
			}
		}
		proximo.ServeHTTP(w, r)
	})
}

// Recuperar transforma um panic em resposta 500 genérica e registra o erro no log.
func Recuperar(logger *slog.Logger) Middleware {
	return func(proximo http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			defer func() {
				valor := recover()
				if valor == nil {
					return
				}
				// ErrAbortHandler é o jeito do net/http de abortar uma resposta: segue adiante.
				if valor == http.ErrAbortHandler {
					panic(valor)
				}
				logger.ErrorContext(r.Context(), "panic ao atender requisição",
					"id", IDDaRequisicao(r.Context()), "erro", valor)
				EscreverErro(w, http.StatusInternalServerError, "interno", "Erro interno. Tente de novo em instantes.")
			}()
			proximo.ServeHTTP(w, r)
		})
	}
}

type respostaComStatus struct {
	http.ResponseWriter
	status int
}

func (r *respostaComStatus) WriteHeader(status int) {
	if r.status == 0 {
		r.status = status
	}
	r.ResponseWriter.WriteHeader(status)
}

func (r *respostaComStatus) Write(dados []byte) (int, error) {
	if r.status == 0 {
		r.status = http.StatusOK
	}
	return r.ResponseWriter.Write(dados)
}

func (r *respostaComStatus) Unwrap() http.ResponseWriter { return r.ResponseWriter }

// RegistrarRequisicoes escreve uma linha de log por requisição.
//
// Minimização (LGPD): registra a rota (o padrão, ex.: "GET /api/saude"), nunca o caminho
// real, a query string, o corpo, o IP ou o navegador.
func RegistrarRequisicoes(logger *slog.Logger) Middleware {
	return func(proximo http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			inicio := time.Now()
			resposta := &respostaComStatus{ResponseWriter: w}
			proximo.ServeHTTP(resposta, r)
			rota := r.Pattern
			if rota == "" || rota == "/" {
				rota = "(desconhecida)"
			}
			status := resposta.status
			if status == 0 {
				status = http.StatusOK
			}
			logger.InfoContext(r.Context(), "requisição",
				"id", IDDaRequisicao(r.Context()),
				"metodo", r.Method,
				"rota", rota,
				"status", status,
				"duracao_ms", time.Since(inicio).Milliseconds(),
			)
		})
	}
}
