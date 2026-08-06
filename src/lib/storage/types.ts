/**
 * Storage abstraction for datasheets / verification documents.
 * Drivers: local filesystem (default), Vercel Blob (`blob`), or S3 (stub).
 */

export type StoredObject = {
  key: string;
  url: string;
  contentType: string;
  size: number;
};

export interface StorageDriver {
  upload(
    key: string,
    data: Buffer | Uint8Array,
    contentType: string,
  ): Promise<StoredObject>;
  getSignedUrl(key: string, expiresInSeconds?: number): Promise<string>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}
