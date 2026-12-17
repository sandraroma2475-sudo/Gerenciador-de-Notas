import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Fontes auto-hospedadas: carregar do Google Fonts enviaria o IP de cada visita ao Google (ADR 0013).
import '@fontsource-variable/caveat';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/inter';
import './estilo/index.css';
import { roteador } from './rotas.tsx';

const raiz = document.getElementById('raiz');
if (raiz === null) throw new Error('Elemento #raiz não encontrado no index.html');

createRoot(raiz).render(
  <StrictMode>
    <RouterProvider router={roteador} />
  </StrictMode>,
);
