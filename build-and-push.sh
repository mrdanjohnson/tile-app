#!/bin/bash

# Build and Push to Docker Hub Script
# Run this script to build and push images to Docker Hub

set -e

# Configuration
DOCKER_USER="mrdanjohnson"
VERSION="1.0.0"
LATEST_TAG="latest"

echo "🚀 Building and pushing Tile Manager to Docker Hub..."

# Login to Docker Hub (if not already logged in)
echo "🔑 Checking Docker Hub login..."
if ! docker info | grep -q "Username"; then
    echo "Please login to Docker Hub first:"
    docker login
fi

# Build and push backend
echo "📦 Building backend image..."
cd backend
docker build -t ${DOCKER_USER}/tile-app-backend:${VERSION} .
docker tag ${DOCKER_USER}/tile-app-backend:${VERSION} ${DOCKER_USER}/tile-app-backend:${LATEST_TAG}

echo "⬆️  Pushing backend image..."
docker push ${DOCKER_USER}/tile-app-backend:${VERSION}
docker push ${DOCKER_USER}/tile-app-backend:${LATEST_TAG}

# Build and push frontend
echo "📦 Building frontend image..."
cd ../frontend/tile-app-frontend
docker build -t ${DOCKER_USER}/tile-app-frontend:${VERSION} .
docker tag ${DOCKER_USER}/tile-app-frontend:${VERSION} ${DOCKER_USER}/tile-app-frontend:${LATEST_TAG}

echo "⬆️  Pushing frontend image..."
docker push ${DOCKER_USER}/tile-app-frontend:${VERSION}
docker push ${DOCKER_USER}/tile-app-frontend:${LATEST_TAG}

cd ../..

echo "✅ Successfully built and pushed all images!"
echo "🔗 Backend: ${DOCKER_USER}/tile-app-backend:${LATEST_TAG}"  
echo "🔗 Frontend: ${DOCKER_USER}/tile-app-frontend:${LATEST_TAG}"
echo ""
echo "📋 To use the images:"
echo "   docker-compose up -d"
echo ""
echo "🏠 For CasaOS:"
echo "   Use docker-compose.casaos.yml"