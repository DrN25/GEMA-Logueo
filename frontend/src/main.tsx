import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { applyStoredTheme } from './utils/theme'

applyStoredTheme();

// Bloqueo global de rueda del ratón sobre inputs para que el scroll jamás modifique valores
if (typeof window !== 'undefined') {
  const WHEEL_MUTABLE_INPUT_TYPES = new Set([
    'number',
    'range',
    'date',
    'datetime-local',
    'month',
    'time',
    'week',
  ]);
  window.addEventListener(
    'wheel',
    (e: WheelEvent) => {
      const target = e.target;
      if (target instanceof HTMLInputElement && WHEEL_MUTABLE_INPUT_TYPES.has(target.type)) {
        target.blur();
      }
      const active = document.activeElement;
      if (active instanceof HTMLInputElement && WHEEL_MUTABLE_INPUT_TYPES.has(active.type)) {
        active.blur();
      }
    },
    { capture: true, passive: true }
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
