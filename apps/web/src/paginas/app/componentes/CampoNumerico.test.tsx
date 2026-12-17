// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { CampoNumerico } from './CampoNumerico.tsx';

afterEach(cleanup);

function Peso() {
  const [valor, setValor] = useState(3);
  return (
    <>
      <CampoNumerico rotulo="Peso" valor={valor} aoMudar={setValor} max={100} />
      <output>{valor}</output>
    </>
  );
}

describe('CampoNumerico', () => {
  it('manda cada valor válido na hora, aceitando vírgula', async () => {
    render(<Peso />);
    const usuario = userEvent.setup();
    const campo = screen.getByRole('textbox', { name: 'Peso' });
    await usuario.clear(campo);
    await usuario.type(campo, '2,5');
    expect(screen.getByRole('status').textContent).toBe('2.5');
  });

  it('ao sair com um texto inválido, volta ao último valor e diz isso', async () => {
    render(<Peso />);
    const usuario = userEvent.setup();
    const campo = screen.getByRole('textbox', { name: 'Peso' });
    await usuario.clear(campo);
    await usuario.type(campo, 'abc');
    await usuario.tab();
    expect((campo as HTMLInputElement).value).toBe('3');
    expect(screen.getByText('Use um número de 0 a 100. Ficou 3.')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('3');
  });
});
