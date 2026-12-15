// Package config lê e valida a configuração da API a partir de variáveis de ambiente.
//
// Segredos (chaves do banco etc.) nunca têm valor padrão nem aparecem em logs.
package config

import (
	"errors"
	"fmt"
	"log/slog"
	"net"
	"strconv"
	"strings"
)

// Ambiente em que a API roda.
type Ambiente string

const (
	Desenvolvimento Ambiente = "desenvolvimento"
	Producao        Ambiente = "producao"
)

// LimiteCorpoPadrao é o tamanho máximo do corpo de uma requisição (1 MiB).
// O backup (até 5 MB) é lido no aparelho e nunca é enviado inteiro à API.
const LimiteCorpoPadrao int64 = 1 << 20

// Config é a configuração validada da API.
type Config struct {
	// Host em que o servidor escuta. Vazio = todas as interfaces.
	Host             string
	Porta            string
	Ambiente         Ambiente
	NivelLog         slog.Level
	LimiteCorpoBytes int64
}

// Endereco devolve host:porta para o http.Server.
func (c Config) Endereco() string {
	return net.JoinHostPort(c.Host, c.Porta)
}

// Carregar lê a configuração. Recebe a função de leitura (os.Getenv) para ser testável.
func Carregar(getenv func(string) string) (Config, error) {
	cfg := Config{
		Porta:            "8080",
		Ambiente:         Desenvolvimento,
		NivelLog:         slog.LevelInfo,
		LimiteCorpoBytes: LimiteCorpoPadrao,
	}
	var problemas []error

	if porta := strings.TrimSpace(getenv("PORT")); porta != "" {
		numero, err := strconv.Atoi(porta)
		if err != nil || numero < 1 || numero > 65535 {
			problemas = append(problemas, fmt.Errorf("PORT inválida: %q (use um número de 1 a 65535)", porta))
		} else {
			cfg.Porta = strconv.Itoa(numero)
		}
	}

	switch ambiente := Ambiente(strings.TrimSpace(getenv("AMBIENTE"))); ambiente {
	case "":
	case Desenvolvimento, Producao:
		cfg.Ambiente = ambiente
	default:
		problemas = append(problemas, fmt.Errorf("AMBIENTE inválido: %q (use desenvolvimento ou producao)", ambiente))
	}

	// No desenvolvimento, só o próprio computador acessa a API (e o Windows não
	// pergunta sobre o firewall). Em produção, a plataforma precisa de todas as interfaces.
	if cfg.Ambiente == Desenvolvimento {
		cfg.Host = "127.0.0.1"
	}
	if host := strings.TrimSpace(getenv("HOST")); host != "" {
		if host != "localhost" && net.ParseIP(host) == nil {
			problemas = append(problemas, fmt.Errorf("HOST inválido: %q (use um IP, como 127.0.0.1, ou localhost)", host))
		} else {
			cfg.Host = host
		}
	}

	if nivel := strings.TrimSpace(getenv("NIVEL_LOG")); nivel != "" {
		if err := cfg.NivelLog.UnmarshalText([]byte(nivel)); err != nil {
			problemas = append(problemas, fmt.Errorf("NIVEL_LOG inválido: %q (use debug, info, warn ou error)", nivel))
		}
	}

	if len(problemas) > 0 {
		return Config{}, errors.Join(problemas...)
	}
	return cfg, nil
}
