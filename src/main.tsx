import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { App } from './app/App';
import './style.css';
import { applyStorageNamespace } from './core/storage/namespace';

// Staging and the live app share an origin, so the test build keeps its own att.* keys.
applyStorageNamespace();

createRoot(document.getElementById('root')!).render(<HashRouter><App /></HashRouter>);
