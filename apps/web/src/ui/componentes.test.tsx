// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Abas, Botao, Campo, Deslizante, Janela, NumeroQueConta, ProvedorDeAvisos, useAvisos } from './index.ts';

afterEach(cleanup);

/** Componentes de apoio dos testes (no nível do módulo, como o React espera). */
function Apagador({ aoDesfazer }: { readonly aoDesfazer: () => void }) {
  const avisar = useAvisos();
  return (
    <button
      type="button"
      onClick={() => avisar({ texto: 'Disciplina apagada.', acao: { rotulo: 'Desfazer', aoClicar: aoDesfazer } })}
    >
      Apagar
    </button>
  );
}

function Nota() {
  const [valor, setValor] = useState(5);
  return (
    <Deslizante
      rotulo="Nota da P2"
      valor={valor}
      aoMudar={setValor}
      passo={0.5}
      textoDoValor={(v) => v.toFixed(1).replace('.', ',')}
    />
  );
}

describe('Botao', () => {
  it('é um <button type="button"> por padrão e responde ao clique', async () => {
    const aoClicar = vi.fn();
    render(<Botao onClick={aoClicar}>Salvar</Botao>);
    const botao = screen.getByRole('button', { name: 'Salvar' });
    expect(botao.getAttribute('type')).toBe('button');
    await userEvent.setup().click(botao);
    expect(aoClicar).toHaveBeenCalledOnce();
  });

  it('carregando: fica desabilitado, avisa que está ocupado e troca o texto', () => {
    render(
      <Botao carregando textoCarregando="Salvando…">
        Salvar
      </Botao>,
    );
    const botao = screen.getByRole('button', { name: 'Salvando…' });
    expect(botao.hasAttribute('disabled')).toBe(true);
    expect(botao.getAttribute('aria-busy')).toBe('true');
  });
});

describe('Campo', () => {
  it('liga rótulo, dica e erro ao campo', () => {
    render(<Campo rotulo="Nota da P1" dica="De 0 a 10." erro="Use uma nota de 0 a 10." />);
    const campo = screen.getByLabelText('Nota da P1');
    expect(campo.getAttribute('aria-invalid')).toBe('true');
    const descritores = (campo.getAttribute('aria-describedby') ?? '').split(' ');
    const textos = descritores.map((id) => document.getElementById(id)?.textContent);
    expect(textos).toEqual(['De 0 a 10.', 'Use uma nota de 0 a 10.']);
  });

  it('sem erro, não marca o campo como inválido', () => {
    render(<Campo rotulo="Nome" />);
    expect(screen.getByLabelText('Nome').hasAttribute('aria-invalid')).toBe(false);
  });
});

describe('Janela', () => {
  it('abre pelo gatilho com o título como nome, fecha com Esc e devolve o foco', async () => {
    const usuario = userEvent.setup();
    render(
      <Janela titulo="Apagar disciplina?" gatilho={<button type="button">Apagar</button>}>
        <p>As avaliações também serão apagadas.</p>
      </Janela>,
    );
    const gatilho = screen.getByRole('button', { name: 'Apagar' });
    await usuario.click(gatilho);
    expect(screen.getByRole('dialog', { name: 'Apagar disciplina?' })).toBeTruthy();

    await usuario.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(gatilho);
  });

  it('o botão de fechar tem nome acessível', async () => {
    const usuario = userEvent.setup();
    render(
      <Janela titulo="Detalhes" gatilho={<button type="button">Ver</button>}>
        conteúdo
      </Janela>,
    );
    await usuario.click(screen.getByRole('button', { name: 'Ver' }));
    await usuario.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Abas', () => {
  it('troca de painel pelo clique e pelas setas', async () => {
    const usuario = userEvent.setup();
    render(
      <Abas
        rotulo="Partes da disciplina"
        abas={[
          { valor: 'notas', rotulo: 'Notas', conteudo: <p>Lista de notas</p> },
          { valor: 'criterio', rotulo: 'Critério', conteudo: <p>Pesos e fórmula</p> },
        ]}
      />,
    );
    expect(screen.getByRole('tablist', { name: 'Partes da disciplina' })).toBeTruthy();
    expect(screen.getByText('Lista de notas')).toBeTruthy();

    await usuario.click(screen.getByRole('tab', { name: 'Critério' }));
    expect(screen.getByText('Pesos e fórmula')).toBeTruthy();

    await usuario.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Notas' }));
  });
});

describe('Avisos', () => {
  it('mostra o aviso e chama a ação de desfazer', async () => {
    const usuario = userEvent.setup();
    const aoDesfazer = vi.fn();
    render(
      <ProvedorDeAvisos>
        <Apagador aoDesfazer={aoDesfazer} />
      </ProvedorDeAvisos>,
    );
    await usuario.click(screen.getByRole('button', { name: 'Apagar' }));
    expect(screen.getAllByText('Disciplina apagada.').length).toBeGreaterThan(0);
    await usuario.click(screen.getByRole('button', { name: 'Desfazer' }));
    expect(aoDesfazer).toHaveBeenCalledOnce();
  });

  it('fora do provedor, explica o erro', () => {
    const erro = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Apagador aoDesfazer={() => undefined} />)).toThrow(/ProvedorDeAvisos/);
    erro.mockRestore();
  });
});

describe('Deslizante', () => {
  it('tem nome, lê o valor em português e anda com as setas', async () => {
    const usuario = userEvent.setup();
    render(<Nota />);
    const controle = screen.getByRole('slider', { name: 'Nota da P2' });
    expect(controle.getAttribute('aria-valuetext')).toBe('5,0');
    controle.focus();
    await usuario.keyboard('{ArrowRight}');
    expect(controle.getAttribute('aria-valuetext')).toBe('5,5');
    await usuario.keyboard('{End}');
    expect(controle.getAttribute('aria-valuenow')).toBe('10');
  });
});

describe('NumeroQueConta', () => {
  it('leitores de tela recebem só o valor final', () => {
    render(<NumeroQueConta valor={5.7} formatar={(v) => v.toFixed(2).replace('.', ',')} />);
    const final = document.querySelector('.so-leitor');
    expect(final?.textContent).toBe('5,70');
  });
});
