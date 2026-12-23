import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import AppearanceModal from './AppearanceModal';
import { useUI } from '../store/useUI';
import { DEFAULT_THEME, STYLES, readTheme } from '../theme/theme';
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

  it('se cierra con su botón', () => {
    render(<AppearanceModal />);
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(useUI.getState().appearanceOpen).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
