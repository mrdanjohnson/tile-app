# Tile Manager Application

A comprehensive tile-based content management application with a mobile-first design, featuring swipe gestures and password-protected categories.

## Features

### Content Management
- **Multiple Content Types**: Support for images, text (markdown), links, passwords, and memorization passages
- **Category Organization**: Organize tiles into customizable categories
- **Favorites & Tags**: Mark tiles as favorites and add tags for easy organization
- **Search Functionality**: Find tiles by content, tags, or favorites

### Security
- **Password Protection**: Secure sensitive categories with password encryption
- **Encrypted Storage**: Category data is encrypted in JSON storage

### User Interface
- **Mobile-First Design**: Optimized for touch gestures and mobile devices
- **Swipe Navigation**:
  - Horizontal swipe: Switch between categories
  - Vertical swipe: Navigate between tiles
  - Swipe left from first category: Access settings
- **Desktop Compatible**: Click-based navigation alternatives
- **Dark Mode**: Toggle between light and dark themes

### Data Management
- **Export/Import**: Backup and restore your data
- **Local Storage**: All data stored locally in JSON files
- **Image Storage**: Organized folder-based image management

## Project Structure

```
tile-app/
├── backend/
│   ├── server.js           # Express server
│   ├── routes/
│   │   ├── tiles.js        # Tile CRUD operations
│   │   ├── categories.js   # Category management
│   │   └── settings.js     # Settings & data export/import
│   ├── utils/
│   │   ├── storage.js      # JSON file storage manager
│   │   └── encryption.js   # Password hashing & encryption
│   ├── data/               # JSON data files
│   └── uploads/images/     # Uploaded images
└── frontend/
    └── tile-app-frontend/  # React + TypeScript app
```

## Installation

### Prerequisites
- Node.js 18+ and pnpm

### Backend Setup

```bash
cd tile-app/backend
pnpm install
pnpm start
```

Backend runs on http://localhost:3001

### Frontend Setup

```bash
cd tile-app/frontend/tile-app-frontend
pnpm install
pnpm dev
```

Frontend runs on http://localhost:5173

## Usage Guide

### Navigation
- **Mobile**: Use swipe gestures to navigate
  - Swipe left/right: Change categories
  - Swipe up/down: Navigate tiles
- **Desktop**: Use navigation buttons or swipe with mouse

### Creating Tiles
1. Click the "+" button in the top-right corner
2. Fill in tile details
3. Select content type
4. Add content and tags
5. Click "Save"

### Managing Categories
1. Open Settings (swipe left from first category or click settings icon)
2. Add new categories
3. Enable password protection for sensitive categories
4. Delete categories (tiles will move to default category)

### Password Protection
- Create protected category with a password
- Password prompt appears when accessing protected categories
- Protected tiles cannot be edited without password

### Exporting/Importing Data
- **Export**: Settings → Data Management → Export Data
- **Import**: Settings → Data Management → Import Data (select JSON file)

## API Endpoints

### Tiles
- `GET /api/tiles` - Get all tiles
- `GET /api/tiles/category/:categoryId` - Get tiles by category
- `GET /api/tiles/:id` - Get single tile
- `POST /api/tiles` - Create new tile
- `PUT /api/tiles/:id` - Update tile
- `DELETE /api/tiles/:id` - Delete tile
- `POST /api/tiles/:id/favorite` - Toggle favorite
- `GET /api/tiles/search/:query` - Search tiles
- `POST /api/tiles/upload-image` - Upload image

### Categories
- `GET /api/categories` - Get all categories
- `GET /api/categories/:id` - Get single category
- `POST /api/categories` - Create category
- `PUT /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Delete category
- `POST /api/categories/:id/verify-password` - Verify category password

### Settings
- `GET /api/settings` - Get settings
- `PUT /api/settings` - Update settings
- `GET /api/settings/export` - Export all data
- `POST /api/settings/import` - Import data

## Technology Stack

### Backend
- Node.js + Express
- Local JSON file storage
- crypto-js for encryption
- multer for file uploads

### Frontend
- React 18 + TypeScript
- Vite for build tooling
- TailwindCSS for styling
- react-swipeable for gesture support
- framer-motion for animations
- react-markdown for markdown rendering
- axios for API calls

## Development

### Start Development Servers

Terminal 1 (Backend):
```bash
cd tile-app/backend
pnpm dev
```

Terminal 2 (Frontend):
```bash
cd tile-app/frontend/tile-app-frontend
pnpm dev
```

### Build for Production

Frontend:
```bash
cd tile-app/frontend/tile-app-frontend
pnpm build
```

The built files will be in `dist/` directory.

## Security Notes

- Passwords are hashed using SHA-256
- Protected category data is encrypted with AES
- Images are stored in a dedicated uploads folder
- All API endpoints validate input data

## License

MIT
