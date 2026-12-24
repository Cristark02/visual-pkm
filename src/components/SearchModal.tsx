import { useEffect, useMemo, useRef, useState } from 'react';
import { useReactFlow } from 'reactflow';
import { Search, X, User, Folder, Type, Link2, ArrowUpRight } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import { searchEntities, type SearchResult } from '../lib/search';
import { entityRect } from '../lib/viewport';
import { cameraDuration } from '../lib/motion';
import Modal from './Modal';

export default function SearchModal() {
  const searchOpen = useUI(s => s.searchOpen);
  const setSearchOpen = useUI(s => s.setSearchOpen);
  const nodes = useStore(s => s.nodes);
  const edges = useStore(s => s.edges);
  const setSelectedEntity = useStore(s => s.setSelectedEntity);
  const flow = useReactFlow();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) setQuery('');
  }, [searchOpen]);

  const results = useMemo<SearchResult[]>(() => {
    if (!query.trim()) {
      return nodes.slice(0, 12).map(n => ({
        id: n.id,
        kind: 'node' as const,
        title:
          n.data.identity?.alias ||
          [n.data.identity?.givenName, n.data.identity?.familyName].filter(Boolean).join(' ') ||
          n.data.semanticLabel ||
          (n.data.description ? n.data.description.split('\n')[0] : 'Elemento'),
        subtitle: n.type === 'individual' ? 'Persona' : n.type === 'cluster' ? 'Grupo' : 'Anotación',
      }));
    }
    return searchEntities(query, nodes, edges);
  }, [query, nodes, edges]);

  if (!searchOpen) return null;

  const focusEntity = (id: string, kind: 'node' | 'edge') => {
    setSelectedEntity(id, kind);
    useUI.getState().setSelectedIds(kind === 'node' ? [id] : []);
    const rect = entityRect(id, kind, nodes, edges);
    if (rect) {
      flow.setCenter(rect.x + rect.w / 2, rect.y + rect.h / 2, {
        zoom: Math.max(flow.getZoom(), 0.9),
        duration: cameraDuration(450),
      });
    }
    setSearchOpen(false);
  };

  return (
    <Modal onClose={() => setSearchOpen(false)} label="Buscar en el mapa" initialFocus={inputRef} align="top" className="max-w-lg">
      <div className="modal-header flex items-center gap-2 px-3 py-2.5">
        <Search size={18} className="shrink-0" aria-hidden />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && results.length > 0) {
              focusEntity(results[0].id, results[0].kind);
            }
          }}
          aria-label="Buscar personas, grupos, notas, contexto o vínculos"
          placeholder="Buscar personas, grupos, notas..."
          className="flex-1 min-w-0 min-h-11 px-4 rounded-(--radius-pill) bg-(--panel) text-sm font-medium text-ink placeholder:text-(--muted-ink)"
        />
        <button
          type="button"
          onClick={() => setSearchOpen(false)}
          aria-label="Cerrar búsqueda"
          className="w-11 h-11 shrink-0 flex items-center justify-center hover:bg-(--header-hover) active:translate-y-px rounded-(--radius-pill) cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      <p role="status" className="sr-only">
        {query.trim() ? `${results.length} ${results.length === 1 ? 'resultado' : 'resultados'}` : ''}
      </p>
      <div className="max-h-80 overflow-y-auto mb-3 p-2 space-y-1">
        {results.length === 0 ? (
          <p className="text-sm text-muted text-center py-6">
            {query.trim() ? `No se encontraron coincidencias para "${query}".` : 'El mapa está vacío.'}
          </p>
        ) : (
          results.map(r => (
            <button
              key={`${r.kind}:${r.id}`}
              type="button"
              onClick={() => focusEntity(r.id, r.kind)}
              className="list-row w-full min-h-11 flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-(--hover-strong) text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-(--panel-strong) text-accent-ink flex items-center justify-center shrink-0">
                  {r.kind === 'edge' ? <Link2 size={14} /> : r.subtitle === 'Grupo' ? <Folder size={14} /> : r.subtitle === 'Persona' ? <User size={14} /> : <Type size={14} />}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-ink truncate">{r.title}</div>
                  <div className="text-xs text-muted truncate">
                    {r.subtitle}
                    {r.matchSnippet ? ` · ${r.matchSnippet}` : ''}
                  </div>
                </div>
              </div>
              <ArrowUpRight size={14} className="text-accent-ink shrink-0" />
            </button>
          ))
        )}
      </div>
    </Modal>
  );
}
