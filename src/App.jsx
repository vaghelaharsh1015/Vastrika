import React, { useEffect, useRef, Suspense, lazy } from 'react';
import { Routes, Route, useLocation, Link } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import SearchBar from './components/SearchBar';
import QuickViewModal from './components/QuickViewModal';
import CheckoutModal from './components/CheckoutModal';
import AuthModal from './components/AuthModal';
import Toast from './components/Toast';
import { useAuth } from './context/AuthContext';

// Core Pages
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductPage from './pages/ProductPage';
import Cart from './pages/Cart';
import Wishlist from './pages/Wishlist';

// Lazy-loaded Pages for performance
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Admin = lazy(() => import('./pages/Admin'));
const Profile = lazy(() => import('./pages/Profile'));
const Orders = lazy(() => import('./pages/Orders'));

// Scroll to top on route change component
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

function App() {
  const { isAuthenticated, openLogin } = useAuth();
  const hasPromptedRef = useRef(false);

  // Prompt Login/Register strictly ONCE on initial website load
  useEffect(() => {
    if (!isAuthenticated && !hasPromptedRef.current) {
      hasPromptedRef.current = true;
      const timer = setTimeout(() => {
        openLogin();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <div className="app-container">
      <ScrollToTop />
      
      {/* Sticky Header */}
      <Navbar />

      {/* Main Routed Content */}
      <main style={{ flexGrow: 1 }}>
        <Suspense fallback={<div className="section-padding container" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/product/:id" element={<ProductPage />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/admin" element={<Admin />} />
            <Route
              path="*"
              element={
                <div className="section-padding container" style={{ textAlign: 'center', minHeight: '50vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <h2 style={{ fontSize: '2rem', color: 'var(--maroon-primary)', marginBottom: '10px' }}>Page Not Found</h2>
                  <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>The page you are looking for does not exist.</p>
                  <Link to="/" className="btn btn-primary">Return Home</Link>
                </div>
              }
            />
          </Routes>
        </Suspense>
      </main>

      {/* Global Footer */}
      <Footer />

      {/* Drawers, Modals & Alerts */}
      <CartDrawer />
      <SearchBar />
      <QuickViewModal />
      <CheckoutModal />
      <AuthModal />
      <Toast />
    </div>
  );
}

export default App;
