# GitHub Copilot Instructions - Tile Manager Application

## Project Overview
This is a comprehensive tile-based content management application with a Node.js/Express backend and React/TypeScript frontend. The app features mobile-first design with swipe gesture navigation and password-protected categories.

## Tech Stack
- **Backend**: Node.js, Express.js, JSON file storage
- **Frontend**: React 18, TypeScript, Vite, TailwindCSS
- **Security**: crypto-js (SHA-256, AES encryption)
- **Gestures**: react-swipeable
- **Animations**: framer-motion
- **Package Manager**: pnpm

## Project Structure
```
tile-app/
├── backend/                    # Node.js + Express API server
│   ├── server.js              # Main server entry point
│   ├── routes/                # API route handlers
│   │   ├── tiles.js           # Tile CRUD operations
│   │   ├── categories.js      # Category management + auth
│   │   └── settings.js        # Settings + data export/import
│   ├── utils/                 # Backend utilities
│   │   ├── storage.js         # JSON file operations (atomic writes)
│   │   └── encryption.js      # Password hashing + encryption
│   ├── data/                  # JSON data storage
│   └── uploads/images/        # Image file storage
└── frontend/tile-app-frontend/ # React TypeScript app
    └── src/
        ├── App.tsx            # Main app with swipe navigation
        ├── AppContext.tsx     # Global state management
        ├── api.ts             # API client functions
        ├── types.ts           # TypeScript type definitions
        └── components/        # React components
```

## Core Features
1. **Content Types**: Images, text (markdown), links, passwords, memorization passages
2. **Navigation**: Mobile swipe gestures (horizontal: categories, vertical: tiles)
3. **Security**: Password-protected categories with encryption
4. **Organization**: Categories, favorites, tags/hashtags
5. **Search**: Global search across all content
6. **Themes**: Light/dark mode toggle
7. **Data**: Export/import JSON backups

## Code Style Guidelines

### Backend (Node.js/Express)
- Use CommonJS modules (`require`/`module.exports`)
- Async/await for all asynchronous operations
- RESTful API design patterns
- JSON file storage with atomic writes
- Comprehensive error handling with try/catch
- Security: Hash passwords with SHA-256, encrypt data with AES

### Frontend (React/TypeScript)
- Use functional components with hooks
- TypeScript strict mode - all props/state properly typed
- Context API for global state management
- Custom hooks for reusable logic
- TailwindCSS for styling (mobile-first approach)
- Framer Motion for smooth animations

### File Naming
- Backend: `kebab-case.js` (routes, utils)
- Frontend: `PascalCase.tsx` (components), `camelCase.ts` (utilities)
- Data files: `kebab-case.json`

## Key Patterns

### API Routes
```javascript
// Standard route pattern
router.get('/endpoint', async (req, res) => {
  try {
    // Logic here
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});
```

### React Components
```typescript
interface ComponentProps {
  // Properly typed props
}

export const Component: React.FC<ComponentProps> = ({ prop1, prop2 }) => {
  // Component logic
  return (
    <div className="mobile-first-styling">
      {/* JSX */}
    </div>
  );
};
```

### State Management
- Use AppContext for global state (tiles, categories, settings)
- Local state with useState for component-specific data
- Custom hooks for complex state logic

### Swipe Navigation
- react-swipeable for gesture handling
- Horizontal swipes: category navigation
- Vertical swipes: tile navigation within category
- Desktop: click-based alternatives

## Security Considerations
- Password hashing with crypto-js SHA-256
- Category data encryption with AES
- No sensitive data in frontend state
- Secure file upload validation
- CORS properly configured

## Data Models

### Tile
```typescript
interface Tile {
  id: string;
  categoryId: string;
  type: 'image' | 'text' | 'link' | 'password' | 'memorization';
  title: string;
  content: string;
  isFavorite: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}
```

### Category
```typescript
interface Category {
  id: string;
  name: string;
  isPasswordProtected: boolean;
  passwordHash?: string;
  encryptedData?: string;
  createdAt: string;
  updatedAt: string;
}
```

## Development Commands
```bash
# Backend
npm run dev          # Start development server
npm start           # Start production server

# Frontend
pnpm dev            # Start development server
pnpm build          # Build for production
pnpm preview        # Preview production build

# Root
npm run dev         # Start both backend and frontend
npm run build       # Build frontend for production
```

## Important Notes
- All file operations use atomic writes for data safety
- Mobile-first design - test on mobile devices
- Password-protected categories require encryption/decryption
- Images stored in `uploads/images/` with unique filenames
- Demo data available in `backend/data/demo-data.json`
- Production build serves frontend from backend static files

## Common Tasks
1. **Adding new tile types**: Update types.ts, API routes, and components
2. **New API endpoints**: Add to appropriate route file, update api.ts
3. **UI components**: Use TailwindCSS, ensure mobile responsiveness
4. **State updates**: Use AppContext setters, maintain immutability
5. **File uploads**: Use multer middleware, validate file types
6. **Security**: Always hash passwords, encrypt sensitive data

## Testing Guidelines
- Test swipe gestures on actual mobile devices
- Verify password protection works correctly
- Check data persistence across app restarts
- Validate export/import functionality
- Test responsive design on various screen sizes

Remember to maintain the mobile-first approach and ensure all features work seamlessly with both touch gestures and desktop interactions.