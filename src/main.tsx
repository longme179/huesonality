import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Locally bundled fonts (latin + vietnamese subsets only -> 0 external network requests)
import '@fontsource/shantell-sans/latin-500.css';
import '@fontsource/shantell-sans/vietnamese-500.css';
import '@fontsource/shantell-sans/latin-700.css';
import '@fontsource/shantell-sans/vietnamese-700.css';

import '@fontsource/playpen-sans/latin-400.css';
import '@fontsource/playpen-sans/vietnamese-400.css';
import '@fontsource/playpen-sans/latin-500.css';
import '@fontsource/playpen-sans/vietnamese-500.css';
import '@fontsource/playpen-sans/latin-600.css';
import '@fontsource/playpen-sans/vietnamese-600.css';
import '@fontsource/playpen-sans/latin-700.css';
import '@fontsource/playpen-sans/vietnamese-700.css';

import './styles/tokens.css';
import './styles/global.css';
import './styles/animations.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
