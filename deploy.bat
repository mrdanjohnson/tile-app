@echo off
REM Tile App Docker Deployment Script for Windows
REM This script builds and deploys the Tile App using Docker Compose

setlocal enabledelayedexpansion

echo 🚀 Starting Tile App Docker Deployment...

REM Check if Docker is running
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker is not running. Please start Docker and try again.
    exit /b 1
)

REM Check if Docker Compose is available
docker-compose --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Docker Compose is not installed. Please install Docker Compose and try again.
    exit /b 1
)

REM Set default action
set ACTION=%1
if "%ACTION%"=="" set ACTION=start

REM Parse command
if "%ACTION%"=="start" goto start_app
if "%ACTION%"=="stop" goto stop_app
if "%ACTION%"=="restart" goto restart_app
if "%ACTION%"=="rebuild" goto rebuild_app
if "%ACTION%"=="logs" goto show_logs
if "%ACTION%"=="status" goto show_status
if "%ACTION%"=="clean" goto clean_app
if "%ACTION%"=="backup" goto backup_app
if "%ACTION%"=="help" goto show_help
if "%ACTION%"=="--help" goto show_help
if "%ACTION%"=="-h" goto show_help

echo ❌ Unknown option: %ACTION%
echo.
goto show_help

:show_help
echo Usage: %0 [OPTION]
echo.
echo Options:
echo   start     Build and start the application (default)
echo   stop      Stop the application
echo   restart   Restart the application
echo   rebuild   Rebuild and restart the application
echo   logs      Show application logs
echo   status    Show service status
echo   clean     Stop and remove containers, networks, and volumes
echo   backup    Create a backup of application data
echo   help      Show this help message
echo.
echo Examples:
echo   %0 start    # Start the application
echo   %0 logs     # View logs
echo   %0 backup   # Create data backup
goto end

:start_app
echo 📦 Building and starting Tile App...
docker-compose up --build -d
if %errorlevel% neq 0 (
    echo ❌ Failed to start the application.
    exit /b 1
)

echo ⏳ Waiting for services to be ready...
timeout /t 10 /nobreak >nul

echo ✅ Tile App is running!
echo 🌐 Frontend: http://localhost
echo 🔧 Backend API: http://localhost:3001/api
echo 📊 View status: %0 status
echo 📝 View logs: %0 logs
goto end

:stop_app
echo 🛑 Stopping Tile App...
docker-compose down
echo ✅ Tile App stopped.
goto end

:restart_app
echo 🔄 Restarting Tile App...
docker-compose restart
echo ✅ Tile App restarted.
goto end

:rebuild_app
echo 🔨 Rebuilding Tile App...
docker-compose down
docker-compose build --no-cache
docker-compose up -d
echo ✅ Tile App rebuilt and started.
goto end

:show_logs
echo 📋 Showing Tile App logs (Press Ctrl+C to exit)...
docker-compose logs -f
goto end

:show_status
echo 📊 Tile App Service Status:
docker-compose ps
echo.
echo 🏥 Health Status:
docker-compose exec -T backend wget -qO- http://localhost:3001/api/health 2>nul
if %errorlevel% equ 0 (
    echo Backend: Healthy
) else (
    echo Backend: Unhealthy
)

docker-compose exec -T frontend wget -qO- http://localhost/ >nul 2>&1
if %errorlevel% equ 0 (
    echo Frontend: Healthy
) else (
    echo Frontend: Unhealthy
)
goto end

:clean_app
echo 🧹 Cleaning up Tile App (this will remove all data)...
set /p confirm="Are you sure? This will delete all application data! (y/N): "
if /i "%confirm%"=="y" (
    docker-compose down -v
    docker-compose rm -f
    echo ✅ Tile App cleaned up.
) else (
    echo ❌ Cleanup cancelled.
)
goto end

:backup_app
echo 💾 Creating backup of Tile App data...

REM Create backup directory
if not exist "backups" mkdir backups

REM Get current timestamp
for /f "tokens=2 delims==" %%a in ('wmic OS Get localdatetime /value') do set "dt=%%a"
set "TIMESTAMP=%dt:~0,8%-%dt:~8,6%"

REM Backup data volume
docker run --rm -v tile-app_backend_data:/data -v "%cd%/backups:/backup" alpine tar czf "/backup/data-backup-%TIMESTAMP%.tar.gz" -C /data .

REM Backup uploads volume
docker run --rm -v tile-app_backend_uploads:/uploads -v "%cd%/backups:/backup" alpine tar czf "/backup/uploads-backup-%TIMESTAMP%.tar.gz" -C /uploads .

echo ✅ Backup created:
echo    📁 Data: ./backups/data-backup-%TIMESTAMP%.tar.gz
echo    📁 Uploads: ./backups/uploads-backup-%TIMESTAMP%.tar.gz
goto end

:end
endlocal