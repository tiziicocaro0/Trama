import '@testing-library/jest-dom/vitest';
import { createElement } from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import AvisosFlotantes from './components/avisos/AvisosFlotantes.jsx';
import { limpiarAvisos } from './components/avisos/avisosFlotantes.js';

// Simula las consultas de medios del navegador en jsdom.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  configurable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: query === '(min-width: 40rem)',
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Igual que en App: los avisos flotantes están siempre montados, así cada test
// puede buscar el "Guardamos…" o el error que dispara una pantalla.
beforeEach(() => {
  render(createElement(AvisosFlotantes));
});

afterEach(() => {
  cleanup();
  limpiarAvisos();
  localStorage.clear();
  sessionStorage.clear();
});
