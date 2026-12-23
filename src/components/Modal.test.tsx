import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { useRef } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Modal from './Modal';

// jsdom no implementa la apertura de <dialog>; el foco atrapado y devuelto lo pone el navegador
const proto = HTMLDialogElement.prototype;
const original = { showModal: proto.showModal, close: proto.close };
beforeAll(() => {
  proto.showModal = function () { this.setAttribute('open', ''); };
  proto.close = function () { this.removeAttribute('open'); };
});
afterAll(() => { Object.assign(proto, original); });
afterEach(cleanup);

function Example({ onClose }: { onClose: () => void }) {
  const second = useRef<HTMLButtonElement>(null);
  return (
    <Modal onClose={onClose} labelledBy="t" initialFocus={second}>
      <h2 id="t">Título</h2>
      <button>Uno</button>
      <button ref={second}>Dos</button>
    </Modal>
  );
}

describe('Modal', () => {
  it('se anuncia con su título, se abre y enfoca el control indicado', () => {
    render(<Example onClose={() => {}} />);
    const dialog = screen.getByRole('dialog', { name: 'Título' });
    expect(dialog).toHaveAttribute('open');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Dos')).toHaveFocus();
  });

  it('se cierra al cancelar o pulsar el velo, no al pulsar dentro', () => {
    const onClose = vi.fn();
    render(<Example onClose={onClose} />);
    fireEvent.click(screen.getByText('Uno'));
    // Arrastre que empieza dentro y se suelta en el velo
    fireEvent.pointerDown(screen.getByText('Título'));
    fireEvent.click(screen.getByRole('dialog'));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.pointerDown(screen.getByRole('dialog'));
    fireEvent.click(screen.getByRole('dialog'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('Escape no llega a los atajos del mapa', () => {
    const onWindowKey = vi.fn();
    window.addEventListener('keydown', onWindowKey);
    render(<Example onClose={() => {}} />);
    fireEvent.keyDown(screen.getByText('Uno'), { key: 'Escape' });
    expect(onWindowKey).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByText('Uno'), { key: 'a' });
    expect(onWindowKey).toHaveBeenCalledTimes(1);
    window.removeEventListener('keydown', onWindowKey);
  });
});
