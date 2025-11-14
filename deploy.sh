#!/bin/bash

# Tile App Docker Deployment Script
# This script builds and deploys the Tile App using Docker Compose

set -e  # Exit on any error

echo "🚀 Starting Tile App Docker Deployment..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

# Check if Docker Compose is available
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose and try again."
    exit 1
fi

# Function to show help
show_help() {
    echo "Usage: $0 [OPTION]"
    echo ""
    echo "Options:"
    echo "  start     Build and start the application (default)"
    echo "  stop      Stop the application"
    echo "  restart   Restart the application"
    echo "  rebuild   Rebuild and restart the application"
    echo "  logs      Show application logs"
    echo "  status    Show service status"
    echo "  clean     Stop and remove containers, networks, and volumes"
    echo "  backup    Create a backup of application data"
    echo "  help      Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 start    # Start the application"
    echo "  $0 logs     # View logs"
    echo "  $0 backup   # Create data backup"
}

# Function to start the application
start_app() {
    echo "📦 Building and starting Tile App..."
    docker-compose up --build -d
    
    echo "⏳ Waiting for services to be healthy..."
    timeout 120 bash -c 'until docker-compose ps | grep -q "healthy"; do sleep 2; done' || {
        echo "⚠️  Services may not be fully healthy yet. Check logs with: $0 logs"
    }
    
    echo "✅ Tile App is running!"
    echo "🌐 Frontend: http://localhost"
    echo "🔧 Backend API: http://localhost:3001/api"
    echo "📊 View status: $0 status"
    echo "📝 View logs: $0 logs"
}

# Function to stop the application
stop_app() {
    echo "🛑 Stopping Tile App..."
    docker-compose down
    echo "✅ Tile App stopped."
}

# Function to restart the application
restart_app() {
    echo "🔄 Restarting Tile App..."
    docker-compose restart
    echo "✅ Tile App restarted."
}

# Function to rebuild and restart
rebuild_app() {
    echo "🔨 Rebuilding Tile App..."
    docker-compose down
    docker-compose build --no-cache
    docker-compose up -d
    echo "✅ Tile App rebuilt and started."
}

# Function to show logs
show_logs() {
    echo "📋 Showing Tile App logs (Press Ctrl+C to exit)..."
    docker-compose logs -f
}

# Function to show status
show_status() {
    echo "📊 Tile App Service Status:"
    docker-compose ps
    echo ""
    echo "🏥 Health Checks:"
    docker-compose exec -T backend wget -qO- http://localhost:3001/api/health 2>/dev/null || echo "Backend health check failed"
    docker-compose exec -T frontend wget -qO- http://localhost/ >/dev/null 2>&1 && echo "Frontend: Healthy" || echo "Frontend: Unhealthy"
}

# Function to clean up
clean_app() {
    echo "🧹 Cleaning up Tile App (this will remove all data)..."
    read -p "Are you sure? This will delete all application data! (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        docker-compose down -v
        docker-compose rm -f
        echo "✅ Tile App cleaned up."
    else
        echo "❌ Cleanup cancelled."
    fi
}

# Function to backup data
backup_app() {
    echo "💾 Creating backup of Tile App data..."
    
    # Create backup directory
    mkdir -p ./backups
    
    # Get current timestamp
    TIMESTAMP=$(date +%Y%m%d-%H%M%S)
    
    # Backup data volume
    docker run --rm \
        -v tile-app_backend_data:/data \
        -v "$(pwd)/backups:/backup" \
        alpine tar czf "/backup/data-backup-${TIMESTAMP}.tar.gz" -C /data .
    
    # Backup uploads volume
    docker run --rm \
        -v tile-app_backend_uploads:/uploads \
        -v "$(pwd)/backups:/backup" \
        alpine tar czf "/backup/uploads-backup-${TIMESTAMP}.tar.gz" -C /uploads .
    
    echo "✅ Backup created:"
    echo "   📁 Data: ./backups/data-backup-${TIMESTAMP}.tar.gz"
    echo "   📁 Uploads: ./backups/uploads-backup-${TIMESTAMP}.tar.gz"
}

# Parse command line arguments
case "${1:-start}" in
    start)
        start_app
        ;;
    stop)
        stop_app
        ;;
    restart)
        restart_app
        ;;
    rebuild)
        rebuild_app
        ;;
    logs)
        show_logs
        ;;
    status)
        show_status
        ;;
    clean)
        clean_app
        ;;
    backup)
        backup_app
        ;;
    help|--help|-h)
        show_help
        ;;
    *)
        echo "❌ Unknown option: $1"
        echo ""
        show_help
        exit 1
        ;;
esac