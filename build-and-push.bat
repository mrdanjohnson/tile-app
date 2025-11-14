@echo off
REM Build and Push to Docker Hub Script for Windows
REM Run this script to build and push images to Docker Hub

echo 🚀 Building and pushing Tile Manager to Docker Hub...

REM Configuration
set DOCKER_USER=mrdanjohnson
set VERSION=1.0.0
set LATEST_TAG=latest

REM Check Docker login
echo 🔑 Checking Docker Hub login...
docker info | findstr "Username" >nul
if %errorlevel% neq 0 (
    echo Please login to Docker Hub first:
    docker login
    if %errorlevel% neq 0 (
        echo ❌ Docker login failed. Exiting.
        exit /b 1
    )
)

REM Build and push backend
echo 📦 Building backend image...
cd backend
docker build -t %DOCKER_USER%/tile-app-backend:%VERSION% .
if %errorlevel% neq 0 (
    echo ❌ Backend build failed. Exiting.
    exit /b 1
)

docker tag %DOCKER_USER%/tile-app-backend:%VERSION% %DOCKER_USER%/tile-app-backend:%LATEST_TAG%

echo ⬆️  Pushing backend image...
docker push %DOCKER_USER%/tile-app-backend:%VERSION%
docker push %DOCKER_USER%/tile-app-backend:%LATEST_TAG%

REM Build and push frontend  
echo 📦 Building frontend image...
cd ..\frontend\tile-app-frontend
docker build -t %DOCKER_USER%/tile-app-frontend:%VERSION% .
if %errorlevel% neq 0 (
    echo ❌ Frontend build failed. Exiting.
    exit /b 1
)

docker tag %DOCKER_USER%/tile-app-frontend:%VERSION% %DOCKER_USER%/tile-app-frontend:%LATEST_TAG%

echo ⬆️  Pushing frontend image...
docker push %DOCKER_USER%/tile-app-frontend:%VERSION%
docker push %DOCKER_USER%/tile-app-frontend:%LATEST_TAG%

cd ..\..

echo ✅ Successfully built and pushed all images!
echo 🔗 Backend: %DOCKER_USER%/tile-app-backend:%LATEST_TAG%
echo 🔗 Frontend: %DOCKER_USER%/tile-app-frontend:%LATEST_TAG%
echo.
echo 📋 To use the images:
echo    docker-compose up -d
echo.
echo 🏠 For CasaOS:
echo    Use docker-compose.casaos.yml