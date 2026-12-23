export type CloudProviderId = 'local' | 'google-drive' | 'dropbox' | 'one-drive';

export interface CloudFile {
  id: string;
  name: string;
  mimeType?: string;
  size?: number;
  modifiedTime?: string;
  provider: CloudProviderId;
}

export interface CloudSyncState {
  connected: boolean;
  dirty: boolean;
  saving: boolean;
  lastSavedAt: string | null;
  error: string | null;
  file: CloudFile | null;
}

export interface StorageProvider {
  readonly id: CloudProviderId;
  pickArchive(): Promise<CloudFile | null>;
  download(file: CloudFile): Promise<Blob>;
  save(
    file: CloudFile | null,
    blob: Blob,
    options?: { createCopy?: boolean; filename?: string }
  ): Promise<CloudFile>;
  disconnect(): Promise<void>;
}
