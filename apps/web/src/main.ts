import './styles/main.css';
import { fetchApiInfo, fetchHealth } from './services/api';

const apiStatus = document.querySelector<HTMLParagraphElement>('#api-status');
const healthStatus = document.querySelector<HTMLParagraphElement>('#health-status');

function setStatus(element: HTMLParagraphElement | null, message: string, state: 'ok' | 'error') {
  if (!element) {
    return;
  }
  element.textContent = message;
  element.dataset.state = state;
}

async function refreshStatus(): Promise<void> {
  try {
    const [info, health] = await Promise.all([fetchApiInfo(), fetchHealth()]);
    setStatus(apiStatus, `API connected: ${info.name} (v${info.version}).`, 'ok');
    setStatus(
      healthStatus,
      health.status === 'ok' ? 'API health: ready.' : 'API health: unavailable.',
      health.status === 'ok' ? 'ok' : 'error',
    );
  } catch {
    const message =
      'Unable to reach the API. Start the backend (npm run dev:api) and reload this page.';
    setStatus(apiStatus, message, 'error');
    setStatus(healthStatus, 'API health: not verified.', 'error');
  }
}

void refreshStatus();
