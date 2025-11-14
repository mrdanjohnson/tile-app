const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { v4: uuidv4 } = require('uuid');

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads/images'));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(7)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).substring(7)}`;
}

// GET all tiles
router.get('/', async (req, res) => {
  try {
    const tiles = await req.storage.readJSON('tiles.json') || [];
    res.json(tiles);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET tiles by category
router.get('/category/:categoryId', async (req, res) => {
  try {
    const tiles = await req.storage.readJSON('tiles.json') || [];
    const filtered = tiles.filter(tile => tile.categoryId === req.params.categoryId);
    res.json(filtered);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single tile
router.get('/:id', async (req, res) => {
  try {
    const tiles = await req.storage.readJSON('tiles.json') || [];
    const tile = tiles.find(t => t.id === req.params.id);
    if (!tile) {
      return res.status(404).json({ error: 'Tile not found' });
    }
    res.json(tile);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create new tile
router.post('/', async (req, res) => {
  try {
    const tiles = await req.storage.readJSON('tiles.json') || [];
    const newTile = {
      id: generateId(),
      ...req.body,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      favorite: req.body.favorite || false,
      tags: req.body.tags || []
    };
    tiles.push(newTile);
    await req.storage.writeJSON('tiles.json', tiles);
    res.status(201).json(newTile);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update tile
router.put('/:id', async (req, res) => {
  try {
    const tiles = await req.storage.readJSON('tiles.json') || [];
    const index = tiles.findIndex(t => t.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: 'Tile not found' });
    }
    
    tiles[index] = {
      ...tiles[index],
      ...req.body,
      id: req.params.id, // Ensure ID doesn't change
      updatedAt: new Date().toISOString()
    };
    
    await req.storage.writeJSON('tiles.json', tiles);
    res.json(tiles[index]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE tile
router.delete('/:id', async (req, res) => {
  try {
    const tiles = await req.storage.readJSON('tiles.json') || [];
    const tile = tiles.find(t => t.id === req.params.id);
    
    if (!tile) {
      return res.status(404).json({ error: 'Tile not found' });
    }
    
    // Delete associated image if it exists
    if (tile.contentType === 'image' && tile.content.imagePath) {
      const imagePath = path.join(__dirname, '../uploads/images', path.basename(tile.content.imagePath));
      try {
        await fs.unlink(imagePath);
      } catch (error) {
        console.error('Error deleting image:', error);
      }
    }
    
    const filtered = tiles.filter(t => t.id !== req.params.id);
    await req.storage.writeJSON('tiles.json', filtered);
    res.json({ message: 'Tile deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST upload image
router.post('/upload-image', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    res.json({ 
      imagePath: `/uploads/images/${req.file.filename}`,
      filename: req.file.filename
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST toggle favorite
router.post('/:id/favorite', async (req, res) => {
  try {
    const tiles = await req.storage.readJSON('tiles.json') || [];
    const index = tiles.findIndex(t => t.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: 'Tile not found' });
    }
    
    tiles[index].favorite = !tiles[index].favorite;
    tiles[index].updatedAt = new Date().toISOString();
    
    await req.storage.writeJSON('tiles.json', tiles);
    res.json(tiles[index]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET search tiles
router.get('/search/:query', async (req, res) => {
  try {
    const tiles = await req.storage.readJSON('tiles.json') || [];
    const query = req.params.query.toLowerCase();
    
    const filtered = tiles.filter(tile => {
      const titleMatch = tile.title?.toLowerCase().includes(query);
      const tagsMatch = tile.tags?.some(tag => tag.toLowerCase().includes(query));
      const contentMatch = JSON.stringify(tile.content).toLowerCase().includes(query);
      return titleMatch || tagsMatch || contentMatch;
    });
    
    res.json(filtered);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
