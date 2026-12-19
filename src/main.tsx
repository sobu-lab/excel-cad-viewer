import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

function render() {
  const rootEl = document.getElementById('root');
  if (!rootEl) return;
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

// In Excel, wait for Office.onReady; in a plain browser, render immediately.
// Office.js defines `Office` even outside a host, so guard with a timeout
// fallback in case onReady never fires in browser preview.
let rendered = false;
const renderOnce = () => {
  if (!rendered) {
    rendered = true;
    render();
  }
};

if (typeof Office !== 'undefined' && Office.onReady) {
  Office.onReady(() => renderOnce());
  setTimeout(renderOnce, 1500);
} else {
  renderOnce();
}
