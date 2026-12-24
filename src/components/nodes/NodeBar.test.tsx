import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ReactFlowProvider } from 'reactflow';
import { NodeBar, BarRange } from './NodeBar';
import { NODE_BAR_SLOTS, pickNodeBarSlot } from '../../lib/nodeBarSlot';
import { useUI } from '../../store/useUI';

describe('pickNodeBarSlot', () => {
  it('va arriba salvo que tape el nodo y abajo haya sitio', () => {
    expect(pickNodeBarSlot(300, 350, 800)).toBe('top');
    expect(pickNodeBarSlot(20, 80, 800)).toBe('bottom');
    expect(pickNodeBarSlot(20, 780, 800)).toBe('top');
    expect(pickNodeBarSlot(700, 780, 800)).toBe('top');
    // Con la cabecera flotando sobre el lienzo, el hueco de arriba está más abajo
    expect(pickNodeBarSlot(180, 260, 800)).toBe('top');
    expect(pickNodeBarSlot(180, 260, 800, 80)).toBe('bottom');
  });
});

describe('NodeBar', () => {
  const onNodeEvent = vi.fn();
  const onChange = vi.fn();
  const setup = () => render(
    <ReactFlowProvider>
      <div id={NODE_BAR_SLOTS.top} />
      <div data-testid="nodo" onPointerDown={onNodeEvent} onPointerMove={onNodeEvent} onPointerUp={onNodeEvent} onMouseDown={onNodeEvent} onClick={onNodeEvent} onKeyDown={onNodeEvent}>
        <NodeBar nodeId="t1" label="Formato">
          <BarRange label="Tamaño" title="Tamaño" min={10} max={160} step={1} value={20} onChange={onChange} />
        </NodeBar>
      </div>
    </ReactFlowProvider>
  );

  beforeEach(() => {
    vi.clearAllMocks();
    act(() => useUI.setState({ selectedIds: ['t1'] }));
  });
  afterEach(() => {
    cleanup();
    act(() => useUI.setState({ selectedIds: [] }));
  });

  it('se dibuja en el hueco fijo, fuera del nodo', () => {
    setup();
    const bar = screen.getByRole('toolbar', { name: 'Formato' });
    expect(document.getElementById(NODE_BAR_SLOTS.top)).toContainElement(bar);
    expect(screen.getByTestId('nodo')).not.toContainElement(bar);
  });

  it('usar el slider no envía eventos de puntero ni flechas de teclado al nodo', () => {
    setup();
    const slider = screen.getByRole('slider');
    fireEvent.pointerDown(slider);
    fireEvent.mouseDown(slider);
    fireEvent.pointerMove(slider);
    fireEvent.change(slider, { target: { value: '90' } });
    fireEvent.pointerUp(slider);
    fireEvent.click(slider);
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith(90);
    expect(onNodeEvent).not.toHaveBeenCalled();
  });

  it('desaparece con varios nodos seleccionados', () => {
    setup();
    act(() => useUI.setState({ selectedIds: ['t1', 't2'] }));
    expect(screen.queryByRole('toolbar')).toBeNull();
  });
});
