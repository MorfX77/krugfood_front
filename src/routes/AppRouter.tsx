import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import { ProtectedRoute } from '../components/ProtectedRoute';
import { Layout as AdminLayout } from '../components/Layout';

// Провайдеры
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { FeedbackProvider } from '../components/shared/feedback/FeedbackProvider';

// Layout клиентской части
import { Layout as ClientLayout } from '../components/Index/Layout/Layout';

// Клиентская авторизация
const ClientLogin = lazy(() => import('../components/Auth/Login'));
const ClientRegister = lazy(() => import('../components/Auth/Register'));

// =====================================================
// КЛИЕНТСКИЕ СТРАНИЦЫ: Пользователь
// =====================================================

const ClientHomePage = lazy(() =>
  import('../pages/Index/Index').then((m) => ({ default: m.HomePage }))
);

const ClientProfilePage = lazy(() => import('../pages/Account/Account'));
const ClientReviewsPage = lazy(() => import('../pages/Reviews/Reviews'));
const ClientAboutPage = lazy(() => import('../pages/About/About'));
const ClientOrderHistoryPage = lazy(() => import('../pages/OrderHistory/OrderHistory'));
const ClientProductPage = lazy(() => import('../pages/ProductPage/ProductPage'));

// =====================================================
// ОТДЕЛЬНЫЕ ЗОНЫ
// =====================================================

const CookPage = lazy(() =>
  import('../pages/Cook/CookPage').then((m: any) => ({ default: m.CookPage ?? m.default }))
);

const CourierPage = lazy(() =>
  import('../pages/Courier/CourierPage').then((m) => ({ default: m.CourierPage }))
);

// =====================================================
// АДМИНСКИЕ СТРАНИЦЫ
// =====================================================

const AuthPage = lazy(() =>
  import('../pages/Auth/AuthPage').then((m) => ({ default: m.AuthPage }))
);

const AdminHomePage = lazy(() =>
  import('../pages/Home/HomePage').then((m) => ({ default: m.HomePage }))
);

const ProductsPage = lazy(() =>
  import('../pages/Products/ProductsPage').then((m) => ({ default: m.ProductsPage }))
);

const UsersPage = lazy(() =>
  import('../pages/Users/UsersPage').then((m) => ({ default: m.UsersPage }))
);

const PromosPage = lazy(() =>
  import('../pages/Promos/PromosPage').then((m) => ({ default: m.PromosPage }))
);

const StatsPage = lazy(() =>
  import('../pages/Stats/StatsPage').then((m) => ({ default: m.StatsPage }))
);

const ShiftsPage = lazy(() =>
  import('../pages/Shifts/ShiftsPage').then((m) => ({ default: m.ShiftsPage }))
);

const ProvidersPage = lazy(() =>
  import('../pages/Providers/ProvidersPage').then((m) => ({ default: m.ProvidersPage }))
);

const MessagesPage = lazy(() =>
  import('../pages/Messages/MessagesPage').then((m) => ({ default: m.MessagesPage }))
);

const AdminOrdersPage = lazy(() =>
  import('../pages/Orders/OrdersPage').then((m) => ({ default: m.OrdersPage }))
);

const StoragePage = lazy(() =>
  import('../pages/Storages/StoragePage').then((m) => ({ default: m.StoragePage }))
);

const NotFoundPage = lazy(() =>
  import('../pages/NotFound/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const SiteSettingsPage = lazy(() =>
  import('../pages/Admin/SiteSettingsPage').then((m) => ({ default: m.SiteSettingsPage }))
);

// =====================================================
// CSS клиентской части
// =====================================================

import '../styles/GlobalStyles.css';

import '../pages/About/About.css';
import '../pages/Account/Account.css';
import '../pages/Index/Index.css';
import '../pages/OrderHistory/OrderHistory.css';
import '../pages/ProductPage/ProductPage.css';
import '../pages/Reviews/Reviews.css';
import '../pages/Cook/CookPage.css';

import '../components/Index/Footer/Footer.css';
import '../components/Index/Header/Header.css';
import '../components/Index/Products/ProductCard.css';
import '../components/Index/Cart/CartModal.css';

type AppRole = string;

interface RouteConfig {
  path: string;
  element: React.ReactNode;
  roles?: AppRole[];
}

const adminRoutes: RouteConfig[] = [
  { path: '/admin', element: <AdminHomePage />, roles: ['Администратор'] },
  { path: '/admin/products', element: <ProductsPage />, roles: ['Администратор'] },
  { path: '/admin/orders', element: <AdminOrdersPage />, roles: ['Администратор'] },
  { path: '/admin/users', element: <UsersPage />, roles: ['Администратор'] },
  { path: '/admin/promos', element: <PromosPage />, roles: ['Администратор'] },
  { path: '/admin/stats', element: <StatsPage />, roles: ['Администратор'] },
  { path: '/admin/shifts', element: <ShiftsPage />, roles: ['Администратор'] },
  { path: '/admin/providers', element: <ProvidersPage />, roles: ['Администратор'] },
  { path: '/admin/storage', element: <StoragePage />, roles: ['Администратор'] },
  { path: '/admin/messages', element: <MessagesPage />, roles: ['Администратор'] },
  { path: '/admin/settings', element: <SiteSettingsPage />, roles: ['Администратор'] },
];

const Fallback = () => (
  <div className="loading-center">
    Загрузка...
  </div>
);

const ClientLayoutRoute = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="client-app">
      <ClientLayout>{children}</ClientLayout>
    </div>
  );
};

export const AppRouter: React.FC = () => {
  return (
    <FeedbackProvider>
      <AuthProvider>
        <CartProvider>
          <Suspense fallback={<Fallback />}>
            <Routes>
              {/* Клиент */}
              <Route
                path="/"
                element={
                  <ClientLayoutRoute>
                    <ClientHomePage />
                  </ClientLayoutRoute>
                }
              />
              <Route path="/reviews" element={<ClientReviewsPage />} />
              <Route path="/about" element={<ClientAboutPage />} />
              <Route path="/profile" element={<ClientProfilePage />} />
              <Route path="/orders" element={<ClientOrderHistoryPage />} />
              <Route path="/product/:id" element={<ClientProductPage />} />
              <Route path="/login" element={<ClientLogin />} />
              <Route path="/register" element={<ClientRegister />} />

              {/* staff auth */}
              <Route path="/auth" element={<AuthPage />} />

              {/* Админка */}
              <Route
                element={
                  <ProtectedRoute roles={['Администратор']}>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                {adminRoutes.map(({ path, element }) => (
                  <Route key={path} path={path} element={element} />
                ))}
              </Route>

              {/* Повар — тоже через Layout, чтобы sidebar показывался */}
              <Route
                element={
                  <ProtectedRoute roles={['Повар']}>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/cook" element={<CookPage />} />
                <Route path="/cook/orders" element={<CookPage />} />
              </Route>

              {/* Курьер отдельно */}
              <Route
                path="/courier"
                element={
                  <ProtectedRoute roles={['Курьер']}>
                    <CourierPage />
                  </ProtectedRoute>
                }
              />

              {/* Старые редиректы */}
              <Route path="/products" element={<Navigate to="/admin/products" replace />} />
              <Route path="/users" element={<Navigate to="/admin/users" replace />} />
              <Route path="/promos" element={<Navigate to="/admin/promos" replace />} />
              <Route path="/stats" element={<Navigate to="/admin/stats" replace />} />
              <Route path="/shifts" element={<Navigate to="/admin/shifts" replace />} />
              <Route path="/providers" element={<Navigate to="/admin/providers" replace />} />
              <Route path="/messages" element={<Navigate to="/admin/messages" replace />} />
              <Route path="/storage" element={<Navigate to="/admin/storage" replace />} />
              <Route path="/settings" element={<Navigate to="/admin/settings" replace />} />

              <Route path="/404" element={<NotFoundPage />} />
              <Route path="*" element={<Navigate to="/404" replace />} />
            </Routes>
          </Suspense>
        </CartProvider>
      </AuthProvider>
    </FeedbackProvider>
  );
};