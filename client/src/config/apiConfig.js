// Central API Configuration Utility for SAP Enterprise Process Simulator
// Reads VITE_API_URL from environment variables (e.g. Vercel), defaulting to http://localhost:5001/api for local development

const getApiBase = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl) {
    // Ensure URL ends with /api
    const cleaned = envUrl.replace(/\/$/, '');
    return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
  }
  return 'http://localhost:5001/api';
};

export const API_BASE = getApiBase();
