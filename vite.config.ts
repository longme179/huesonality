import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Enforce Zero-Network privacy at browser level in production builds only
// (dev mode needs WebSocket HMR).
function strictZeroNetworkCsp(): Plugin {
  const cspMeta =
    `<meta http-equiv="Content-Security-Policy" ` +
    `content="default-src 'self'; base-uri 'self'; form-action 'none'; object-src 'none'; ` +
    `connect-src 'none'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:;" />`;

  return {
    name: 'strict-zero-network-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace('</head>', `    ${cspMeta}\n  </head>`);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), strictZeroNetworkCsp()],
});
