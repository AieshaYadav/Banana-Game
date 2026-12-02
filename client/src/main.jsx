// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
// THIRD-PARTY SOFTWARE USED (referenced as required by the CIS046-3 brief):
//   react, react-dom, react-router-dom (UI + routing), framer-motion (animations), vite (build tool) (npm, MIT licence)
//   Google Fonts: Bricolage Grotesque, Figtree, and JetBrains Mono (SIL Open Font Licence)
//   Banana API by Marc Conrad (https://marcconrad.com/uob/banana/doc.php), accessed through our own server
import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './auth.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
