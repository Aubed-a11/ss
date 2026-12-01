import React, { Suspense, lazy } from 'react';
import { Toaster } from 'react-hot-toast';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { ScrollToTop, ThemeProvider } from './components/ui';

import LandingPage from './pages/LandingPage';
import CataloguePage from './pages/CataloguePage';
import ProductPage from './pages/ProductPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import LoginPage from './pages/LoginPage';
import OrdersPage from './pages/OrdersPage';
import OrderTrackingPage from './pages/OrderTrackingPage';
import OrangeMoneyConfirmPage from './pages/OrangeMoneyConfirmPage';
// L'administration est chargée à part : la boutique reste légère.
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
import { ADMIN_URL, IS_ADMIN_HOST, IS_PUBLIC_SHOP_HOST } from './config';

function PrivateRoute({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  return user ? children : <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
}

function AdminRoute({ children }) {
  const { user, isAdmin } = useAuth();
  if (IS_PUBLIC_SHOP_HOST) { window.location.replace(ADMIN_URL); return null; }
  if (!user || !isAdmin) return <Navigate to={IS_ADMIN_HOST ? '/login' : '/login?next=/admin'} replace />;
  return children;
}

// Sur admin.ssparfurmerie.com, seule l'administration est servie, à la racine.
function AdminApp() {
  return (
    <Routes>
      <Route path="/login" element={<AdminLogin />} />
      <Route path="/" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
      <Route path="/produits" element={<AdminRoute><AdminProducts /></AdminRoute>} />
      <Route path="/commandes" element={<AdminRoute><AdminOrders /></AdminRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function ShopLayout({ footer = true }) {
  return (
    <>
      <Navbar />
      <main><Outlet /></main>
      {footer && <Footer />}
    </>
  );
}

function NotFound() {
  return (
    <div className="container page" style={{ textAlign: 'center', paddingTop: 120 }}>
      <h1 className="display h1">Page <em>introuvable</em></h1>
      <p className="lead" style={{ margin: '20px auto 40px' }}>Le lien que vous avez suivi n'existe plus.</p>
      <Link to="/" className="btn btn-dark">Retour à l'accueil</Link>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Toaster
            position="bottom-center"
            toastOptions={{
              className: 'toast',
              duration: 3000,
              style: { background: '#24102F', color: '#F6EEF9', borderRadius: 999, padding: '12px 22px' },
              success: { iconTheme: { primary: '#C7A4EC', secondary: '#24102F' } },
            }}
          />
          <Suspense fallback={<div className="admin-login" />}>
          {IS_ADMIN_HOST ? <AdminApp /> : (
          <Routes>
            <Route element={<ShopLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/catalogue" element={<CataloguePage />} />
              <Route path="/produit/:id" element={<ProductPage />} />
              <Route path="/panier" element={<CartPage />} />
              <Route path="/suivi-commandes" element={<OrderTrackingPage />} />
              <Route path="/checkout" element={<PrivateRoute><CheckoutPage /></PrivateRoute>} />
              <Route path="/mes-commandes" element={<PrivateRoute><OrdersPage /></PrivateRoute>} />
              <Route path="/paiement-orange-money" element={<PrivateRoute><OrangeMoneyConfirmPage /></PrivateRoute>} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route element={<ShopLayout footer={false} />}>
              <Route path="/login" element={<LoginPage />} />
            </Route>
            <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="/admin/produits" element={<AdminRoute><AdminProducts /></AdminRoute>} />
            <Route path="/admin/commandes" element={<AdminRoute><AdminOrders /></AdminRoute>} />
          </Routes>
          )}
          </Suspense>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
    </ThemeProvider>
  );
}
