// Comando api: sobe o servidor HTTP da API do Gerenciador Acadêmico.
package main

import (
	"context"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"gerenciador/api/internal/config"
	"gerenciador/api/internal/servidor"
)

func main() {
	if err := executar(context.Background(), os.Getenv, os.Stdout); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func executar(ctx context.Context, getenv func(string) string, saida io.Writer) error {
	cfg, err := config.Carregar(getenv)
	if err != nil {
		return fmt.Errorf("configuração inválida: %w", err)
	}
	logger := slog.New(slog.NewJSONHandler(saida, &slog.HandlerOptions{Level: cfg.NivelLog}))

	srv := &http.Server{
		Addr:              cfg.Endereco(),
		Handler:           servidor.Novo(cfg, logger),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
		MaxHeaderBytes:    16 << 10,
		ErrorLog:          slog.NewLogLogger(logger.Handler(), slog.LevelWarn),
	}

	ctx, parar := signal.NotifyContext(ctx, os.Interrupt, syscall.SIGTERM)
	defer parar()

	falhou := make(chan error, 1)
	go func() {
		logger.Info("API no ar", "endereco", cfg.Endereco(), "ambiente", cfg.Ambiente)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			falhou <- err
		}
	}()

	select {
	case err := <-falhou:
		return fmt.Errorf("servidor parou: %w", err)
	case <-ctx.Done():
	}

	logger.Info("desligando com calma")
	desligar, cancelar := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancelar()
	return srv.Shutdown(desligar)
}
