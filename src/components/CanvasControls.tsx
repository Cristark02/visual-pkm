import { Keyboard, Lock, Maximize, Minus, Plus, Unlock } from 'lucide-react';
import { ControlButton, Controls, useReactFlow, useStore, useStoreApi } from 'reactflow';
import { useUI } from '../store/useUI';

/** Controles de zoom del lienzo. Los de React Flow traen los nombres en inglés y no admiten cambiarlos. */
export default function CanvasControls({ className }: { className?: string }) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const store = useStoreApi();
  const setShortcutsOpen = useUI(s => s.setShortcutsOpen);
  const interactive = useStore(s => s.nodesDraggable || s.nodesConnectable || s.elementsSelectable);
  const atMin = useStore(s => s.transform[2] <= s.minZoom);
  const atMax = useStore(s => s.transform[2] >= s.maxZoom);

  const toggleInteractive = () =>
    store.setState({ nodesDraggable: !interactive, nodesConnectable: !interactive, elementsSelectable: !interactive });
  const lockLabel = interactive ? 'Bloquear el lienzo' : 'Desbloquear el lienzo';

  return (
    <Controls className={className} showZoom={false} showFitView={false} showInteractive={false}>
      <ControlButton onClick={() => zoomIn()} disabled={atMax} title="Acercar" aria-label="Acercar">
        <Plus strokeWidth={3} />
      </ControlButton>
      <ControlButton onClick={() => zoomOut()} disabled={atMin} title="Alejar" aria-label="Alejar">
        <Minus strokeWidth={3} />
      </ControlButton>
      <ControlButton onClick={() => fitView()} title="Ajustar a la vista" aria-label="Ajustar a la vista">
        <Maximize strokeWidth={3} />
      </ControlButton>
      <ControlButton onClick={toggleInteractive} title={lockLabel} aria-label={lockLabel}>
        {interactive ? <Unlock strokeWidth={3} /> : <Lock strokeWidth={3} />}
      </ControlButton>
      {/* En táctil index.css oculta estos controles, así que la pista solo sale con ratón */}
      <ControlButton onClick={() => setShortcutsOpen(true)} title="Atajos (?)" aria-label="Atajos (?)" aria-haspopup="dialog">
        <Keyboard strokeWidth={2.5} />
      </ControlButton>
    </Controls>
  );
}
