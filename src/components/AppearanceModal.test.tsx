import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import AppearanceModal from './AppearanceModal';
import { useUI } from '../store/useUI';
import { DEFAULT_THEME, PALETTES, STYLES, readTheme } from '../theme/theme';
import { useTheme } from '../theme/useTheme';

// jsdom no implementa la apertura de <dialog>
const proto = HTMLDialogElement.prototype;
const original = { showModal: proto.showModal, close: proto.close };
beforeAll(() => {
  proto.showModal = function () { this.setAttribute('open', ''); };
  proto.close = function () { this.removeAttribute('open'); };
});
afterAll(() => { Object.assign(proto, original); });

describe('AppearanceModal', () => {
  beforeEach(() => {
    localStorage.clear();
    useTheme.setState(DEFAULT_THEME);
    useUI.setState({ appearanceOpen: true });
  });
  afterEach(cleanup);

  it('ofrece las estéticas, enfoca la activa y desactiva las que faltan por hacer', () => {
    render(<AppearanceModal />);
    expect(screen.getByRole('radiogroup', { name: 'Estética' })).toBeInTheDocument();
    for (const s of STYLES) {
      const radio = screen.getByRole<HTMLInputElement>('radio', { name: new RegExp(s.name) });
      expect(radio.disabled).toBe(!s.available);
      expect(radio.checked).toBe(s.id === 'dorfic');
    }
    expect(screen.getByRole('radio', { name: 'DORFIC' })).toHaveFocus();
  });

  it('muestra las paletas solo con saas y aplica el cambio al momento', () => {
    const { rerender } = render(<AppearanceModal />);
    expect(screen.queryByRole('radiogroup', { name: 'Paleta' })).toBeNull();
    useTheme.setState({ style: 'saas' });
    rerender(<AppearanceModal />);
    fireEvent.click(screen.getByRole('radio', { name: 'Oscura' }));
    expect(document.documentElement.dataset.palette).toBe('dark');
    expect(readTheme().palette).toBe('dark');
  });

  it('muestra las variantes de la estética activa y cada una recuerda la suya', () => {
    render(<AppearanceModal />);
    const names = () => within(screen.getByRole('radiogroup', { name: 'Variante' })).getAllByRole('radio').map(r => r.closest('label')!.textContent);
    expect(names()).toEqual(['Sólido', 'Flotante']);
    expect(screen.getByRole('radio', { name: 'Sólido' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'Flotante' }));
    expect(document.documentElement.dataset.variant).toBe('floating');

    fireEvent.click(screen.getByRole('radio', { name: 'Windows 95' }));
    expect(names()).toEqual(['Clásico', 'Pizarra']);
    expect(document.documentElement.dataset.variant).toBe('classic');

    fireEvent.click(screen.getByRole('radio', { name: 'SaaS' }));
    expect(screen.queryByRole('radiogroup', { name: 'Variante' })).toBeNull();
    expect(document.documentElement.dataset.variant).toBeUndefined();

    fireEvent.click(screen.getByRole('radio', { name: 'DORFIC' }));
    expect(screen.getByRole('radio', { name: 'Flotante' })).toBeChecked();
    expect(readTheme().variants).toEqual({ dorfic: 'floating', aero: 'solid', win95: 'classic' });
  });

  it('agrupa todas las paletas en claras y oscuras', () => {
    useTheme.setState({ style: 'saas' });
    render(<AppearanceModal />);
    for (const [title, scheme] of [['Claras', 'light'], ['Oscuras', 'dark']]) {
      const names = within(screen.getByRole('group', { name: title })).getAllByRole('radio').map(r => r.closest('label')!.textContent);
      expect(names).toEqual(PALETTES.filter(p => p.scheme === scheme).map(p => p.name));
    }
  });

  it('se cierra con su botón', () => {
    render(<AppearanceModal />);
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(useUI.getState().appearanceOpen).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
