// Configuration for API endpoints that adapts to different environments
export const getApiConfig = () => {
  const isProduction = import.meta.env.PROD || import.meta.env.VITE_PRODUCTION === 'true';
  const currentHost = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  
  // Allow environment variable overrides
  const envApiUrl = import.meta.env.VITE_API_URL;
  const envAssetsUrl = import.meta.env.VITE_ASSETS_URL;
  
  return {
    // API base URL for axios requests
    // In production (containerized), nginx proxies /api to backend
    // In development, connect directly to backend on port 3001
    apiBase: envApiUrl || (isProduction ? '/api' : `http://${currentHost}:3001/api`),
    
    // Base URL for static assets (images, uploads)
    // In production (containerized), nginx proxies /uploads to backend
    // In development, connect directly to backend on port 3001
    assetsBase: envAssetsUrl || (isProduction ? '' : `http://${currentHost}:3001`),
    
    // Backend port (useful for documentation)
    backendPort: 3001,
    
    // Frontend port (useful for documentation)  
    frontendPort: 3000,
    
    // Current environment info
    isProduction,
    currentHost,
  };
};

// Export individual values for convenience
export const { apiBase, assetsBase, isProduction, currentHost } = getApiConfig();