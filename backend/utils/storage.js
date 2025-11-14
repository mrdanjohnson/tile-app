const fs = require('fs').promises;
const path = require('path');

class StorageManager {
  constructor(dataDir) {
    this.dataDir = dataDir;
  }

  async ensureDataDir() {
    try {
      await fs.access(this.dataDir);
    } catch {
      await fs.mkdir(this.dataDir, { recursive: true });
    }
  }

  async readJSON(filename) {
    await this.ensureDataDir();
    const filePath = path.join(this.dataDir, filename);
    try {
      const data = await fs.readFile(filePath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      if (error.code === 'ENOENT') {
        return null;
      }
      throw error;
    }
  }

  async writeJSON(filename, data) {
    await this.ensureDataDir();
    const filePath = path.join(this.dataDir, filename);
    const tempPath = `${filePath}.tmp`;
    
    // Atomic write: write to temp file, then rename
    await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(tempPath, filePath);
  }

  async deleteFile(filename) {
    const filePath = path.join(this.dataDir, filename);
    try {
      await fs.unlink(filePath);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
  }

  async initializeDefaults() {
    // Initialize default data files if they don't exist
    const tiles = await this.readJSON('tiles.json');
    if (!tiles) {
      await this.writeJSON('tiles.json', []);
    }

    const categories = await this.readJSON('categories.json');
    if (!categories) {
      await this.writeJSON('categories.json', [
        { id: 'default', name: 'General', protected: false, passwordHash: null, order: 0, createdAt: new Date().toISOString() }
      ]);
    } else {
      // Migration: Add order field to existing categories if they don't have it
      let needsUpdate = false;
      const updatedCategories = categories.map((cat, index) => {
        if (cat.order === undefined) {
          needsUpdate = true;
          return { ...cat, order: index };
        }
        return cat;
      });
      
      if (needsUpdate) {
        await this.writeJSON('categories.json', updatedCategories);
      }
    }

    const settings = await this.readJSON('settings.json');
    if (!settings) {
      await this.writeJSON('settings.json', {
        theme: 'light',
        defaultCategory: 'default'
      });
    }
  }
}

module.exports = StorageManager;
