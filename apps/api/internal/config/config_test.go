package config

import (
	"log/slog"
	"strings"
	"testing"
)

func ambiente(valores map[string]string) func(string) string {
	return func(chave string) string { return valores[chave] }
}

func TestCarregarPadroes(t *testing.T) {
	cfg, err := Carregar(ambiente(nil))
	if err != nil {
		t.Fatalf("erro inesperado: %v", err)
	}
	if cfg.Porta != "8080" || cfg.Ambiente != Desenvolvimento || cfg.NivelLog != slog.LevelInfo {
		t.Errorf("padrões errados: %+v", cfg)
	}
	if cfg.Endereco() != "127.0.0.1:8080" {
		t.Errorf("no desenvolvimento a API deve escutar só no próprio computador, veio %q", cfg.Endereco())
	}
	if cfg.LimiteCorpoBytes != LimiteCorpoPadrao {
		t.Errorf("limite do corpo = %d, quero %d", cfg.LimiteCorpoBytes, LimiteCorpoPadrao)
	}
}

func TestCarregarValoresValidos(t *testing.T) {
	cfg, err := Carregar(ambiente(map[string]string{"PORT": " 3000 ", "AMBIENTE": "producao", "NIVEL_LOG": "warn"}))
	if err != nil {
		t.Fatalf("erro inesperado: %v", err)
	}
	if cfg.Porta != "3000" || cfg.Ambiente != Producao || cfg.NivelLog != slog.LevelWarn {
		t.Errorf("valores errados: %+v", cfg)
	}
	if cfg.Endereco() != ":3000" {
		t.Errorf("em produção a API escuta em todas as interfaces, veio %q", cfg.Endereco())
	}
}

func TestCarregarHostExplicito(t *testing.T) {
	for host, esperado := range map[string]string{
		"0.0.0.0":   "0.0.0.0:8080",
		"localhost": "localhost:8080",
		"::1":       "[::1]:8080",
	} {
		cfg, err := Carregar(ambiente(map[string]string{"HOST": host}))
		if err != nil {
			t.Fatalf("HOST=%s: erro inesperado: %v", host, err)
		}
		if cfg.Endereco() != esperado {
			t.Errorf("HOST=%s: endereço = %q, quero %q", host, cfg.Endereco(), esperado)
		}
	}
}

func TestCarregarRecusaValoresInvalidos(t *testing.T) {
	casos := []struct {
		nome    string
		valores map[string]string
		trecho  string
	}{
		{"porta com letras", map[string]string{"PORT": "80a"}, "PORT"},
		{"porta zero", map[string]string{"PORT": "0"}, "PORT"},
		{"porta grande", map[string]string{"PORT": "70000"}, "PORT"},
		{"ambiente desconhecido", map[string]string{"AMBIENTE": "teste"}, "AMBIENTE"},
		{"nível de log desconhecido", map[string]string{"NIVEL_LOG": "tudo"}, "NIVEL_LOG"},
		{"host que não é IP", map[string]string{"HOST": "exemplo.com"}, "HOST"},
	}
	for _, caso := range casos {
		t.Run(caso.nome, func(t *testing.T) {
			_, err := Carregar(ambiente(caso.valores))
			if err == nil || !strings.Contains(err.Error(), caso.trecho) {
				t.Errorf("erro = %v, quero algo sobre %s", err, caso.trecho)
			}
		})
	}
}

func TestCarregarJuntaTodosOsProblemas(t *testing.T) {
	_, err := Carregar(ambiente(map[string]string{"PORT": "x", "AMBIENTE": "y"}))
	if err == nil || !strings.Contains(err.Error(), "PORT") || !strings.Contains(err.Error(), "AMBIENTE") {
		t.Errorf("quero os dois problemas no erro, veio: %v", err)
	}
}
