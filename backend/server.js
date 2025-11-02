const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const StorageManager = require('./utils/storage');

const app = express();
const PORT = process.env.PORT || 3001;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Initialize storage
const storage = new StorageManager(path.join(__dirname, 'data'));

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));

// Make storage available to routes
app.use((req, res, next) => {
  req.storage = storage;
  next();
});

// Static file serving for uploaded images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api/tiles', require('./routes/tiles'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/settings', require('./routes/settings'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// In containerized environment, frontend is served by nginx
// Backend only serves API endpoints
app.get('/', (req, res) => {
  res.json({ 
    message: 'Tile App Backend API', 
    version: '1.0.0',
    endpoints: ['/api/tiles', '/api/categories', '/api/settings', '/api/health']
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Initialize storage and start server
async function startServer() {
  try {
    await storage.initializeDefaults();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`API available at http://localhost:${PORT}/api`);
      console.log(`Uploads available at http://localhost:${PORT}/uploads`);
      if (IS_PRODUCTION) {
        console.log(`Backend running in production mode`);
        console.log(`Frontend is served separately via nginx on port 80`);
      } else {
        console.log(`Backend running in development mode`);
      }
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
