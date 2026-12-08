import { StoreProvider } from './context/StoreContext';
import StorefrontPage from './pages/StorefrontPage';

export default function App() {
  return (
    <StoreProvider>
      <StorefrontPage />
    </StoreProvider>
  );
}
