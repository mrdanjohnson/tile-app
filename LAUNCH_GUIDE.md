# Tile Manager - Launch Guide

## Configuration Options

### Automatic Host Detection (Default)
The app automatically detects the current host and adapts URLs accordingly. This works for:
- `localhost` when running locally
- Network IP addresses when accessed from other devices
- Production domains when deployed

### Manual Configuration (Optional)
For custom setups, you can override the automatic detection:

1. Copy the environment file:
```powershell
cd c:\tile-app\frontend\tile-app-frontend
copy .env.example .env.local
```

2. Edit `.env.local` with your specific URLs:
```env
# Custom backend URL (if different from auto-detected)
VITE_API_URL=http://your-server-ip:3001/api
VITE_ASSETS_URL=http://your-server-ip:3001
```

### Network Access Configuration
The app now automatically adapts to different network environments:
- **Local development**: Uses `localhost` when accessed locally
- **Network access**: Uses the actual IP address when accessed from mobile devices
- **Production**: Uses relative URLs when deployed

## Quick Launch Commands

### Prerequisites
- Node.js 18+ installed
- Windows PowerShell or Command Prompt

### Step 1: Install Dependencies (First Time Only)

```powershell
# Navigate to project root
cd c:\tile-app

# Install backend dependencies
cd backend
npm install

# Install additional required dependency for image uploads
npm install uuid

# Install frontend dependencies  
cd ..\frontend\tile-app-frontend
npm install

# Return to project root
cd ..\..
```

### Step 2: Launch the Application

#### Option A: Local Access Only (localhost)

**Terminal 1 - Backend Server:**
```powershell
cd c:\tile-app\backend
node server.js
```
Expected output:
```
Server running on port 3001
API available at http://localhost:3001/api
```

**Terminal 2 - Frontend Server:**
```powershell
cd c:\tile-app\frontend\tile-app-frontend
npx vite
```
Expected output:
```
VITE v6.4.1  ready in 478 ms
➜  Local:   http://localhost:5173/
```

**Access:** http://localhost:5173/

#### Option B: Network Access (for mobile devices)

**Terminal 1 - Backend Server:**
```powershell
cd c:\tile-app\backend
node server.js
```

**Terminal 2 - Frontend Server:**
```powershell
cd c:\tile-app\frontend\tile-app-frontend
npx vite --host --port 3000
```
Expected output:
```
VITE v6.4.1  ready in 478 ms
➜  Local:   http://localhost:3000/
➜  Network: http://192.168.1.129:3000/
```

**Access:** 
- Local: http://localhost:3000/
- Network (mobile): http://192.168.1.129:3000/ (replace IP with your actual network IP)

### Step 3: Stop the Servers

Press `Ctrl + C` in each terminal window to stop the servers.

## Troubleshooting

### Common Issues

#### 1. "Cannot find module" errors
**Solution:** Make sure you've installed dependencies first:
```powershell
cd c:\tile-app\backend && npm install
cd c:\tile-app\frontend\tile-app-frontend && npm install
```

#### 2. "Port already in use" errors
**Solution:** Kill existing processes or use different ports:
```powershell
# Check what's using the port
netstat -ano | findstr :3001
netstat -ano | findstr :3000

# Kill process by PID (replace XXXX with actual PID)
taskkill /PID XXXX /F
```

#### 3. Can't access from mobile device
**Solutions:**
- Ensure both devices are on the same WiFi network
- Check Windows Firewall settings (allow ports 3000 and 3001)
- The app now automatically uses the correct IP address
- If issues persist, manually set the IP in `.env.local`:
  ```env
  VITE_API_URL=http://YOUR_COMPUTER_IP:3001/api
  VITE_ASSETS_URL=http://YOUR_COMPUTER_IP:3001
  ```
- Find your IP address with: `ipconfig` (look for IPv4 Address)

#### 4. Images not loading on mobile
**Solutions:**
- The app now automatically detects the correct host
- If images still don't load, check the browser's developer console for errors
- Verify the backend is accessible: try `http://YOUR_IP:3001/api/health` in mobile browser
- For persistent issues, set manual URLs in `.env.local`

#### 4. PNPM errors
**Solution:** The app is configured for pnpm but works with npm. Use npm commands instead:
```powershell
# Instead of: pnpm install
npm install

# Instead of: pnpm dev  
npx vite
```

### Windows Firewall Configuration

If you can't access from mobile, allow these ports:

1. Open Windows Defender Firewall
2. Click "Advanced settings"
3. Create new "Inbound Rules" for:
   - Port 3000 (Frontend)
   - Port 3001 (Backend API)
4. Allow connections for both TCP protocols

## One-Line Launch Scripts

### For Local Development:
```powershell
# Backend (run in terminal 1)
cd c:\tile-app\backend; node server.js

# Frontend (run in terminal 2) 
cd c:\tile-app\frontend\tile-app-frontend; npx vite
```

### For Network Access:
```powershell
# Backend (run in terminal 1)
cd c:\tile-app\backend; node server.js

# Frontend (run in terminal 2)
cd c:\tile-app\frontend\tile-app-frontend; npx vite --host --port 3000
```

## Application Features

Once launched, your Tile Manager includes:

### Core Features
- **5 Content Types**: Images, text (markdown), links, passwords, memorization passages
- **Mobile-First Design**: Swipe navigation (horizontal for categories, vertical for tiles)
- **Password Protection**: Secure categories with encryption
- **Organization**: Categories, favorites, tags, search functionality
- **Themes**: Light and dark mode toggle
- **Data Management**: Export/import capabilities

## UI Improvements & Features

### Recent Updates
- **Modal Centering**: Fixed EditModal positioning to center properly on desktop screens
- **Mobile Responsiveness**: Enhanced PasswordPrompt component for better mobile experience
  - Improved button layout (stacked on mobile, side-by-side on desktop)
  - Better text sizing and truncation for long category names
  - Enhanced focus states and touch targets
- **Input Improvements**: Better focus rings and accessibility for form inputs
- **Security Enhancements**: 
  - Removed debug attributes that exposed sensitive data
  - Implemented secure password input component
  - Added password memory clearing and rate limiting
  - See `SECURITY.md` for detailed security information
- **Professional Dark Mode**: 
  - Updated to industry-standard color scheme (slate colors)
  - Improved contrast ratios and accessibility
  - Better visual hierarchy and professional appearance
  - See `DARK_MODE_GUIDE.md` for detailed color information

### Mobile Optimizations
- Touch-friendly button sizes and spacing
- Responsive text sizing
- Proper keyboard navigation
- Improved modal positioning across different screen sizes

### Navigation
- **Desktop**: Click-based navigation with mouse
- **Mobile**: 
  - Horizontal swipe: Switch between categories
  - Vertical swipe: Navigate between tiles  
  - Swipe left from first category: Access settings
  - Tap pencil icon: Edit tiles

### API Endpoints
When running, the backend provides these API endpoints:
- `GET /api/tiles` - Get all tiles
- `POST /api/tiles` - Create new tile
- `GET /api/categories` - Get all categories
- `POST /api/categories` - Create new category
- `GET /api/settings` - Get application settings
- `POST /api/export` - Export data
- `POST /api/import` - Import data

## File Structure Reference

```
tile-app/
├── backend/
│   ├── server.js           # Main server file
│   ├── package.json        # Backend dependencies
│   ├── data/               # JSON data storage
│   ├── routes/             # API route handlers
│   └── utils/              # Utility functions
└── frontend/
    └── tile-app-frontend/
        ├── src/
        │   ├── api.ts      # API configuration
        │   ├── App.tsx     # Main React component
        │   └── components/ # UI components
        ├── package.json    # Frontend dependencies
        └── vite.config.ts  # Vite configuration
```

---

**Last Updated:** October 30, 2025
**Version:** 1.0.0