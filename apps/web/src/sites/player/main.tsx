import { renderSite } from '@/shared/bootstrap';
import { App } from './App';
import { LoginPromptProvider } from './components/LoginPrompt';
import './player.css';

renderSite(
  <LoginPromptProvider>
    <App />
  </LoginPromptProvider>,
  '/',
);
