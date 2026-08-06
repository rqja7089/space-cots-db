import { mkdir, unlink, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { del, head, put } from "@vercel/blob";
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

/** Durable object storage for Vercel (requires BLOB_READ_WRITE_TOKEN). */
export class VercelBlobStorageDriver implements StorageDriver {
  private access: "public" | "private";

  constructor(access: "public" | "private" = "public") {
    this.access = access;
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      throw new Error(
        "BLOB_READ_WRITE_TOKEN is required when STORAGE_DRIVER=blob",
      );
    }
  }

  async upload(
    key: string,
    data: Buffer | Uint8Array,
    contentType: string,
  ): Promise<StoredObject> {
    const pathname = key.split(path.sep).join("/");
    const body = Buffer.isBuffer(data) ? data : Buffer.from(data);
    const blob = await put(pathname, body, {
      access: this.access,
      contentType,
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return {
      key: blob.pathname,
      url: blob.url,
      contentType,
      size: body.byteLength,
    };
  }

  async getSignedUrl(key: string): Promise<string> {
    const pathname = key.split(path.sep).join("/");
    const meta = await head(pathname);
    return meta.url;
  }

  async delete(key: string): Promise<void> {
    const pathname = key.split(path.sep).join("/");
    try {
      await del(pathname);
    } catch {
      // ignore missing
    }
  }

  async exists(key: string): Promise<boolean> {
    const pathname = key.split(path.sep).join("/");
    try {
      await head(pathname);
      return true;
    } catch {
      return false;
    }
  }
}

export function createStorageDriver(): StorageDriver {
  const driver = (process.env.STORAGE_DRIVER ?? "local").toLowerCase();
  if (driver === "blob" || driver === "vercel-blob") {
    const access =
      process.env.BLOB_ACCESS === "private" ? "private" : "public";
    return new VercelBlobStorageDriver(access);
  }
  if (driver === "s3") {
    throw new Error("S3 storage driver not implemented yet — use STORAGE_DRIVER=blob on Vercel");
  }
  return new LocalStorageDriver();
}
