import React from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './bones/registry.js'
import App from './App.jsx'
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from "@vercel/speed-insights/react"

// Pre-warm backend (helps wake Render free-tier instances before dashboard requests)
if (import.meta.env.VITE_API_URL) {
  fetch(`${import.meta.env.VITE_API_URL}/health`).catch(() => {});
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <Analytics />
    <SpeedInsights />
  </React.StrictMode>,
)

// Automatically reload the page when a new version of the app is available and the service worker is updated
if ('serviceWorker' in navigator) {
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });
}
