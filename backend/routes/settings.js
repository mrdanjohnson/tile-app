const express = require('express');
const router = express.Router();

// GET settings
router.get('/', async (req, res) => {
  try {
    const settings = await req.storage.readJSON('settings.json') || {
      theme: 'light',
      defaultCategory: 'default'
    };
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update settings
router.put('/', async (req, res) => {
  try {
    const currentSettings = await req.storage.readJSON('settings.json') || {};
    const updatedSettings = {
      ...currentSettings,
      ...req.body,
      updatedAt: new Date().toISOString()
    };
    await req.storage.writeJSON('settings.json', updatedSettings);
    res.json(updatedSettings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST export data
router.get('/export', async (req, res) => {
  try {
    const tiles = await req.storage.readJSON('tiles.json') || [];
    const categories = await req.storage.readJSON('categories.json') || [];
    const settings = await req.storage.readJSON('settings.json') || {};
    
    const exportData = {
      tiles,
      categories,
      settings,
      exportedAt: new Date().toISOString(),
      version: '1.0'
    };
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=tile-app-backup.json');
    res.json(exportData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST import data
router.post('/import', async (req, res) => {
  try {
    const { tiles, categories, settings } = req.body;
    
    if (!tiles || !categories) {
      return res.status(400).json({ error: 'Invalid import data' });
    }
    
    // Backup current data
    const timestamp = Date.now();
    const currentTiles = await req.storage.readJSON('tiles.json') || [];
    const currentCategories = await req.storage.readJSON('categories.json') || [];
    const currentSettings = await req.storage.readJSON('settings.json') || {};
    
    await req.storage.writeJSON(`tiles.backup.${timestamp}.json`, currentTiles);
    await req.storage.writeJSON(`categories.backup.${timestamp}.json`, currentCategories);
    await req.storage.writeJSON(`settings.backup.${timestamp}.json`, currentSettings);
    
    // Import new data
    await req.storage.writeJSON('tiles.json', tiles);
    await req.storage.writeJSON('categories.json', categories);
    if (settings) {
      await req.storage.writeJSON('settings.json', settings);
    }
    
    res.json({ 
      message: 'Data imported successfully',
      backup: {
        tiles: `tiles.backup.${timestamp}.json`,
        categories: `categories.backup.${timestamp}.json`,
        settings: `settings.backup.${timestamp}.json`
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
