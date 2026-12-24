import { useState, useEffect, useRef, type ChangeEvent } from 'react';
import { useUI } from './store/useUI';
import { useUIMode } from './lib/useMedia';
import Dock from './components/touch/Dock';
import PropertiesSheet from './components/touch/PropertiesSheet';
import Studio from './components/touch/Studio';
import { useStore } from './store/useStore';
import { openDocument, currentFileHandle, lastSelfSaveAt, parseDocument, resetFileHandles } from './lib/fsManager';
import { buildZipBlob, markBackedUp, readZipBlob } from './lib/zipArchive';
import { getFriendlyErrorMessage } from './lib/errors';
import { loadRecoverySnapshot, discardRecoverySnapshot } from './lib/recovery';
import { useAutosaveDocument } from './hooks/useAutosave';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { FileJson, AlertCircle, Download, FileText, Plus, Info, ExternalLink, UploadCloud, Cloud, Undo2, Redo2, MoreVertical, LogOut, History, Palette, X } from 'lucide-react';
import type { VisualPkmDocument } from './types/store';
import { ReactFlowProvider } from 'reactflow';

import GraphCanvas from './components/GraphCanvas';
import Sidebar from './components/Sidebar';
import Toolbar from './components/Toolbar';
import FilterPanel from './components/FilterPanel';
import SaveStatusBadge from './components/SaveStatusBadge';
import Modal from './components/Modal';
import GoogleDriveModal from './components/GoogleDriveModal';
import AppearanceModal from './components/AppearanceModal';
import ShortcutsModal from './components/ShortcutsModal';
import SearchModal from './components/SearchModal';
import SelectionToolbar from './components/SelectionToolbar';
import { exportToVectorPDF } from './lib/pdfExporter';

const HEADER_BUTTON = 'console-tile tile-pill min-h-10 px-3.5 flex items-center gap-1.5 text-xs font-bold cursor-pointer';
const HEADER_ICON_BUTTON = 'header-key w-11 h-11 rounded-xl flex items-center justify-center active:not-disabled:translate-y-px disabled:opacity-35';
const MENU_ITEM = 'menu-item w-full min-h-12 px-3 rounded-xl flex items-center gap-3 text-sm font-bold active:bg-(--hover-strong)';

/** Al cambiar de mapa se sueltan el archivo local y el de Drive: guardar no debe caer en los del anterior. */
const unlinkFiles = () => {
  resetFileHandles();
  useUI.getState().setCloudSync({ file: null, lastSavedAt: null });
};

function App() {
  const { metadata, nodes, loadDocument, clearDocument, selectedEntityId } = useStore();
  const [error, setError] = useState<string | null>(null);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [recovery, setRecovery] = useState(loadRecoverySnapshot);

  useAutosaveDocument();

  const handleRestoreRecovery = () => {
    if (!recovery) return;
    setError(null);
    unlinkFiles();
    loadDocument(recovery.doc);
    // La copia no está en ningún archivo todavía: sigue pendiente de guardar
    useStore.setState({ hasUnsavedChanges: true });
  };

  const handleDiscardRecovery = () => {
    discardRecoverySnapshot();
    setRecovery(null);
  };

  const handleOpenFile = async () => {
    try {
      setError(null);
      const { doc } = await openDocument();
      loadDocument(doc);
    } catch (err: any) {
      if (err.message !== 'Cancelado') {
        setError(err.message);
      }
    }
  };

  const [showCloseModal, setShowCloseModal] = useState(false);
  const mode = useUIMode();
  const touchUI = mode !== 'desktop';
  const setSheet = useUI(st => st.setSheet);
  const menuOpen = useUI(st => st.menuOpen);
  const connectFrom = useUI(st => st.connectFrom);
  const setMenuOpen = useUI(st => st.setMenuOpen);
  const setCloudModalOpen = useUI(st => st.setCloudModalOpen);
  const setAppearanceOpen = useUI(st => st.setAppearanceOpen);
  const { past, future } = useStore();
  const zipInputRef = useRef<HTMLInputElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const cancelCloseRef = useRef<HTMLButtonElement>(null);

  // El foco vuelve al botón antes de que desaparezca la opción pulsada
  const closeMenu = () => {
    menuButtonRef.current?.focus();
    setMenuOpen(false);
  };

  useKeyboardShortcuts(!!metadata && !showCloseModal);

  // Tamaños de objetivo táctil y ajustes de interfaz para móvil/tablet (ver index.css)
  useEffect(() => {
    document.documentElement.classList.toggle('touch-ui', touchUI);
  }, [touchUI]);

  // Sin selección no hay hoja de propiedades
  useEffect(() => {
    if (!selectedEntityId) setSheet('closed');
  }, [selectedEntityId, setSheet]);

  const hasUnsavedChanges = useStore(s => s.hasUnsavedChanges);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = ''; 
      }
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const loadZipBlob = async (blob: Blob) => {
    const doc = await readZipBlob(blob);
    unlinkFiles();
    loadDocument(doc);
  };

  // Se abren tanto desde la pantalla de inicio como desde el mapa
  const sharedModals = (
    <>
      <GoogleDriveModal onBuildZipBlob={buildZipBlob} onLoadZipBlob={loadZipBlob} />
      <AppearanceModal />
    </>
  );

  const handleImportZip = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setError(null);
    try {
      await loadZipBlob(file);
    } catch (err) {
      console.error(err);
      setError(getFriendlyErrorMessage(err));
    } finally {
      // Permite volver a elegir el mismo archivo después de un error
      input.value = '';
    }
  };

  const handleCreateNew = () => {
    setError(null);
    unlinkFiles();
    const newDoc: VisualPkmDocument = {
      documentVersion: "1.0.0",
      metadata: {
        creationTimestamp: new Date().toISOString(),
        lastModifiedTimestamp: new Date().toISOString(),
        vaultOwner: "Usuario",
        encryptionStatus: "unencrypted"
      },
      nodes: [],
      edges: []
    };
    loadDocument(newDoc);
  };

  const handleCloseRequest = () => {
    setShowCloseModal(true);
  };

  const forceClose = () => {
    setShowCloseModal(false);
    handleDiscardRecovery();
    clearDocument();
    unlinkFiles();
  };

  // Hot Reloading Logic seguro (sin solapamiento de polling ni pérdida de cambios locales)
  useEffect(() => {
    const fileHandle = currentFileHandle;
    if (!metadata || !fileHandle) return;

    let lastModified = 0;
    let disposed = false;
    let timeoutId: any = null;
    
    const checkFile = async () => {
      if (disposed) return;
      try {
        const file = await fileHandle.getFile();
        const isOwnSave = file.lastModified <= lastSelfSaveAt;
        if (lastModified !== 0 && file.lastModified > lastModified && !isOwnSave) {
          const text = await file.text();
          if (disposed) return;
          // Se comprueba después de leer: pudo haber ediciones durante la lectura
          if (useStore.getState().hasUnsavedChanges) {
            console.warn('Detectado cambio externo en state.json pero hay cambios locales sin guardar. Conservando versión local.');
          } else {
            console.log('Detectado cambio externo, recargando en caliente...');
            const doc = parseDocument(text);
            loadDocument(doc);
          }
        }
        lastModified = file.lastModified;
      } catch (err) {
        console.error('Error durante polling de hot reload:', err);
      }
      if (!disposed) {
        timeoutId = setTimeout(checkFile, 3000);
      }
    };

    checkFile();
    return () => {
      disposed = true;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [metadata, loadDocument]);

  if (!metadata) {
    return (
      <main className="h-dvh overflow-y-auto graph-canvas">
        <div className="min-h-full flex flex-col items-center justify-center p-4">
          <div className="start-card bg-surface p-6 sm:p-8 rounded-3xl max-w-lg w-full text-center">
            <div className="w-16 h-16 bg-accent rounded-2xl flex items-center justify-center mx-auto mb-4">
              <ExternalLink size={32} aria-hidden />
            </div>
            <h1 className="text-3xl font-extrabold text-ink tracking-tight">Social-Link</h1>
            <p className="text-muted mt-2 mb-8 text-sm">Cartografía Relacional & Gestión de Memoria (Offline PWA)</p>

            {recovery && (
              <section aria-label="Copia de recuperación" className="mb-6 bg-(--panel-tint) border-2 border-(--accent-ink) rounded-2xl p-4 text-left">
                <p className="text-sm font-bold text-ink flex items-center gap-2">
                  <History size={18} className="shrink-0" aria-hidden /> Hay cambios sin guardar de una sesión anterior
                </p>
                <p className="text-xs text-muted mt-1">
                  {recovery.doc.nodes.length} nodos{Number.isNaN(Date.parse(recovery.savedAt)) ? '' : ` · ${new Date(recovery.savedAt).toLocaleString('es-ES')}`}
                </p>
                <div className="flex gap-2 mt-3">
                  <button type="button" onClick={handleRestoreRecovery} className="console-tile-accent tile-pill flex-1 min-h-11 font-bold text-sm cursor-pointer">
                    Restaurar
                  </button>
                  <button type="button" onClick={handleDiscardRecovery} className="console-tile tile-pill min-h-11 px-4 text-ink font-bold text-sm cursor-pointer">
                    Descartar
                  </button>
                </div>
              </section>
            )}

            <div className="space-y-5">
              {/* Opción 1: Subir ZIP */}
              <div>
                <input ref={zipInputRef} type="file" accept=".zip" hidden onChange={handleImportZip} />
                <button
                  type="button"
                  onClick={() => zipInputRef.current?.click()}
                  aria-describedby="ayuda-zip"
                  className="console-tile-accent tile-pill w-full min-h-12 flex items-center justify-center gap-3 px-4 font-bold cursor-pointer"
                >
                  <UploadCloud size={20} aria-hidden />
                  Subir Social-Link (.zip)
                </button>
                <p id="ayuda-zip" className="text-xs text-muted mt-2 px-1">
                  Carga tu copia de seguridad generada previamente para continuar editando.
                </p>
              </div>

              {/* Opción 2: Nuevo Proyecto */}
              <div>
                <button
                  type="button"
                  onClick={handleCreateNew}
                  aria-describedby="ayuda-nuevo"
                  className="console-tile tile-pill w-full min-h-12 flex items-center justify-center gap-3 px-4 text-ink font-bold cursor-pointer"
                >
                  <Plus size={20} className="text-accent-ink" aria-hidden />
                  Crear Nuevo Mapa
                </button>
                <p id="ayuda-nuevo" className="text-xs text-muted mt-2 px-1">
                  Inicia un lienzo en blanco desde cero. Tendrás que exportar tu progreso descargando el ZIP al finalizar.
                </p>
              </div>

              <div className="flex items-center">
                <div className="flex-grow border-t border-soft"></div>
                <span className="shrink-0 mx-4 text-muted text-xs font-bold">o alternativamente</span>
                <div className="flex-grow border-t border-soft"></div>
              </div>

              {/* Opción 3: Importar JSON (Fallback) */}
              <button
                type="button"
                onClick={handleOpenFile}
                className="console-tile tile-pill w-full min-h-12 flex items-center justify-center gap-3 px-4 py-2 text-ink font-bold cursor-pointer"
              >
                <FileJson size={20} className="text-accent-ink shrink-0" aria-hidden />
                Solo Importar JSON (Móvil/Legado)
              </button>

              {/* Opción 4: Google Drive */}
              <button
                type="button"
                onClick={() => setCloudModalOpen(true)}
                aria-haspopup="dialog"
                className="flat-key mx-auto min-h-11 px-4 rounded-xl flex items-center justify-center gap-2 text-sm text-ink font-bold hover:bg-(--hover-strong) active:translate-y-px cursor-pointer"
              >
                <Cloud size={18} className="text-accent-ink shrink-0" aria-hidden />
                Abrir desde Google Drive
              </button>

              <button
                type="button"
                onClick={() => setAppearanceOpen(true)}
                aria-haspopup="dialog"
                className="flat-key -mt-3 mx-auto min-h-11 px-4 rounded-xl flex items-center justify-center gap-2 text-sm text-ink font-bold hover:bg-(--hover-strong) active:translate-y-px cursor-pointer"
              >
                <Palette size={18} className="text-accent-ink shrink-0" aria-hidden />
                Cambiar estética
              </button>
            </div>

            {error && (
              <div role="alert" className="mt-6 p-4 bg-(--panel) border border-(--danger-ink) text-danger rounded-2xl flex items-start gap-3 text-left">
                <AlertCircle size={20} className="shrink-0 mt-0.5" aria-hidden />
                <p className="text-sm font-medium">{error}</p>
              </div>
            )}
          </div>

          {/* Disclaimer Plegable */}
          <div className="mt-6 max-w-2xl w-full">
            <button
              type="button"
              onClick={() => setShowDisclaimer(!showDisclaimer)}
              aria-expanded={showDisclaimer}
              className="flat-key flex items-center justify-center gap-2 mx-auto min-h-11 px-3 rounded-xl text-xs text-muted hover:underline cursor-pointer"
            >
              <Info size={14} aria-hidden /> {showDisclaimer ? 'Ocultar Información del Proyecto' : 'Información y Autoría (Click para expandir)'}
            </button>

            {showDisclaimer && (
              <div className="mt-4 p-5 bg-surface rounded-2xl text-xs text-muted leading-relaxed">
                <p className="font-bold text-ink mb-2">Aviso de No-Autoría y Responsabilidad</p>
                <p className="mb-2">
                  Yo soy un <strong>no-autor</strong> de esta aplicación. No reclamo crédito alguno por la arquitectura, código o diseño visual de Social-Link. Este software ha sido generado de forma puramente experimental haciendo uso de herramientas de Inteligencia Artificial super automatizadas (agentes autónomos).
                </p>
                <p className="mb-2">
                  El desarrollo web no es mi campo de especialización ni forma parte de mis intereses profesionales. Por tanto, el código fuente o las decisiones técnicas aquí presentes <strong>no reflejan en absoluto mi experiencia, mi nivel técnico ni ninguna hipotética falta de profesionalidad</strong>. Ha sido un mero experimento de interacción máquina-usuario.
                </p>
                <p>
                  <strong>Licencia y Uso:</strong> Este proyecto se proporciona tal cual ("as is"), sin ningún tipo de licencia formal, derecho de uso comercial, soporte o garantía. No está destinado a producción, y declino toda responsabilidad sobre la pérdida de datos o fallos operativos que deriven de su utilización.
                </p>
              </div>
            )}
          </div>
        </div>
        {sharedModals}
      </main>
    );
  }

  const handleExportZIP = async () => {
    const { saveAs } = await import('file-saver');
    const state = useStore.getState();
    const content = await buildZipBlob();
    
    const firstInd = state.nodes.find(n => n.type === 'individual');
    const fallbackName = state.nodes.length > 0 ? (state.nodes[0].data.semanticLabel || 'Proyecto') : 'Vacio';
    const principalName = firstInd 
      ? (firstInd.data.identity?.alias || [firstInd.data.identity?.givenName, firstInd.data.identity?.familyName].filter(Boolean).join('_') || 'Persona') 
      : fallbackName;
      
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const dateStr = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
    
    saveAs(content, `Social-Link de ${principalName} ${dateStr}.zip`);
    markBackedUp(state);
  };

  return (
    <>
      <div className="h-dvh w-screen flex flex-col graph-canvas text-ink overflow-hidden">
        {touchUI ? (
          <header className="app-header rounded-3xl mx-2 mb-2 pl-3 pr-1.5 py-1 flex items-center justify-between z-50 shrink-0 gap-2 relative" style={{ marginTop: 'max(8px, env(safe-area-inset-top))' }}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 bg-accent rounded-xl flex items-center justify-center shrink-0">
                <ExternalLink size={16} aria-hidden />
              </div>
              <div className="app-title min-w-0">
                <h1 className="font-bold text-base leading-tight truncate">Social-Link</h1>
                <p className="text-xs text-muted font-semibold truncate">{nodes.length} nodos</p>
              </div>
            </div>
            <div className="flex items-center shrink-0">
              <SaveStatusBadge compact />
              <button type="button" onClick={() => useStore.getState().undo()} disabled={past.length === 0} aria-label="Deshacer" className={HEADER_ICON_BUTTON}>
                <Undo2 size={22} />
              </button>
              <button type="button" onClick={() => useStore.getState().redo()} disabled={future.length === 0} aria-label="Rehacer" className={HEADER_ICON_BUTTON}>
                <Redo2 size={22} />
              </button>
              <button ref={menuButtonRef} type="button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Más opciones" aria-expanded={menuOpen} className={HEADER_ICON_BUTTON}>
                <MoreVertical size={22} />
              </button>
            </div>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div
                  onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); } }}
                  className="pop-in absolute right-3 top-full mt-1 z-50 w-56 bg-surface rounded-2xl p-1.5"
                >
                  <button type="button" onClick={() => { closeMenu(); handleExportZIP(); }} className={MENU_ITEM}>
                    <Download size={18} className="text-accent-ink" aria-hidden /> Respaldar ZIP
                  </button>
                  <button type="button" onClick={() => { closeMenu(); exportToVectorPDF(); }} className={MENU_ITEM}>
                    <FileText size={18} className="text-accent-ink" aria-hidden /> Exportar PDF
                  </button>
                  <button type="button" onClick={() => { closeMenu(); setCloudModalOpen(true); }} aria-haspopup="dialog" className={MENU_ITEM}>
                    <Cloud size={18} className="text-accent-ink" aria-hidden /> Google Drive
                  </button>
                  <button type="button" onClick={() => { closeMenu(); setAppearanceOpen(true); }} aria-haspopup="dialog" className={MENU_ITEM}>
                    <Palette size={18} className="text-accent-ink" aria-hidden /> Estética
                  </button>
                  <button type="button" onClick={() => { closeMenu(); handleCloseRequest(); }} className={`${MENU_ITEM} text-danger`}>
                    <LogOut size={18} aria-hidden /> Salir
                  </button>
                </div>
              </>
            )}
          </header>
        ) : (
          <header className="app-header rounded-(--radius-bar) mx-3 mt-3 mb-2 pl-4 pr-3 py-2 flex items-center justify-between z-20 shrink-0 gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 bg-accent rounded-xl flex items-center justify-center shrink-0">
                <ExternalLink size={16} aria-hidden />
              </div>
              <div className="app-title min-w-0">
                <h1 className="font-bold text-base leading-tight">Social-Link</h1>
                <p className="text-xs text-muted font-semibold truncate">Vault: {metadata.vaultOwner} • {nodes.length} nodos</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <SaveStatusBadge />
              <button type="button" onClick={handleExportZIP} title="Respaldar ZIP" className={HEADER_BUTTON}>
                <Download size={16} className="text-accent-ink" aria-hidden /> Respaldar
              </button>
              <button type="button" onClick={exportToVectorPDF} title="Exportar PDF" aria-label="Exportar PDF" className={HEADER_BUTTON}>
                <FileText size={16} className="text-accent-ink" aria-hidden /> PDF
              </button>
              <button type="button" onClick={() => setCloudModalOpen(true)} title="Google Drive" aria-label="Google Drive" aria-haspopup="dialog" className={HEADER_BUTTON}>
                <Cloud size={16} className="text-accent-ink" aria-hidden /> Drive
              </button>
              <button type="button" onClick={() => setAppearanceOpen(true)} title="Cambiar estética" aria-haspopup="dialog" className={HEADER_BUTTON}>
                <Palette size={16} className="text-accent-ink" aria-hidden /> Estética
              </button>
              <button type="button" onClick={handleCloseRequest} className={`${HEADER_BUTTON} text-danger`}>
                <LogOut size={16} aria-hidden /> Salir
              </button>
            </div>
          </header>
        )}

        <main className="flex-1 min-h-0 relative flex">
          <ReactFlowProvider>
            <div className="flex-1 relative">
              <GraphCanvas />
              <SelectionToolbar />
              {touchUI && <Studio />}
              {touchUI ? (
                <Dock mode={mode as 'phone' | 'tablet'} />
              ) : (
                <Toolbar />
              )}
              <FilterPanel touch={touchUI} />
              <SearchModal />
            </div>
          </ReactFlowProvider>
          
          {selectedEntityId && mode !== 'phone' && !connectFrom && !(touchUI && ['textAnnotation', 'imageAnnotation', 'arrowAnnotation'].includes(nodes.find(n => n.id === selectedEntityId)?.type ?? '')) && (
            <div className="relative h-full min-h-0 w-80 shrink-0 bg-surface z-40">
              <Sidebar />
            </div>
          )}
          {mode === 'phone' && (
            <PropertiesSheet>
              <Sidebar />
            </PropertiesSheet>
          )}
        </main>
      </div>

      {sharedModals}
      <ShortcutsModal />

      {/* Modal de Cierre de Sesión */}
      {showCloseModal && (
        <Modal onClose={() => setShowCloseModal(false)} labelledBy="titulo-cierre" initialFocus={cancelCloseRef} className="p-6 max-w-md">
          <h2 id="titulo-cierre" className="modal-header -mx-6 -mt-6 mb-4 px-6 py-4 text-xl font-extrabold">{hasUnsavedChanges ? '¿Cerrar sin guardar?' : '¿Cerrar el mapa?'}</h2>
          <button type="button" onClick={() => setShowCloseModal(false)} aria-label="Cerrar" className="title-close">
            <X size={16} aria-hidden />
          </button>
          <p className="text-muted text-sm mb-6 leading-relaxed">
            {hasUnsavedChanges
              ? 'Si cierras el espacio de trabajo ahora, se perderán los cambios que aún no se han guardado.'
              : 'No hay cambios pendientes de guardar.'}
            <br /><br />
            ¿Qué deseas hacer antes de salir?
          </p>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={async () => {
                await handleExportZIP();
                forceClose();
              }}
              className="console-tile-accent tile-pill w-full min-h-12 flex items-center justify-center gap-2 font-bold cursor-pointer"
            >
              <Download size={18} aria-hidden /> Guardar ZIP y Cerrar
            </button>
            <button type="button" onClick={forceClose} className="console-tile tile-pill w-full min-h-12 flex items-center justify-center gap-2 text-danger font-bold cursor-pointer">
              <LogOut size={18} aria-hidden /> {hasUnsavedChanges ? 'Cerrar y descartar cambios' : 'Cerrar'}
            </button>
            <button ref={cancelCloseRef} type="button" onClick={() => setShowCloseModal(false)} className="flat-key w-full min-h-12 font-bold rounded-(--radius-pill) hover:bg-(--hover-strong) cursor-pointer">
              Cancelar
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

export default App;
