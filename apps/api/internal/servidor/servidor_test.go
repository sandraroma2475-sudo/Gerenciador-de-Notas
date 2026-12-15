package servidor

import (
	"bytes"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"gerenciador/api/internal/config"
	"gerenciador/api/internal/httpx"
)

func novoServidor(t *testing.T, ambiente config.Ambiente) (http.Handler, *bytes.Buffer) {
	t.Helper()
	var logs bytes.Buffer
	cfg := config.Config{Porta: "0", Ambiente: ambiente, NivelLog: slog.LevelInfo, LimiteCorpoBytes: config.LimiteCorpoPadrao}
	return Novo(cfg, slog.New(slog.NewJSONHandler(&logs, nil))), &logs
}

func TestSaude(t *testing.T) {
	h, _ := novoServidor(t, config.Desenvolvimento)
	resposta := httptest.NewRecorder()
	h.ServeHTTP(resposta, httptest.NewRequest(http.MethodGet, "/api/saude", nil))

	if resposta.Code != http.StatusOK {
		t.Fatalf("status = %d, quero 200", resposta.Code)
	}
	if tipo := resposta.Header().Get("Content-Type"); tipo != "application/json; charset=utf-8" {
		t.Errorf("Content-Type = %q", tipo)
	}
	var corpo map[string]string
	if err := json.NewDecoder(resposta.Body).Decode(&corpo); err != nil || corpo["status"] != "ok" {
		t.Errorf("corpo = %v (erro %v)", corpo, err)
	}
}

func TestRotaInexistenteRespondeJSON(t *testing.T) {
	h, _ := novoServidor(t, config.Desenvolvimento)
	for _, alvo := range []string{"/api/nada", "/"} {
		resposta := httptest.NewRecorder()
		h.ServeHTTP(resposta, httptest.NewRequest(http.MethodGet, alvo, nil))
		if resposta.Code != http.StatusNotFound {
			t.Errorf("%s: status = %d, quero 404", alvo, resposta.Code)
		}
		if !strings.Contains(resposta.Body.String(), `"codigo":"nao_encontrado"`) {
			t.Errorf("%s: corpo = %s", alvo, resposta.Body.String())
		}
	}
}

// Caminhos com ".." são limpos pelo ServeMux, que redireciona para a versão limpa
// (301 até o Go 1.24; 307 nas versões seguintes). O destino limpo também é 404:
// nada escapa das rotas da API.
func TestCaminhoComPontosNaoEscapa(t *testing.T) {
	h, _ := novoServidor(t, config.Desenvolvimento)
	resposta := httptest.NewRecorder()
	h.ServeHTTP(resposta, httptest.NewRequest(http.MethodGet, "/api/saude/../../etc/passwd", nil))

	switch {
	case resposta.Code == http.StatusNotFound:
	case resposta.Code >= 300 && resposta.Code < 400:
		destino := resposta.Header().Get("Location")
		if destino != "/etc/passwd" {
			t.Fatalf("redirecionou para %q, quero o caminho limpo /etc/passwd", destino)
		}
		seguinte := httptest.NewRecorder()
		h.ServeHTTP(seguinte, httptest.NewRequest(http.MethodGet, destino, nil))
		if seguinte.Code != http.StatusNotFound {
			t.Errorf("o caminho limpo respondeu %d, quero 404", seguinte.Code)
		}
	default:
		t.Errorf("status = %d, quero 404 ou um redirecionamento para o caminho limpo", resposta.Code)
	}
}

func TestCabecalhosDeSeguranca(t *testing.T) {
	for _, caso := range []struct {
		ambiente config.Ambiente
		hsts     bool
	}{{config.Desenvolvimento, false}, {config.Producao, true}} {
		h, _ := novoServidor(t, caso.ambiente)
		resposta := httptest.NewRecorder()
		h.ServeHTTP(resposta, httptest.NewRequest(http.MethodGet, "/api/saude", nil))
		cabecalhos := resposta.Header()
		for nome, valor := range map[string]string{
			"X-Content-Type-Options":  "nosniff",
			"X-Frame-Options":         "DENY",
			"Referrer-Policy":         "no-referrer",
			"Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
			"Cache-Control":           "no-store",
		} {
			if cabecalhos.Get(nome) != valor {
				t.Errorf("%s: %s = %q, quero %q", caso.ambiente, nome, cabecalhos.Get(nome), valor)
			}
		}
		if temHSTS := cabecalhos.Get("Strict-Transport-Security") != ""; temHSTS != caso.hsts {
			t.Errorf("%s: HSTS presente = %v, quero %v", caso.ambiente, temHSTS, caso.hsts)
		}
		if len(cabecalhos.Get("X-Request-Id")) != 24 {
			t.Errorf("X-Request-Id = %q", cabecalhos.Get("X-Request-Id"))
		}
	}
}

func TestLogSemDadosPessoais(t *testing.T) {
	h, logs := novoServidor(t, config.Desenvolvimento)
	requisicao := httptest.NewRequest(http.MethodGet, "/api/saude?email=fulana@exemplo.com", nil)
	requisicao.Header.Set("User-Agent", "NavegadorDaFulana/1.0")
	h.ServeHTTP(httptest.NewRecorder(), requisicao)

	linha := logs.String()
	if !strings.Contains(linha, `"rota":"GET /api/saude"`) || !strings.Contains(linha, `"status":200`) {
		t.Errorf("log sem rota ou status: %s", linha)
	}
	for _, proibido := range []string{"fulana", "Navegador", "192.0.2.1", "email="} {
		if strings.Contains(linha, proibido) {
			t.Errorf("log contém %q: %s", proibido, linha)
		}
	}
}

func handlerQueLeOCorpo() http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if _, err := io.ReadAll(r.Body); err != nil {
			if httpx.CorpoGrandeDemais(err) {
				httpx.EscreverErro(w, http.StatusRequestEntityTooLarge, "corpo_grande", "Dados grandes demais.")
				return
			}
			httpx.EscreverErro(w, http.StatusBadRequest, "corpo_invalido", "Não deu para ler os dados.")
			return
		}
		w.WriteHeader(http.StatusNoContent)
	})
}

func TestLimiteDoCorpo(t *testing.T) {
	h := httpx.LimitarCorpo(10)(handlerQueLeOCorpo())
	resposta := httptest.NewRecorder()
	h.ServeHTTP(resposta, httptest.NewRequest(http.MethodPost, "/", strings.NewReader(strings.Repeat("a", 11))))
	if resposta.Code != http.StatusRequestEntityTooLarge {
		t.Errorf("status = %d, quero 413", resposta.Code)
	}
	resposta = httptest.NewRecorder()
	h.ServeHTTP(resposta, httptest.NewRequest(http.MethodPost, "/", strings.NewReader("pequeno")))
	if resposta.Code != http.StatusNoContent {
		t.Errorf("status = %d, quero 204", resposta.Code)
	}
}

func TestRecuperarDePanic(t *testing.T) {
	var logs bytes.Buffer
	logger := slog.New(slog.NewJSONHandler(&logs, nil))
	h := httpx.Encadear(http.HandlerFunc(func(http.ResponseWriter, *http.Request) {
		panic("segredo interno: senha=123")
	}), httpx.IDRequisicao, httpx.Recuperar(logger))

	resposta := httptest.NewRecorder()
	h.ServeHTTP(resposta, httptest.NewRequest(http.MethodGet, "/", nil))
	if resposta.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d, quero 500", resposta.Code)
	}
	if strings.Contains(resposta.Body.String(), "senha") {
		t.Errorf("detalhe interno vazou na resposta: %s", resposta.Body.String())
	}
	if !strings.Contains(logs.String(), "panic") {
		t.Errorf("panic não foi registrado no log")
	}
}

func TestProtecaoCSRF(t *testing.T) {
	ok := http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusNoContent) })
	h := httpx.ProtegerCSRF(ok)
	casos := []struct {
		nome       string
		metodo     string
		cabecalhos map[string]string
		corpo      string
		status     int
	}{
		{"GET de outro site passa", http.MethodGet, map[string]string{"Sec-Fetch-Site": "cross-site"}, "", 204},
		{"POST do mesmo site passa", http.MethodPost, map[string]string{"Sec-Fetch-Site": "same-origin", "Content-Type": "application/json"}, "{}", 204},
		{"POST de outro site é barrado", http.MethodPost, map[string]string{"Sec-Fetch-Site": "cross-site", "Content-Type": "application/json"}, "{}", 403},
		{"POST de site irmão é barrado", http.MethodPost, map[string]string{"Sec-Fetch-Site": "same-site", "Content-Type": "application/json"}, "{}", 403},
		{"Origin diferente é barrado", http.MethodDelete, map[string]string{"Origin": "https://malicioso.exemplo"}, "", 403},
		{"Origin igual passa", http.MethodDelete, map[string]string{"Origin": "http://example.com"}, "", 204},
		{"cliente sem navegador passa", http.MethodPost, map[string]string{"Content-Type": "application/json"}, "{}", 204},
		{"formulário HTML é recusado", http.MethodPost, map[string]string{"Sec-Fetch-Site": "same-origin", "Content-Type": "application/x-www-form-urlencoded"}, "a=1", 415},
		{"JSON com charset passa", http.MethodPut, map[string]string{"Content-Type": "application/json; charset=utf-8"}, "{}", 204},
	}
	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			requisicao := httptest.NewRequest(caso.metodo, "http://example.com/api/x", strings.NewReader(caso.corpo))
			for nome, valor := range caso.cabecalhos {
				requisicao.Header.Set(nome, valor)
			}
			resposta := httptest.NewRecorder()
			h.ServeHTTP(resposta, requisicao)
			if resposta.Code != caso.status {
				t.Errorf("status = %d, quero %d (corpo %s)", resposta.Code, caso.status, resposta.Body.String())
			}
		})
	}
}
