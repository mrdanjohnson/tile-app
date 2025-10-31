# Quick Start Guide

## Running the Tile Manager App Locally

### Prerequisites
- Node.js 18 or higher
- pnpm package manager

### Installation

1. Clone or extract the project
2. Install all dependencies:

```bash
cd tile-app
pnpm install:all
```

Or manually:

```bash
# Backend
cd tile-app/backend
pnpm install

# Frontend
cd ../frontend/tile-app-frontend
pnpm install
```

### Running the App

**Option 1: Development Mode (Recommended for testing)**

Open two terminal windows:

Terminal 1 - Backend:
```bash
cd tile-app/backend
node server.js
```

Terminal 2 - Frontend:
```bash
cd tile-app/frontend/tile-app-frontend
pnpm dev
```

Then open http://localhost:5173 in your browser.

**Option 2: Production Mode (All-in-one)**

```bash
cd tile-app
pnpm build
pnpm start
```

Then open http://localhost:3001 in your browser.

### First Steps

1. **Explore the interface**:
   - The app starts with a default "General" category
   - Swipe left/right to navigate categories
   - Swipe up/down to navigate tiles

2. **Create your first tile**:
   - Click the "+" button in the top-right
   - Choose a content type (text, image, link, password, or memorization)
   - Fill in the details
   - Click "Save"

3. **Navigate with gestures** (mobile-friendly):
   - **Horizontal swipe**: Switch between categories
   - **Vertical swipe**: Navigate between tiles
   - **Desktop**: Use the arrow buttons

4. **Try the settings**:
   - Swipe left from the first category or click the settings icon
   - Toggle dark mode
   - Create new categories
   - Export your data

5. **Add a password-protected category**:
   - Open Settings
   - Add a new category
   - Check "Password protected"
   - Enter a password
   - Try accessing it (you'll be prompted for the password)

### Troubleshooting

**Backend won't start**:
- Make sure port 3001 is not in use
- Check that dependencies are installed
- Verify Node.js version is 18+

**Frontend won't start**:
- Make sure port 5173 is not in use
- Verify dependencies are installed
- Try deleting node_modules and reinstalling

**Can't connect to backend**:
- Ensure backend is running on port 3001
- Check the browser console for errors
- Verify CORS is not blocking requests

### Next Steps

- Read the full README.md for detailed features
- Check DEPLOYMENT.md for production deployment options
- Explore all content types (images, passwords, memorization passages)
- Try the export/import feature to backup your data
