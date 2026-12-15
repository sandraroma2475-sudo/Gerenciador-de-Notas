package main

import (
	"context"
	"io"
	"net"
	"net/http"
	"strconv"
	"strings"
	"testing"
	"time"
)

func TestExecutarRecusaConfiguracaoInvalida(t *testing.T) {
	getenv := func(chave string) string {
		if chave == "PORT" {
			return "porta"
		}
		return ""
	}
	err := executar(t.Context(), getenv, io.Discard)
	if err == nil || !strings.Contains(err.Error(), "configuração inválida") {
		t.Fatalf("erro = %v", err)
	}
}

func TestExecutarSobeResponseEDesligaComCalma(t *testing.T) {
	ouvinte, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	porta := strconv.Itoa(ouvinte.Addr().(*net.TCPAddr).Port)
	_ = ouvinte.Close()

	ctx, cancelar := context.WithCancel(t.Context())
	terminou := make(chan error, 1)
	go func() {
		terminou <- executar(ctx, func(chave string) string {
			if chave == "PORT" {
				return porta
			}
			return ""
		}, io.Discard)
	}()

	cliente := &http.Client{Timeout: time.Second}
	var resposta *http.Response
	for tentativa := 0; tentativa < 50; tentativa++ {
		resposta, err = cliente.Get("http://127.0.0.1:" + porta + "/api/saude")
		if err == nil {
			break
		}
		time.Sleep(20 * time.Millisecond)
	}
	if err != nil {
		t.Fatalf("a API não respondeu: %v", err)
	}
	_ = resposta.Body.Close()
	if resposta.StatusCode != http.StatusOK {
		t.Errorf("status = %d", resposta.StatusCode)
	}

	cancelar()
	select {
	case err := <-terminou:
		if err != nil {
			t.Errorf("desligamento com erro: %v", err)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("a API não desligou")
	}
}
