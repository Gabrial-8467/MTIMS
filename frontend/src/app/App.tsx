import { AppProviders } from './providers/AppProviders';
import { AppRouter } from './router';
import { ToastContainer } from '../components/ui/ToastContainer';

export function App() {
  return (
    <AppProviders>
      <AppRouter />
      <ToastContainer />
    </AppProviders>
  );
}
