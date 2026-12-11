import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Desktop only: native dialogs leave inputs unable to receive focus, so refocus the window after each one.
const desktop = (window as unknown as { procureflow?: { refocus?: () => void } }).procureflow;
if (desktop?.refocus) {
  const nativeAlert = window.alert.bind(window);
  const nativeConfirm = window.confirm.bind(window);
  const nativePrompt = window.prompt.bind(window);
  window.alert = (message?: unknown) => { nativeAlert(message); desktop.refocus!(); };
  window.confirm = (message?: string) => { const ok = nativeConfirm(message); desktop.refocus!(); return ok; };
  window.prompt = (message?: string, value?: string) => { const res = nativePrompt(message, value); desktop.refocus!(); return res; };
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);