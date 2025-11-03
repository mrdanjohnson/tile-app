import { Tile, Category, Settings } from './types';

export interface OfflineAction {
  id: string;
  type: 'create' | 'update' | 'delete';
  collection: 'tiles' | 'categories' | 'settings';
  data: any;
  timestamp: number;
  retryCount: number;
}

export interface SyncStatus {
  lastSync: number;
  pendingActions: number;
  isOnline: boolean;
  isSyncing: boolean;
  needsSync: boolean;
}

export interface OfflineMetadata {
  lastUpdated: number;
  version: number;
  syncRequired: boolean;
}

class OfflineDatabase {
  private db: IDBDatabase | null = null;
  private readonly dbName = 'TilesAppOffline';
  private readonly version = 1;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Tiles store
        if (!db.objectStoreNames.contains('tiles')) {
          const tilesStore = db.createObjectStore('tiles', { keyPath: 'id' });
          tilesStore.createIndex('categoryId', 'categoryId', { unique: false });
          tilesStore.createIndex('tags', 'tags', { unique: false, multiEntry: true });
          tilesStore.createIndex('favorite', 'favorite', { unique: false });
          tilesStore.createIndex('updatedAt', 'updatedAt', { unique: false });
        }

        // Categories store
        if (!db.objectStoreNames.contains('categories')) {
          const categoriesStore = db.createObjectStore('categories', { keyPath: 'id' });
          categoriesStore.createIndex('name', 'name', { unique: false });
          categoriesStore.createIndex('updatedAt', 'updatedAt', { unique: false });
        }

        // Settings store
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }

        // Offline actions queue
        if (!db.objectStoreNames.contains('offlineActions')) {
          const actionsStore = db.createObjectStore('offlineActions', { keyPath: 'id' });
          actionsStore.createIndex('timestamp', 'timestamp', { unique: false });
          actionsStore.createIndex('collection', 'collection', { unique: false });
        }

        // Sync metadata
        if (!db.objectStoreNames.contains('syncMetadata')) {
          db.createObjectStore('syncMetadata', { keyPath: 'key' });
        }

        // Image cache
        if (!db.objectStoreNames.contains('imageCache')) {
          const imageStore = db.createObjectStore('imageCache', { keyPath: 'path' });
          imageStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Password hashes for offline verification
        if (!db.objectStoreNames.contains('passwordHashes')) {
          db.createObjectStore('passwordHashes', { keyPath: 'categoryId' });
        }
      };
    });
  }

  private getStore(storeName: string, mode: IDBTransactionMode = 'readonly'): IDBObjectStore {
    if (!this.db) throw new Error('Database not initialized');
    const transaction = this.db.transaction([storeName], mode);
    return transaction.objectStore(storeName);
  }

  // Tiles operations
  async getTiles(): Promise<Tile[]> {
    const store = this.getStore('tiles');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  async getTilesByCategory(categoryId: string): Promise<Tile[]> {
    const store = this.getStore('tiles');
    const index = store.index('categoryId');
    return new Promise((resolve, reject) => {
      const request = index.getAll(categoryId);
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  async getTile(id: string): Promise<Tile | null> {
    const store = this.getStore('tiles');
    return new Promise((resolve, reject) => {
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  async saveTile(tile: Tile): Promise<void> {
    const store = this.getStore('tiles', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put({ ...tile, _lastUpdated: Date.now() });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async deleteTile(id: string): Promise<void> {
    const store = this.getStore('tiles', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async searchTiles(query: string): Promise<Tile[]> {
    const tiles = await this.getTiles();
    const lowerQuery = query.toLowerCase();
    
    return tiles.filter(tile => 
      tile.title.toLowerCase().includes(lowerQuery) ||
      tile.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
    );
  }

  // Categories operations
  async getCategories(): Promise<Category[]> {
    const store = this.getStore('categories');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  async getCategory(id: string): Promise<Category | null> {
    const store = this.getStore('categories');
    return new Promise((resolve, reject) => {
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  async saveCategory(category: Category): Promise<void> {
    const store = this.getStore('categories', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put({ ...category, _lastUpdated: Date.now() });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async deleteCategory(id: string): Promise<void> {
    const store = this.getStore('categories', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Settings operations
  async getSettings(): Promise<Settings | null> {
    const store = this.getStore('settings');
    return new Promise((resolve, reject) => {
      const request = store.get('app-settings');
      request.onsuccess = () => {
        const result = request.result;
        resolve(result ? result.data : null);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async saveSettings(settings: Settings): Promise<void> {
    const store = this.getStore('settings', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put({
        key: 'app-settings',
        data: settings,
        _lastUpdated: Date.now()
      });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Offline actions queue
  async addOfflineAction(action: Omit<OfflineAction, 'id' | 'timestamp' | 'retryCount'>): Promise<void> {
    const store = this.getStore('offlineActions', 'readwrite');
    const fullAction: OfflineAction = {
      ...action,
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      retryCount: 0
    };

    return new Promise((resolve, reject) => {
      const request = store.put(fullAction);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getOfflineActions(): Promise<OfflineAction[]> {
    const store = this.getStore('offlineActions');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  async removeOfflineAction(id: string): Promise<void> {
    const store = this.getStore('offlineActions', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async clearOfflineActions(): Promise<void> {
    const store = this.getStore('offlineActions', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Sync metadata
  async getSyncMetadata(): Promise<OfflineMetadata> {
    const store = this.getStore('syncMetadata');
    return new Promise((resolve, reject) => {
      const request = store.get('sync-status');
      request.onsuccess = () => {
        const result = request.result;
        resolve(result ? result.data : {
          lastUpdated: 0,
          version: 1,
          syncRequired: false
        });
      };
      request.onerror = () => reject(request.error);
    });
  }

  async setSyncMetadata(metadata: OfflineMetadata): Promise<void> {
    const store = this.getStore('syncMetadata', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put({
        key: 'sync-status',
        data: metadata
      });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Image cache operations
  async cacheImage(path: string, blob: Blob): Promise<void> {
    const store = this.getStore('imageCache', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put({
        path,
        blob,
        timestamp: Date.now()
      });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getCachedImage(path: string): Promise<Blob | null> {
    const store = this.getStore('imageCache');
    return new Promise((resolve, reject) => {
      const request = store.get(path);
      request.onsuccess = () => {
        const result = request.result;
        resolve(result ? result.blob : null);
      };
      request.onerror = () => reject(request.error);
    });
  }

  // Password hash operations for offline verification
  async savePasswordHash(categoryId: string, passwordHash: string): Promise<void> {
    const store = this.getStore('passwordHashes', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put({ categoryId, passwordHash, timestamp: Date.now() });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getPasswordHash(categoryId: string): Promise<string | null> {
    const store = this.getStore('passwordHashes');
    return new Promise((resolve, reject) => {
      const request = store.get(categoryId);
      request.onsuccess = () => resolve(request.result?.passwordHash || null);
      request.onerror = () => reject(request.error);
    });
  }

  async deletePasswordHash(categoryId: string): Promise<void> {
    const store = this.getStore('passwordHashes', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(categoryId);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Utility methods
  async clearAllData(): Promise<void> {
    if (!this.db) return;
    
    const storeNames = ['tiles', 'categories', 'settings', 'offlineActions', 'syncMetadata', 'imageCache', 'passwordHashes'];
    const promises = storeNames.map(storeName => {
      const store = this.getStore(storeName, 'readwrite');
      return new Promise<void>((resolve, reject) => {
        const request = store.clear();
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    });

    await Promise.all(promises);
  }

  async getStorageUsage(): Promise<{ used: number; available: number }> {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      return {
        used: estimate.usage || 0,
        available: estimate.quota || 0
      };
    }
    return { used: 0, available: 0 };
  }
}

export const offlineDB = new OfflineDatabase();