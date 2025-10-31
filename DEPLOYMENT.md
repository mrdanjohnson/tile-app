# Deployment Guide

## Local Development

The Tile Manager application runs perfectly in local development mode with both frontend and backend.

### Running Locally

1. **Install Dependencies**:
```bash
cd tile-app/backend && pnpm install
cd ../frontend/tile-app-frontend && pnpm install
```

2. **Development Mode** (Two terminals):

Terminal 1 - Backend:
```bash
cd tile-app/backend
pnpm start
```

Terminal 2 - Frontend:
```bash
cd tile-app/frontend/tile-app-frontend
pnpm dev
```

3. **Production Mode** (Single server):
```bash
# Build frontend
cd tile-app/frontend/tile-app-frontend
pnpm build

# Copy to dist folder
cp -r dist ../../dist

# Start production server
cd ../../backend
NODE_ENV=production node server.js
```

Access at: http://localhost:3001

## Static Deployment

The current deployment at https://8yk4oefigsyn.space.minimax.io serves only the frontend interface. 

**Note**: This static deployment is for demonstration purposes only. The application requires a backend server to function fully. All features including:
- Creating and editing tiles
- Category management
- Password protection
- Data persistence
- Image uploads

...require the Node.js backend to be running.

## Production Deployment Options

### Option 1: VPS/Cloud Server (Recommended)

Deploy both frontend and backend together on services like:
- DigitalOcean
- AWS EC2
- Google Cloud Platform
- Heroku
- Railway

Steps:
1. Clone the repository
2. Install dependencies
3. Build the frontend
4. Set NODE_ENV=production
5. Start the server
6. Configure reverse proxy (nginx) if needed

### Option 2: Separate Deployments

**Backend**:
- Deploy to Node.js hosting (Heroku, Railway, Render, etc.)
- Note the API URL

**Frontend**:
- Update `src/api.ts` with production API URL
- Build and deploy to static hosting (Vercel, Netlify, etc.)

### Option 3: Docker Container

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy backend
COPY backend ./backend
RUN cd backend && npm install

# Copy built frontend
COPY dist ./dist

EXPOSE 3001

CMD ["node", "backend/server.js"]
```

## Environment Variables

For production deployments, consider these environment variables:

```bash
NODE_ENV=production
PORT=3001
```

## Data Persistence

The application stores data in JSON files in the `backend/data/` directory. For production:

1. **Backup regularly**: Use the export feature in Settings
2. **Volume mounting**: If using Docker, mount the data directory
3. **Database upgrade**: For high-volume usage, consider migrating to a real database

## Security Considerations

For production deployments:

1. **HTTPS**: Always use HTTPS in production
2. **Environment variables**: Store sensitive data in env vars
3. **Rate limiting**: Add rate limiting middleware
4. **CORS**: Configure CORS properly for your domain
5. **Password strength**: Implement password strength requirements
6. **Regular backups**: Automate data exports
