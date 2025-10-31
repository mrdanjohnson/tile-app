const express = require('express');
const router = express.Router();
const encryption = require('../utils/encryption');

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).substring(7)}`;
}

// GET all categories
router.get('/', async (req, res) => {
  try {
    const categories = await req.storage.readJSON('categories.json') || [];
    // Don't send password hashes to client
    const safeCategories = categories.map(cat => ({
      ...cat,
      passwordHash: undefined,
      hasPassword: !!cat.passwordHash
    }));
    res.json(safeCategories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single category
router.get('/:id', async (req, res) => {
  try {
    const categories = await req.storage.readJSON('categories.json') || [];
    const category = categories.find(c => c.id === req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    res.json({
      ...category,
      passwordHash: undefined,
      hasPassword: !!category.passwordHash
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create category
router.post('/', async (req, res) => {
  try {
    const categories = await req.storage.readJSON('categories.json') || [];
    const { name, protected: isProtected, password } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Category name is required' });
    }
    
    const newCategory = {
      id: generateId(),
      name,
      protected: isProtected || false,
      passwordHash: isProtected && password ? encryption.hashPassword(password) : null,
      createdAt: new Date().toISOString()
    };
    
    categories.push(newCategory);
    await req.storage.writeJSON('categories.json', categories);
    
    res.status(201).json({
      ...newCategory,
      passwordHash: undefined,
      hasPassword: !!newCategory.passwordHash
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update category
router.put('/:id', async (req, res) => {
  try {
    const categories = await req.storage.readJSON('categories.json') || [];
    const index = categories.findIndex(c => c.id === req.params.id);
    
    if (index === -1) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    const { name, protected: isProtected, password } = req.body;
    
    categories[index] = {
      ...categories[index],
      name: name || categories[index].name,
      protected: isProtected !== undefined ? isProtected : categories[index].protected,
      passwordHash: isProtected && password ? encryption.hashPassword(password) : categories[index].passwordHash,
      updatedAt: new Date().toISOString()
    };
    
    await req.storage.writeJSON('categories.json', categories);
    
    res.json({
      ...categories[index],
      passwordHash: undefined,
      hasPassword: !!categories[index].passwordHash
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE category
router.delete('/:id', async (req, res) => {
  try {
    const categories = await req.storage.readJSON('categories.json') || [];
    
    // Prevent deletion of default category
    if (req.params.id === 'default') {
      return res.status(400).json({ error: 'Cannot delete default category' });
    }
    
    const category = categories.find(c => c.id === req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    // Move tiles from this category to default
    const tiles = await req.storage.readJSON('tiles.json') || [];
    const updatedTiles = tiles.map(tile => {
      if (tile.categoryId === req.params.id) {
        return { ...tile, categoryId: 'default' };
      }
      return tile;
    });
    await req.storage.writeJSON('tiles.json', updatedTiles);
    
    const filtered = categories.filter(c => c.id !== req.params.id);
    await req.storage.writeJSON('categories.json', filtered);
    
    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST verify category password
router.post('/:id/verify-password', async (req, res) => {
  try {
    const categories = await req.storage.readJSON('categories.json') || [];
    const category = categories.find(c => c.id === req.params.id);
    
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }
    
    if (!category.protected || !category.passwordHash) {
      return res.json({ valid: true });
    }
    
    const { password } = req.body;
    
    // Security: Don't log the actual password
    console.log(`Password verification attempt for category: ${category.name} (${category.id})`);
    
    // Add small delay to prevent brute force attacks
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const valid = encryption.verifyPassword(password, category.passwordHash);
    
    if (!valid) {
      console.log(`Failed password attempt for category: ${category.name}`);
    }
    
    res.json({ valid });
  } catch (error) {
    console.error('Password verification error:', error.message);
    res.status(500).json({ error: 'Verification failed' });
  }
});

module.exports = router;
