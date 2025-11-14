# Docker Deployment Guide

This guide explains how to deploy the Tile App using Docker and Docker Compose.

## Prerequisites

- Docker Engine 20.10.0 or later
- Docker Compose 2.0.0 or later
- At least 2GB of available RAM
- At least 1GB of available disk space

## Quick Start

1. **Clone the repository and navigate to the project directory:**
   ```bash
   git clone <your-repo-url>
   cd tile-app
   ```

2. **Build and start the application:**
   ```bash
   docker-compose up --build -d
   ```

3. **Access the application:**
   - Frontend: http://localhost
   - Backend API: http://localhost:3001/api

## Docker Architecture

The application consists of two main services:

### Backend Service
- **Container**: `tile-app-backend`
- **Port**: 3001
- **Technology**: Node.js + Express
- **Data Storage**: JSON files with Docker volumes
- **Health Check**: GET `/api/tiles`

### Frontend Service
- **Container**: `tile-app-frontend`
- **Port**: 80
- **Technology**: React + Vite + Nginx
- **Proxy**: API requests forwarded to backend
- **Health Check**: GET `/`

## Environment Variables

You can customize the deployment using environment variables:

```bash
# docker-compose.override.yml
version: '3.8'
services:
  backend:
    environment:
      - NODE_ENV=production
      - PORT=3001
      - API_RATE_LIMIT=100
  
  frontend:
    environment:
      - VITE_API_URL=/api
      - VITE_ASSETS_URL=
```

## Production Deployment Commands

### Build and Deploy
```bash
# Build and start in detached mode
docker-compose up --build -d

# View logs
docker-compose logs -f

# Stop the application
docker-compose down

# Stop and remove volumes (WARNING: This will delete all data)
docker-compose down -v
```

### Individual Service Management
```bash
# Rebuild just the backend
docker-compose build backend
docker-compose up -d backend

# Rebuild just the frontend
docker-compose build frontend
docker-compose up -d frontend

# Scale services (if needed)
docker-compose up -d --scale backend=2
```

### Maintenance Commands
```bash
# View service status
docker-compose ps

# Check health status
docker-compose exec backend wget -qO- http://localhost:3001/api/health

# Access backend container shell
docker-compose exec backend sh

# Access frontend container shell
docker-compose exec frontend sh

# View resource usage
docker stats
```

## Data Persistence

The application uses Docker volumes to persist data:

- **`backend_data`**: Stores JSON data files (tiles, categories, settings)
- **`backend_uploads`**: Stores uploaded images and files

### Backup Data
```bash
# Create backup directory
mkdir -p ./backups

# Backup data volume
docker run --rm -v tile-app_backend_data:/data -v $(pwd)/backups:/backup alpine tar czf /backup/data-backup-$(date +%Y%m%d-%H%M%S).tar.gz -C /data .

# Backup uploads volume
docker run --rm -v tile-app_backend_uploads:/uploads -v $(pwd)/backups:/backup alpine tar czf /backup/uploads-backup-$(date +%Y%m%d-%H%M%S).tar.gz -C /uploads .
```

### Restore Data
```bash
# Restore data volume (replace BACKUP_FILE with your backup file)
docker run --rm -v tile-app_backend_data:/data -v $(pwd)/backups:/backup alpine tar xzf /backup/BACKUP_FILE -C /data

# Restore uploads volume
docker run --rm -v tile-app_backend_uploads:/uploads -v $(pwd)/backups:/backup alpine tar xzf /backup/BACKUP_FILE -C /uploads

# Restart services
docker-compose restart
```

## Security Considerations

1. **Production Environment**: Set `NODE_ENV=production`
2. **Secrets Management**: Use Docker secrets for sensitive data
3. **Network Security**: The containers communicate via internal Docker network
4. **File Permissions**: Volumes are created with appropriate permissions
5. **Health Checks**: Both services have health checks configured

## Troubleshooting

### Common Issues

**1. Port Already in Use**
```bash
# Check what's using the port
netstat -tulpn | grep :80
netstat -tulpn | grep :3001

# Stop existing services
docker-compose down
```

**2. Build Failures**
```bash
# Clean build with no cache
docker-compose build --no-cache

# Clean up Docker system
docker system prune -f
```

**3. Permission Issues**
```bash
# Fix volume permissions (Linux/Mac)
sudo chown -R $USER:$USER ./data ./uploads
```

**4. Memory Issues**
```bash
# Check Docker resource limits
docker system df
docker stats

# Increase Docker memory limit in Docker Desktop
```

### Logs and Debugging
```bash
# View all logs
docker-compose logs

# Follow logs for specific service
docker-compose logs -f backend
docker-compose logs -f frontend

# View last 50 lines
docker-compose logs --tail=50
```

## Performance Optimization

### Production Settings
- Enable gzip compression (already configured in nginx)
- Use production builds for frontend
- Implement proper caching headers
- Monitor resource usage

### Scaling Options
```bash
# Use multiple backend replicas with load balancer
docker-compose up -d --scale backend=3

# Use external database for better performance
# (Requires modification to use PostgreSQL/MongoDB)
```

## CI/CD Integration

Example GitHub Actions workflow:
```yaml
name: Deploy to Production
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy with Docker Compose
        run: |
          docker-compose down
          docker-compose up --build -d
          docker-compose ps
```

## Support

For issues related to Docker deployment:
1. Check the logs: `docker-compose logs`
2. Verify health status: `docker-compose ps`
3. Test individual services: `docker-compose exec backend wget -qO- http://localhost:3001/api/health`

For application-specific issues, refer to the main README.md file.