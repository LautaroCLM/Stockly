import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from './components/shared/ErrorBoundary';
import { applyTheme, getInitialTheme } from './lib/theme';
import { applyLiteMode } from './lib/liteMode';
import { installClickSounds } from './lib/sounds/clickSounds';
import { installBackground } from './lib/background/applyBackground';
import { applyUiScale } from './lib/uiScale/uiScale';
import { installSelectNumberOnFocus } from './lib/numberInput/selectNumberOnFocus';
import { initErrorReporting } from './lib/monitoring/errorReporting';
import './index.css';
import './styles/ultraGlass.css';
import './styles/headerFloat.css';
import './styles/ticketPrint.css';

// Se aplica antes de renderizar para que no parpadee el tema equivocado.
applyTheme(getInitialTheme());
// Modo liviano (equipos justos de recursos o elegido por la persona), también antes de dibujar
applyLiteMode();
// Sonidos suaves al presionar (solo suenan en modo ultra y con los sonidos encendidos)
installClickSounds();
// Fondo con imagen del modo ultra (de fábrica o propio, guardado en este equipo)
installBackground();
// Tamaño de la interfaz elegido en este equipo (antes de dibujar, para que no salte)
applyUiScale();
installSelectNumberOnFocus();

// Alertas de errores (solo en producción y con clave de Sentry)
initErrorReporting();

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('No se encontró el elemento raíz con id "root".');
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <ErrorBoundary scope="app">
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
