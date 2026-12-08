import { CheckCircle2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import HeroSection from '../components/HeroSection';
import TrustStrip from '../components/TrustStrip';
import DepartmentShowcase from '../components/DepartmentShowcase';
import CatalogSection from '../components/CatalogSection';
import EditorialAndReviews from '../components/EditorialAndReviews';
import ProductModal from '../components/ProductModal';
import CartDrawer from '../components/CartDrawer';
import WishlistDrawer from '../components/WishlistDrawer';
import CheckoutModal from '../components/CheckoutModal';
import OrdersModal from '../components/OrdersModal';
import AuthModal from '../components/AuthModal';
import Footer from '../components/Footer';
import { useStore } from '../context/StoreContext';

export default function StorefrontPage() {
  const { toast } = useStore();

  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <TrustStrip />
        <DepartmentShowcase />
        <CatalogSection />
        <EditorialAndReviews />
      </main>
      <Footer />

      <ProductModal />
      <CartDrawer />
      <WishlistDrawer />
      <CheckoutModal />
      <OrdersModal />
      <AuthModal />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={17} color="#6ee7b7" />
          <span>{toast.message}</span>
        </div>
      )}
    </>
  );
}
