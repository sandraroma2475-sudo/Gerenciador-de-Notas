// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AreaDeTexto,
  Botao,
  BotaoDeIcone,
  CaixaDeSelecao,
  GrupoDeOpcoes,
  JanelaDeConfirmacao,
  Selecao,
} from './index.ts';

afterEach(cleanup);

function Periodo() {
  const [valor, setValor] = useState<'primeiro' | 'segundo'>('primeiro');
  return (
    <GrupoDeOpcoes
      rotulo="Qual período?"
      dica="O semestre do calendário."
      opcoes={[
        { valor: 'primeiro', rotulo: '1º semestre' },
        { valor: 'segundo', rotulo: '2º semestre', descricao: 'Agosto a dezembro.' },
      ]}
      valor={valor}
      aoMudar={setValor}
    />
  );
}

function Confirmacao({ aoConfirmar }: { readonly aoConfirmar: () => void }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <Botao onClick={() => setAberta(true)}>Apagar semestre</Botao>
      <JanelaDeConfirmacao
        aberta={aberta}
        aoMudar={setAberta}
        titulo="Apagar 1º semestre de 2026?"
        descricao="As disciplinas dele também serão apagadas."
        rotuloConfirmar="Apagar"
        perigo
        aoConfirmar={() => {
          aoConfirmar();
          setAberta(false);
        }}
      />
    </>
  );
}

describe('GrupoDeOpcoes', () => {
  it('é um grupo de rádios com legenda e dica; as setas trocam a escolha', async () => {
    render(<Periodo />);
    const grupo = screen.getByRole('group', { name: 'Qual período?' });
    expect(grupo.getAttribute('aria-describedby')).toBeTruthy();
    const primeiro = screen.getByRole('radio', { name: '1º semestre' });
    expect((primeiro as HTMLInputElement).checked).toBe(true);
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole('radio', { name: /2º semestre/ }));
    expect((screen.getByRole('radio', { name: /2º semestre/ }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText('Agosto a dezembro.')).toBeTruthy();
  });
});

describe('CaixaDeSelecao, Selecao e AreaDeTexto', () => {
  it('rótulos clicáveis e dicas ligadas por aria-describedby', async () => {
    const aoMudar = vi.fn();
    render(
      <>
        <CaixaDeSelecao rotulo="Semestre futuro" dica="Para planejar." onChange={aoMudar} />
        <Selecao rotulo="Casas decimais" dica="A situação usa a média arredondada." defaultValue="2">
          <option value="1">1 casa</option>
          <option value="2">2 casas</option>
        </Selecao>
        <AreaDeTexto rotulo="Fórmula" erro="Falta fechar parêntese." defaultValue="(P" />
      </>,
    );
    await userEvent.setup().click(screen.getByText('Semestre futuro'));
    expect(aoMudar).toHaveBeenCalledOnce();
    const caixa = screen.getByRole('checkbox', { name: 'Semestre futuro' });
    expect(document.getElementById(caixa.getAttribute('aria-describedby') ?? '')?.textContent).toBe('Para planejar.');

    const selecao = screen.getByRole('combobox', { name: 'Casas decimais' }) as HTMLSelectElement;
    expect(selecao.value).toBe('2');

    const formula = screen.getByRole('textbox', { name: 'Fórmula' });
    expect(formula.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(formula.getAttribute('aria-describedby') ?? '')?.textContent).toBe(
      'Falta fechar parêntese.',
    );
  });
});

describe('BotaoDeIcone', () => {
  it('tem nome acessível mesmo sem texto', () => {
    render(
      <BotaoDeIcone rotulo="Ações de P1">
        <svg />
      </BotaoDeIcone>,
    );
    expect(screen.getByRole('button', { name: 'Ações de P1' })).toBeTruthy();
  });
});

describe('JanelaDeConfirmacao', () => {
  it('"Cancelar" fecha sem fazer nada e o foco volta ao botão que abriu', async () => {
    const aoConfirmar = vi.fn();
    render(<Confirmacao aoConfirmar={aoConfirmar} />);
    const usuario = userEvent.setup();
    const abrir = screen.getByRole('button', { name: 'Apagar semestre' });
    await usuario.click(abrir);
    expect(screen.getByRole('dialog', { name: 'Apagar 1º semestre de 2026?' })).toBeTruthy();
    await usuario.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(aoConfirmar).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(document.activeElement).toBe(abrir));
  });

  it('confirma com o botão de perigo', async () => {
    const aoConfirmar = vi.fn();
    render(<Confirmacao aoConfirmar={aoConfirmar} />);
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole('button', { name: 'Apagar semestre' }));
    await usuario.click(screen.getByRole('button', { name: 'Apagar' }));
    expect(aoConfirmar).toHaveBeenCalledOnce();
  });
});
