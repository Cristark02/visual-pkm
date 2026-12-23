import { useId, useState } from 'react';
import { Cloud, UploadCloud, Save, CopyPlus, LogOut, X, Settings2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useUI } from '../store/useUI';
import { useStore } from '../store/useStore';
import { markBackedUp } from '../lib/zipArchive';
import Modal from './Modal';
import { googleDriveProvider, getGoogleDriveConfig, saveGoogleDriveConfig } from '../lib/storage/googleDriveProvider';

interface GoogleDriveModalProps {
  onBuildZipBlob: () => Promise<Blob>;
  onLoadZipBlob: (blob: Blob) => Promise<void>;
}

export default function GoogleDriveModal({ onBuildZipBlob, onLoadZipBlob }: GoogleDriveModalProps) {
  const open = useUI(s => s.cloudModalOpen);
  const setOpen = useUI(s => s.setCloudModalOpen);
  const cloudSync = useUI(s => s.cloudSync);
  const setCloudSync = useUI(s => s.setCloudSync);
  const hasUnsavedChanges = useStore(s => s.hasUnsavedChanges);
  const hasDocument = useStore(s => !!s.metadata);

  const titleId = useId();
  const cfg = getGoogleDriveConfig();
  const [clientId, setClientId] = useState(cfg.clientId);
  const [apiKey, setApiKey] = useState(cfg.apiKey);
  const [showSetup, setShowSetup] = useState(!cfg.clientId || !cfg.apiKey);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const [confirmImport, setConfirmImport] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  // El selector de Google se dibuja en la página, que queda inerte bajo un <dialog>: se retira
  // mientras se elige. `cloudModalOpen` sigue activo, así que los atajos del mapa no responden.
  if (!open || picking) return null;

  const close = () => {
    setConfirmImport(false);
    setErrMsg(null);
    setStatusMsg(null);
    setOpen(false);
  };

  const saveConfig = () => {
    saveGoogleDriveConfig({ clientId: clientId.trim(), apiKey: apiKey.trim() });
    // Un campo vaciado vuelve al valor por defecto
    const effective = getGoogleDriveConfig();
    setClientId(effective.clientId);
    setApiKey(effective.apiKey);
    setShowSetup(false);
    setErrMsg(null);
    setStatusMsg('Credenciales guardadas localmente en este navegador.');
  };

  const handleImport = async () => {
    setConfirmImport(false);
    setBusy(true);
    setErrMsg(null);
    setStatusMsg(null);
    try {
      await googleDriveProvider.connect();
      setPicking(true);
      const picked = await googleDriveProvider.pickArchive().finally(() => setPicking(false));
      if (!picked) return;
      setOpen(true);
      setCloudSync({ connected: true });
      const blob = await googleDriveProvider.download(picked);
      // Cerrar el modal durante la descarga cancela la importación
      if (!useUI.getState().cloudModalOpen) return;
      await onLoadZipBlob(blob);
      setCloudSync({
        connected: true,
        file: picked,
        dirty: false,
        lastSavedAt: new Date().toISOString(),
        error: null,
      });
      close();
    } catch (e: any) {
      setErrMsg(e?.message || 'Error al importar desde Google Drive');
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (createCopy: boolean) => {
    setBusy(true);
    setErrMsg(null);
    setStatusMsg(null);
    try {
      const saved = useStore.getState();
      const blob = await onBuildZipBlob();
      const firstInd = saved.nodes.find(n => n.type === 'individual');
      const label = firstInd?.data.identity?.alias || firstInd?.data.identity?.givenName || 'Social-Link';
      const defaultName = `Social-Link-${label}-${new Date().toISOString().slice(0, 10)}.zip`;
      const savedFile = await googleDriveProvider.save(
        cloudSync.file,
        blob,
        { createCopy, filename: createCopy ? `Copia - ${cloudSync.file?.name || defaultName}` : (cloudSync.file?.name || defaultName) }
      );
      // Se cambió de mapa durante la subida: el archivo no es del que está abierto ahora
      if (useStore.getState().metadata !== saved.metadata) return;
      markBackedUp(saved);
      setCloudSync({
        connected: true,
        file: savedFile,
        dirty: false,
        saving: false,
        lastSavedAt: new Date().toISOString(),
        error: null,
      });
      setStatusMsg(`Guardado correctamente en Drive como "${savedFile.name}".`);
    } catch (e: any) {
      setErrMsg(e?.message || 'Error al guardar en Google Drive');
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = async () => {
    await googleDriveProvider.disconnect();
    setCloudSync({ connected: false, file: null, lastSavedAt: null });
    setStatusMsg('Sesión de Google Drive desconectada.');
  };

  return (
    <Modal onClose={close} labelledBy={titleId} className="max-w-md p-5 space-y-4">
      <div className="modal-header -mx-5 -mt-5 pl-5 pr-3 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 shrink-0 rounded-xl bg-accent flex items-center justify-center">
            <Cloud size={18} />
          </span>
          <h2 id={titleId} className="font-extrabold text-xl leading-tight">Google Drive</h2>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowSetup(!showSetup)}
            title="Configurar OAuth Client ID"
            aria-label="Configurar credenciales de Google"
            aria-expanded={showSetup}
            className="w-11 h-11 flex items-center justify-center rounded-(--radius-pill) hover:bg-(--header-hover) active:translate-y-px cursor-pointer"
          >
            <Settings2 size={16} />
          </button>
          <button
            type="button"
            onClick={close}
            aria-label="Cerrar"
            className="w-11 h-11 flex items-center justify-center rounded-(--radius-pill) hover:bg-(--header-hover) active:translate-y-px cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <p className="text-xs text-muted">Solo accede a los archivos que elijas (drive.file)</p>

      {cloudSync.file && (
        <div className="bg-(--panel-tint) border border-soft rounded-xl px-3 py-2 text-xs flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="font-extrabold block truncate">{cloudSync.file.name}</span>
            <span className="text-muted">
              {cloudSync.lastSavedAt ? `Sincronizado: ${new Date(cloudSync.lastSavedAt).toLocaleTimeString()}` : 'Vinculado'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleDisconnect}
            className="min-h-11 px-2 rounded-xl font-bold text-danger hover:underline flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <LogOut size={12} /> Desconectar
          </button>
        </div>
      )}

      {showSetup && (
        <div className="bg-(--panel) border border-soft rounded-xl p-3 space-y-2.5 text-xs">
          <p className="font-bold">Credenciales de Google Cloud (sin backend):</p>
          <input
            type="text"
            value={clientId}
            onChange={e => setClientId(e.target.value)}
            aria-label="OAuth Client ID"
            placeholder="OAuth Client ID (...apps.googleusercontent.com)"
            className="w-full min-h-11 px-3 bg-(--panel-raised) border border-(--muted-ink) rounded-lg text-xs placeholder:text-(--muted-ink)"
          />
          <input
            type="text"
            value={apiKey}
            onChange={e => setApiKey(e.target.value)}
            aria-label="Google Picker API Key"
            placeholder="Google Picker API Key"
            className="w-full min-h-11 px-3 bg-(--panel-raised) border border-(--muted-ink) rounded-lg text-xs placeholder:text-(--muted-ink)"
          />
          <button
            type="button"
            onClick={saveConfig}
            className="console-tile w-full min-h-11 font-bold cursor-pointer"
          >
            Guardar configuración
          </button>
        </div>
      )}

      <div className="space-y-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => (hasUnsavedChanges ? setConfirmImport(true) : handleImport())}
          className="w-full console-tile min-h-11 py-2.5 px-4 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <UploadCloud size={17} className="text-accent-ink" />
          Importar ZIP desde Google Drive
        </button>

        {confirmImport && (
          <div role="alert" className="bg-(--panel) border border-(--danger-ink) rounded-xl p-3 text-xs space-y-2">
            <p className="font-bold flex items-center gap-2">
              <AlertCircle size={15} className="text-danger shrink-0" /> El mapa abierto tiene cambios sin guardar y se perderán al importar otro.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setConfirmImport(false)} className="console-tile min-h-11 px-3 font-bold cursor-pointer">
                Cancelar
              </button>
              <button type="button" onClick={handleImport} className="console-tile min-h-11 px-3 font-bold text-danger cursor-pointer">
                Importar igualmente
              </button>
            </div>
          </div>
        )}

        {hasDocument && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSave(false)}
              className="console-tile-accent min-h-11 py-2.5 px-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save size={15} /> {cloudSync.file ? 'Guardar en Drive' : 'Subir a Drive'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSave(true)}
              className="console-tile min-h-11 py-2.5 px-3 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <CopyPlus size={15} className="text-accent-ink" /> Guardar copia
            </button>
          </div>
        )}
      </div>

      {busy && (
        <p role="status" className="text-xs font-bold text-muted text-center">Conectando con Google Drive…</p>
      )}
      {statusMsg && (
        <div role="status" className="flex items-center gap-2 text-xs font-bold bg-(--panel) border border-soft rounded-xl p-2.5">
          <CheckCircle2 size={15} className="shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}
      {errMsg && (
        <div role="alert" className="flex items-center gap-2 text-xs font-bold text-danger bg-(--panel) border border-(--danger-ink) rounded-xl p-2.5">
          <AlertCircle size={15} className="shrink-0" />
          <span>{errMsg}</span>
        </div>
      )}
    </Modal>
  );
}
