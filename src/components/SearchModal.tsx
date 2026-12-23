import { useEffect, useMemo, useRef, useState } from 'react';
import { useReactFlow } from 'reactflow';
import { Search, X, User, Folder, Type, Link2, ArrowUpRight } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import { searchEntities, type SearchResult } from '../lib/search';
import { entityRect } from '../lib/viewport';
import { cameraDuration } from '../lib/motion';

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
    if (searchOpen) {
      setQuery('');
      const t = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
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
    <div
      className="fixed inset-0 z-[80] flex items-start justify-center pt-16 sm:pt-24 px-4 bg-[#2b180e]/35 backdrop-blur-xs"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-lg bg-surface rounded-2xl border border-soft shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[rgba(133,88,47,0.14)]">
          <Search size={18} className="text-orange-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Escape') setSearchOpen(false);
              if (e.key === 'Enter' && results.length > 0) {
                focusEntity(results[0].id, results[0].kind);
              }
            }}
            placeholder="Buscar personas, grupos, notas, contexto o vínculos..."
            className="flex-1 bg-transparent text-sm font-medium text-[#3b2418] placeholder-[#8b6f5c] outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Cerrar búsqueda"
            className="p-1.5 text-[#8b6f5c] hover:text-orange-600 rounded-lg cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <p className="text-xs text-[#8b6f5c] text-center py-6">
              No se encontraron coincidencias para "{query}".
            </p>
          ) : (
            results.map(r => (
              <button
                key={`${r.kind}:${r.id}`}
                type="button"
                onClick={() => focusEntity(r.id, r.kind)}
                className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-orange-100/60 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                    {r.kind === 'edge' ? <Link2 size={14} /> : r.subtitle === 'Grupo' ? <Folder size={14} /> : r.subtitle === 'Persona' ? <User size={14} /> : <Type size={14} />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#3b2418] truncate">{r.title}</div>
                    <div className="text-[11px] text-[#8b6f5c] truncate">
                      {r.subtitle}
                      {r.matchSnippet ? ` · ${r.matchSnippet}` : ''}
                    </div>
                  </div>
                </div>
                <ArrowUpRight size={14} className="text-orange-500 shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
