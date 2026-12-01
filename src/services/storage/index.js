import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

/**
 * Extensible Storage Service Abstraction.
 *
 * Development default: "local" (stores files outside `public/` under LOCAL_STORAGE_DIR).
 * Production-ready contract: supports plugging in Vercel Blob or AWS S3 adapters
 * via STORAGE_PROVIDER without modifying resume parsing or application logic.
 */

function getLocalStorageRoot() {
  const configured = process.env.LOCAL_STORAGE_DIR || "./storage/resumes";
  return path.resolve(process.cwd(), configured);
}

function generateStorageKey(extension) {
  const safeExt = String(extension || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const datePrefix = new Date().toISOString().slice(0, 7); // YYYY-MM
  return `${datePrefix}/${crypto.randomUUID()}.${safeExt}`;
}

const localAdapter = {
  providerName: "local",

  async saveFile(buffer, extension) {
    const key = generateStorageKey(extension);
    const root = getLocalStorageRoot();
    const fullPath = path.resolve(root, key);

    // Path traversal protection
    if (!fullPath.startsWith(root + path.sep) && fullPath !== root) {
      throw new Error("Invalid storage path.");
    }

    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, buffer);
    return { storageKey: key, storageProvider: "local" };
  },

  async readFile(storageKey) {
    const root = getLocalStorageRoot();
    const fullPath = path.resolve(root, storageKey);
    if (!fullPath.startsWith(root + path.sep)) {
      throw new Error("Invalid storage key.");
    }
    return fs.readFile(fullPath);
  },

  async deleteFile(storageKey) {
    const root = getLocalStorageRoot();
    const fullPath = path.resolve(root, storageKey);
    if (!fullPath.startsWith(root + path.sep)) {
      throw new Error("Invalid storage key.");
    }
    try {
      await fs.unlink(fullPath);
    } catch (err) {
      if (err.code !== "ENOENT") throw err;
    }
  },
};

export function getStorageAdapter(providerOverride) {
  const provider = (providerOverride || process.env.STORAGE_PROVIDER || "local").toLowerCase();

  if (provider === "local") {
    return localAdapter;
  }

  // Cloud storage adapter scaffold (Vercel Blob / S3)
  if (provider === "vercel-blob") {
    return {
      providerName: "vercel-blob",
      async saveFile() {
        throw new Error(
          "Vercel Blob adapter selected (STORAGE_PROVIDER=vercel-blob). Install @vercel/blob and configure BLOB_READ_WRITE_TOKEN to enable."
        );
      },
      async readFile() {
        throw new Error("Vercel Blob adapter not configured in local environment.");
      },
      async deleteFile() {
        throw new Error("Vercel Blob adapter not configured in local environment.");
      },
    };
  }

  return localAdapter;
}
