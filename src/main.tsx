import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { OfflineProvider } from './context/OfflineContext';
import './styles/globals.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <OfflineProvider>
      <App />
    </OfflineProvider>
  </React.StrictMode>
);
