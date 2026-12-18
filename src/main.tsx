import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';

async function enableMocking() {
  const { worker } = await import('./api/browser');
  await worker.start({
    onUnhandledRequest: 'bypass',
    serviceWorker: { url: '/mockServiceWorker.js' },
  });
}

enableMocking().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
});
