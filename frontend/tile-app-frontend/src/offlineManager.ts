import { tilesApi, categoriesApi, settingsApi } from './api';
import { offlineDB, type OfflineAction, type SyncStatus } from './offlineDB';
import type { Tile, Category, Settings, CreateTileDTO, CreateCategoryDTO } from './types';

// Simple SHA256 implementation for password hashing (matching backend)
async function sha256(message: string): Promise<string> {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

class OfflineManager {
  private syncInProgress = false;
  private syncCallbacks: Array<(status: SyncStatus) => void> = [];
  private networkCallbacks: Array<(online: boolean) => void> = [];

  constructor() {
    this.initializeEventListeners();
    this.initializeDatabase();
  }

  private async initializeDatabase() {
    try {
      await offlineDB.init();
      console.log('Offline database initialized');
    } catch (error) {
      console.error('Failed to initialize offline database:', error);
    }
  }

  private initializeEventListeners() {
    // Network status listeners
    window.addEventListener('online', () => {
      this.notifyNetworkChange(true);
      this.scheduleSync();
    });

    window.addEventListener('offline', () => {
      this.notifyNetworkChange(false);
    });

    // Page visibility for sync opportunities
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && navigator.onLine) {
        this.scheduleSync();
      }
    });
  }

  // Status management
  isOnline(): boolean {
    return navigator.onLine;
  }

  async getSyncStatus(): Promise<SyncStatus> {
    const metadata = await offlineDB.getSyncMetadata();
    const actions = await offlineDB.getOfflineActions();
    
    return {
      lastSync: metadata.lastUpdated,
      pendingActions: actions.length,
      isOnline: this.isOnline(),
      isSyncing: this.syncInProgress,
      needsSync: actions.length > 0 || metadata.syncRequired
    };
  }

  onSyncStatusChange(callback: (status: SyncStatus) => void) {
    this.syncCallbacks.push(callback);
    // Immediately call with current status
    this.getSyncStatus().then(callback);
  }

  onNetworkChange(callback: (online: boolean) => void) {
    this.networkCallbacks.push(callback);
    // Immediately call with current status
    callback(this.isOnline());
  }

  private notifyNetworkChange(online: boolean) {
    this.networkCallbacks.forEach(callback => callback(online));
  }

  private async notifySyncStatusChange() {
    const status = await this.getSyncStatus();
    this.syncCallbacks.forEach(callback => callback(status));
  }

  // Smart sync logic
  private async shouldSync(): Promise<boolean> {
    if (!this.isOnline() || this.syncInProgress) return false;
    
    const metadata = await offlineDB.getSyncMetadata();
    const actions = await offlineDB.getOfflineActions();
    
    // Always sync if we have pending actions
    if (actions.length > 0) return true;
    
    // Sync if explicitly marked as needing sync
    if (metadata.syncRequired) return true;
    
    // Sync if data is stale (older than 5 minutes)
    const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
    if (metadata.lastUpdated < fiveMinutesAgo) return true;
    
    return false;
  }

  private scheduleSync() {
    // Debounce sync requests
    setTimeout(async () => {
      if (await this.shouldSync()) {
        await this.performSync();
      }
    }, 1000);
  }

  // Main sync operation
  async performSync(): Promise<void> {
    if (this.syncInProgress || !this.isOnline()) return;
    
    this.syncInProgress = true;
    await this.notifySyncStatusChange();
    
    try {
      console.log('🔄 Starting sync...');
      
      // Step 1: Process offline actions queue
      await this.processOfflineActions();
      
      // Step 2: Sync data from server (if no conflicts)
      await this.syncFromServer();
      
      // Step 3: Update sync metadata
      await offlineDB.setSyncMetadata({
        lastUpdated: Date.now(),
        version: 1,
        syncRequired: false
      });
      
      console.log('✅ Sync completed successfully');
      
    } catch (error) {
      console.error('❌ Sync failed:', error);
    } finally {
      this.syncInProgress = false;
      await this.notifySyncStatusChange();
    }
  }

  private async processOfflineActions(): Promise<void> {
    const actions = await offlineDB.getOfflineActions();
    if (actions.length === 0) return;

    console.log(`Processing ${actions.length} offline actions...`);

    for (const action of actions) {
      try {
        await this.executeOfflineAction(action);
        await offlineDB.removeOfflineAction(action.id);
        console.log(`✅ Processed action: ${action.type} ${action.collection}`);
      } catch (error) {
        console.error(`❌ Failed to process action ${action.id}:`, error);
        
        // Increment retry count
        action.retryCount++;
        
        // Remove action if too many retries
        if (action.retryCount > 3) {
          await offlineDB.removeOfflineAction(action.id);
          console.warn(`Removed action ${action.id} after 3 failed retries`);
        }
      }
    }
  }

  private async executeOfflineAction(action: OfflineAction): Promise<void> {
    switch (action.collection) {
      case 'tiles':
        return this.executeTileAction(action);
      case 'categories':
        return this.executeCategoryAction(action);
      case 'settings':
        return this.executeSettingsAction(action);
    }
  }

  private async executeTileAction(action: OfflineAction): Promise<void> {
    switch (action.type) {
      case 'create':
        await tilesApi.create(action.data);
        break;
      case 'update':
        await tilesApi.update(action.data.id, action.data);
        break;
      case 'delete':
        await tilesApi.delete(action.data.id);
        break;
    }
  }

  private async executeCategoryAction(action: OfflineAction): Promise<void> {
    switch (action.type) {
      case 'create':
        await categoriesApi.create(action.data);
        break;
      case 'update':
        await categoriesApi.update(action.data.id, action.data);
        break;
      case 'delete':
        await categoriesApi.delete(action.data.id);
        break;
    }
  }

  private async executeSettingsAction(action: OfflineAction): Promise<void> {
    switch (action.type) {
      case 'update':
        await settingsApi.update(action.data);
        break;
    }
  }

  private async syncFromServer(): Promise<void> {
    try {
      // Fetch fresh data from server
      const [tilesResponse, categoriesResponse, settingsResponse] = await Promise.all([
        tilesApi.getAll(),
        categoriesApi.getAll(),
        settingsApi.get()
      ]);

      // Update local cache
      const tiles = tilesResponse.data;
      const categories = categoriesResponse.data;
      const settings = settingsResponse.data;

      // Save to IndexedDB
      await Promise.all([
        ...tiles.map(tile => offlineDB.saveTile(tile)),
        ...categories.map(category => offlineDB.saveCategory(category)),
        offlineDB.saveSettings(settings)
      ]);

      console.log(`Synced ${tiles.length} tiles, ${categories.length} categories`);
      
    } catch (error) {
      console.error('Failed to sync from server:', error);
      throw error;
    }
  }

  // Offline-first API methods
  async getTiles(): Promise<Tile[]> {
    try {
      // Always try local first
      const localTiles = await offlineDB.getTiles();
      
      // If online and data might be stale, schedule a sync
      if (this.isOnline()) {
        this.scheduleSync();
      }
      
      return localTiles;
    } catch (error) {
      console.error('Failed to get tiles from offline storage:', error);
      
      // Fallback to network if local fails and we're online
      if (this.isOnline()) {
        const response = await tilesApi.getAll();
        return response.data;
      }
      
      throw error;
    }
  }

  async getTilesByCategory(categoryId: string): Promise<Tile[]> {
    try {
      return await offlineDB.getTilesByCategory(categoryId);
    } catch (error) {
      console.error('Failed to get tiles by category from offline storage:', error);
      
      if (this.isOnline()) {
        const response = await tilesApi.getByCategory(categoryId);
        return response.data;
      }
      
      throw error;
    }
  }

  async createTile(tile: CreateTileDTO): Promise<Tile> {
    const newTile: Tile = {
      ...tile,
      id: `offline-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      favorite: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      tags: tile.tags || []
    };

    // Save locally immediately
    await offlineDB.saveTile(newTile);

    if (this.isOnline()) {
      try {
        // Try to create on server
        const response = await tilesApi.create(tile);
        const serverTile = response.data;
        
        // Update local with server response (proper ID, etc.)
        await offlineDB.deleteTile(newTile.id);
        await offlineDB.saveTile(serverTile);
        
        return serverTile;
      } catch (error) {
        // Queue for later if network fails
        await offlineDB.addOfflineAction({
          type: 'create',
          collection: 'tiles',
          data: tile
        });
        
        console.warn('Queued tile creation for later sync');
      }
    } else {
      // Queue for when we're back online
      await offlineDB.addOfflineAction({
        type: 'create',
        collection: 'tiles',
        data: tile
      });
    }

    await this.notifySyncStatusChange();
    return newTile;
  }

  async updateTile(id: string, updates: Partial<Tile>): Promise<Tile> {
    // Get current tile
    const currentTile = await offlineDB.getTile(id);
    if (!currentTile) {
      throw new Error('Tile not found');
    }

    const updatedTile: Tile = {
      ...currentTile,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    // Save locally immediately
    await offlineDB.saveTile(updatedTile);

    if (this.isOnline()) {
      try {
        const response = await tilesApi.update(id, updates);
        const serverTile = response.data;
        
        // Update local with server response
        await offlineDB.saveTile(serverTile);
        
        return serverTile;
      } catch (error) {
        // Queue for later if network fails
        await offlineDB.addOfflineAction({
          type: 'update',
          collection: 'tiles',
          data: updatedTile
        });
        
        console.warn('Queued tile update for later sync');
      }
    } else {
      // Queue for when we're back online
      await offlineDB.addOfflineAction({
        type: 'update',
        collection: 'tiles',
        data: updatedTile
      });
    }

    await this.notifySyncStatusChange();
    return updatedTile;
  }

  async deleteTile(id: string): Promise<void> {
    // Remove locally immediately
    await offlineDB.deleteTile(id);

    if (this.isOnline()) {
      try {
        await tilesApi.delete(id);
      } catch (error) {
        // Queue for later if network fails
        await offlineDB.addOfflineAction({
          type: 'delete',
          collection: 'tiles',
          data: { id }
        });
        
        console.warn('Queued tile deletion for later sync');
      }
    } else {
      // Queue for when we're back online
      await offlineDB.addOfflineAction({
        type: 'delete',
        collection: 'tiles',
        data: { id }
      });
    }

    await this.notifySyncStatusChange();
  }

  async searchTiles(query: string): Promise<Tile[]> {
    return offlineDB.searchTiles(query);
  }

  // Categories
  async getCategories(): Promise<Category[]> {
    try {
      const localCategories = await offlineDB.getCategories();
      
      if (this.isOnline()) {
        this.scheduleSync();
      }
      
      return localCategories;
    } catch (error) {
      console.error('Failed to get categories from offline storage:', error);
      
      if (this.isOnline()) {
        const response = await categoriesApi.getAll();
        return response.data;
      }
      
      throw error;
    }
  }

  async createCategory(category: CreateCategoryDTO): Promise<Category> {
    const newCategory: Category = {
      ...category,
      id: `offline-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      protected: category.protected || false,
      hasPassword: !!category.password,
      createdAt: new Date().toISOString()
    };

    await offlineDB.saveCategory(newCategory);

    if (this.isOnline()) {
      try {
        const response = await categoriesApi.create(category);
        const serverCategory = response.data;
        
        await offlineDB.deleteCategory(newCategory.id);
        await offlineDB.saveCategory(serverCategory);
        
        return serverCategory;
      } catch (error) {
        await offlineDB.addOfflineAction({
          type: 'create',
          collection: 'categories',
          data: category
        });
      }
    } else {
      await offlineDB.addOfflineAction({
        type: 'create',
        collection: 'categories',
        data: category
      });
    }

    await this.notifySyncStatusChange();
    return newCategory;
  }

  // Settings
  async getSettings(): Promise<Settings | null> {
    try {
      const localSettings = await offlineDB.getSettings();
      
      if (this.isOnline()) {
        this.scheduleSync();
      }
      
      return localSettings;
    } catch (error) {
      console.error('Failed to get settings from offline storage:', error);
      
      if (this.isOnline()) {
        const response = await settingsApi.get();
        return response.data;
      }
      
      throw error;
    }
  }

  async updateSettings(settings: Partial<Settings>): Promise<Settings> {
    const currentSettings = await offlineDB.getSettings();
    const updatedSettings: Settings = {
      ...currentSettings,
      ...settings,
      updatedAt: new Date().toISOString()
    };

    await offlineDB.saveSettings(updatedSettings);

    if (this.isOnline()) {
      try {
        const response = await settingsApi.update(settings);
        const serverSettings = response.data;
        
        await offlineDB.saveSettings(serverSettings);
        
        return serverSettings;
      } catch (error) {
        await offlineDB.addOfflineAction({
          type: 'update',
          collection: 'settings',
          data: settings
        });
      }
    } else {
      await offlineDB.addOfflineAction({
        type: 'update',
        collection: 'settings',
        data: settings
      });
    }

    await this.notifySyncStatusChange();
    return updatedSettings;
  }

  // Manual sync trigger
  async forceSync(): Promise<void> {
    if (!this.isOnline()) {
      throw new Error('Cannot sync while offline');
    }
    
    await this.performSync();
  }

  // Password verification (works online and offline)
  async verifyPassword(categoryId: string, password: string): Promise<boolean> {
    try {
      if (this.isOnline()) {
        // Try online verification first
        try {
          const response = await categoriesApi.verifyPassword(categoryId, password);
          const isValid = response.data.valid;
          
          // If valid, store the password hash for offline use
          if (isValid) {
            const passwordHash = await sha256(password);
            await offlineDB.savePasswordHash(categoryId, passwordHash);
          }
          
          return isValid;
        } catch (error) {
          console.warn('Online password verification failed, trying offline:', error);
          // Fall through to offline verification
        }
      }

      // Offline verification using stored hash
      const storedHash = await offlineDB.getPasswordHash(categoryId);
      if (!storedHash) {
        console.warn('No stored password hash found for offline verification');
        return false;
      }

      const inputHash = await sha256(password);
      return inputHash === storedHash;
    } catch (error) {
      console.error('Password verification error:', error);
      return false;
    }
  }

  // Development/debugging methods
  async clearOfflineData(): Promise<void> {
    await offlineDB.clearAllData();
    await this.notifySyncStatusChange();
  }

  async getStorageInfo() {
    return offlineDB.getStorageUsage();
  }
}

export const offlineManager = new OfflineManager();