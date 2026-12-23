import type { VisualPkmDocument } from '../types/store';
import { normalizeDocument } from './documentMigration';

const RECOVERY_KEY = 'visual-pkm:recovery:v1';
const MAX_RECOVERY_CHARS = 3_500_000;

export interface RecoveryRecord {
  savedAt: string;
  doc: VisualPkmDocument;
}

export function saveRecoverySnapshot(doc: VisualPkmDocument): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    const payload: RecoveryRecord = { savedAt: new Date().toISOString(), doc };
    const serialized = JSON.stringify(payload);
    if (serialized.length > MAX_RECOVERY_CHARS) {
      return false;
    }
    localStorage.setItem(RECOVERY_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

export function loadRecoverySnapshot(): RecoveryRecord | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(RECOVERY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.doc) return null;
    return {
      savedAt: String(parsed.savedAt || ''),
      doc: normalizeDocument(parsed.doc),
    };
  } catch {
    return null;
  }
}

export function discardRecoverySnapshot(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(RECOVERY_KEY);
  } catch {
    // ignore storage errors
  }
}
