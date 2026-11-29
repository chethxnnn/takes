import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/source-serif-4/opsz.css';
import '@fontsource-variable/source-serif-4/opsz-italic.css';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource/courier-prime/400.css';
import '@fontsource/courier-prime/700.css';
import '@fontsource/noto-serif-devanagari/400.css';
import './styles/base.css';
import './styles/app.css';
import './styles/scenes.css';
import './styles/read.css';
import './styles/admin.css';
import './styles/cinema.css';
import './styles/formats.css';
import './styles/extras.css';
import App from './App';
import { installCursors } from './lib/cursors';

installCursors();
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
