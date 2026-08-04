import { mkdir, unlink, writeFile, access } from "node:fs/promises";
import path from "node:path";
import type { StorageDriver, StoredObject } from "./types";

export class LocalStorageDriver implements StorageDriver {
  private root: string;

  constructor(root = process.env.STORAGE_LOCAL_PATH ?? "./uploads") {
    this.root = path.resolve(root);
  }

  private resolve(key: string) {
    const full = path.resolve(this.root, key);
    if (!full.startsWith(this.root)) {
      throw new Error("Invalid storage key");
    }
    return full;
  }

  async upload(
    key: string,
    data: Buffer | Uint8Array,
    contentType: string,
  ): Promise<StoredObject> {
    const full = this.resolve(key);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, data);
    return {
      key,
      url: `/api/files/${key.split(path.sep).join("/")}`,
      contentType,
      size: data.byteLength,
    };
  }

  async getSignedUrl(key: string): Promise<string> {
    return `/api/files/${key.split(path.sep).join("/")}`;
  }

  async delete(key: string): Promise<void> {
    try {
      await unlink(this.resolve(key));
    } catch {
      // ignore missing
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      await access(this.resolve(key));
      return true;
    } catch {
      return false;
    }
  }
}

export function createStorageDriver(): StorageDriver {
  const driver = process.env.STORAGE_DRIVER ?? "local";
  if (driver === "s3") {
    throw new Error("S3 storage driver not implemented yet");
  }
  return new LocalStorageDriver();
}
