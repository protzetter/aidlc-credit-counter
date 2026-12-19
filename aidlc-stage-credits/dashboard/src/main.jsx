import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

// The data comes from the page itself: one JSON block written by the `dashboard` command.
function readData() {
  try {
    return JSON.parse(document.getElementById('dashboard-data').textContent);
  } catch {
    return null;
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App data={readData()} />
  </StrictMode>,
);
