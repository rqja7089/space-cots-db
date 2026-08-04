/**
 * Storage abstraction for datasheets / test report PDFs.
 * Drivers: local filesystem (default) or S3-compatible object storage.
 * Implementations wired in a later step — interface fixed here for review.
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

export function createStorageDriver(): StorageDriver {
  const driver = process.env.STORAGE_DRIVER ?? "local";

  if (driver === "s3") {
    // Implemented in a later step (AWS SDK / S3-compatible client)
    throw new Error("S3 storage driver not implemented yet");
  }

  // Local driver implemented when file upload APIs are added
  throw new Error("Local storage driver not implemented yet");
}
