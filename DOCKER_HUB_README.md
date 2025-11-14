# Tile Manager - Docker Hub

![Tile Manager](https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/svg/bookstack.svg)

A modern, responsive tile-based content management system with intuitive swipe navigation. Perfect for organizing notes, links, passwords, and media in a beautiful, mobile-friendly interface.

## Features

- 🎯 **Tile-Based Organization** - Organize content in visual tiles with categories
- 📱 **Mobile-First Design** - Optimized for touch devices with swipe gestures
- 🔐 **Password Protection** - Secure sensitive categories with password protection
- 🌓 **Dark/Light Mode** - Beautiful themes that adapt to your preference
- 🖼️ **Media Support** - Upload and organize images with captions
- 📝 **Markdown Support** - Rich text formatting with markdown
- 🔍 **Search & Filter** - Quickly find content with powerful search
- 📂 **Multiple Content Types** - Text, links, images, passwords, and more
- 💾 **Offline Capable** - Works offline with service worker caching
- 🔄 **Auto-Sync** - Seamless syncing between online and offline modes

## Quick Start with Docker

### Using Docker Compose (Recommended)

```bash
# Create docker-compose.yml
curl -o docker-compose.yml https://raw.githubusercontent.com/mrdanjohnson/tile-app/main/docker-compose.yml

# Start the application
docker-compose up -d

# Access at http://localhost:3000
```

### Using Docker Run

```bash
# Start backend
docker run -d \
  --name tile-app-backend \
  -p 3001:3001 \
  -v tile-data:/app/data \
  -v tile-uploads:/app/uploads \
  mrdanjohnson/tile-app-backend:latest

# Start frontend
docker run -d \
  --name tile-app-frontend \
  -p 3000:80 \
  --link tile-app-backend:backend \
  mrdanjohnson/tile-app-frontend:latest
```

## CasaOS Installation

This application is fully compatible with CasaOS. Use the provided `docker-compose.casaos.yml` file for easy installation:

1. Download the CasaOS compose file
2. Import into CasaOS App Store
3. Install with one click!

The CasaOS version includes:
- Automatic port management
- Volume persistence 
- Health checks
- Proper labels and metadata

## Environment Variables

### Backend Configuration
- `NODE_ENV` - Set to `production` for production deployment (default: development)
- `PORT` - Backend port (default: 3001)
- `ALLOWED_ORIGINS` - CORS allowed origins for production
- `LOG_LEVEL` - Logging level (default: info)

### Frontend Configuration  
- `VITE_API_URL` - Backend API URL (auto-detected if not set)
- `VITE_ASSETS_URL` - Backend assets URL (auto-detected if not set)
- `VITE_PRODUCTION` - Set to true for production builds

## Data Persistence

The application uses Docker volumes to persist data:

- `backend_data` - Application data (tiles, categories, settings)
- `backend_uploads` - Uploaded images and media files

## Default Content

The application comes with demo content to help you get started:
- Welcome tile with feature overview
- Example link tile  
- Markdown formatting examples
- Sample categories and organization

## Security Features

- 🔒 Password-protected categories
- 🛡️ Input sanitization and validation
- 🚫 Rate limiting on API endpoints  
- 🔐 Secure session management
- 🏗️ Non-root container execution
- 🔍 Regular security updates

## Architecture

**Frontend**: React + TypeScript + Vite + Tailwind CSS  
**Backend**: Node.js + Express  
**Storage**: JSON files (no database required)  
**Web Server**: Nginx  

## Health Checks

Both containers include health checks:
- Backend: `GET /api/health`  
- Frontend: `GET /`

## Resource Requirements

- **RAM**: 256MB minimum, 512MB recommended
- **CPU**: 0.5 cores minimum  
- **Storage**: 100MB + your content
- **Network**: Ports 3000 (frontend) and 3001 (backend)

## Upgrading

```bash
# Pull latest images
docker-compose pull

# Restart with new images  
docker-compose up -d
```

Your data will be preserved in Docker volumes.

## Support & Documentation

- 📖 [Full Documentation](https://github.com/mrdanjohnson/tile-app)
- 🐛 [Report Issues](https://github.com/mrdanjohnson/tile-app/issues)
- 💬 [Discussions](https://github.com/mrdanjohnson/tile-app/discussions)

## License

MIT License - see the project repository for full license terms.

---

**Tags**: content-management, productivity, notes, organization, mobile, pwa, docker, casaos