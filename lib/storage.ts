import fs from 'fs/promises';
import path from 'path';

/**
 * Storage abstraction layer
 * Supports local filesystem (development) and can be extended for cloud storage (Vercel Blob, S3)
 */

export interface StorageAdapter {
  save(file: Buffer, fileName: string, folder: string): Promise<string>;
  get(filePath: string): Promise<Buffer>;
  delete(filePath: string): Promise<void>;
  exists(filePath: string): Promise<boolean>;
  getPublicUrl(filePath: string): string;
}

class LocalStorageAdapter implements StorageAdapter {
  private baseDir: string;

  constructor() {
    this.baseDir = path.join(process.cwd(), 'public', 'uploads');
  }

  async save(file: Buffer, fileName: string, folder: string): Promise<string> {
    const folderPath = path.join(this.baseDir, folder);
    await fs.mkdir(folderPath, { recursive: true });
    
    const filePath = path.join(folderPath, fileName);
    await fs.writeFile(filePath, file);
    
    // Return relative path from public directory
    return path.join('uploads', folder, fileName);
  }

  async get(filePath: string): Promise<Buffer> {
    const fullPath = path.join(process.cwd(), 'public', filePath);
    return await fs.readFile(fullPath);
  }

  async delete(filePath: string): Promise<void> {
    const fullPath = path.join(process.cwd(), 'public', filePath);
    await fs.unlink(fullPath);
  }

  async exists(filePath: string): Promise<boolean> {
    try {
      const fullPath = path.join(process.cwd(), 'public', filePath);
      await fs.access(fullPath);
      return true;
    } catch {
      return false;
    }
  }

  getPublicUrl(filePath: string): string {
    return `/${filePath}`;
  }
}

// Future: Add VercelBlobStorageAdapter, S3StorageAdapter, etc.

// Factory function to get the appropriate storage adapter
export function getStorageAdapter(): StorageAdapter {
  const storageType = process.env.STORAGE_TYPE || 'local';
  
  switch (storageType) {
    case 'local':
      return new LocalStorageAdapter();
    // case 'vercel-blob':
    //   return new VercelBlobStorageAdapter();
    // case 's3':
    //   return new S3StorageAdapter();
    default:
      return new LocalStorageAdapter();
  }
}
