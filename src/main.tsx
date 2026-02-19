import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { seedDatabase } from './db/seed';
import './index.css';

// Seed database on first launch
seedDatabase().catch((err) => {
  console.error('Failed to seed database:', err);
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
