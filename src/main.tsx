import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Clear any legacy PWA Service Worker & old caches that could serve stale assets
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((regs) => {
      regs.forEach((reg) => {
        reg.unregister().catch(() => {});
      });
    })
    .catch(() => {});
}
if (typeof window !== 'undefined' && 'caches' in window) {
  caches
    .keys()
    .then((keys) => {
      keys
        .filter((k) => k.startsWith('hospital-complaints-pwa'))
        .forEach((k) => {
          caches.delete(k).catch(() => {});
        });
    })
    .catch(() => {});
}

createRoot(document.getElementById('root')!).render(<App />);
