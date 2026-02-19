import React, { Suspense, lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AuthGuard, RoleGuard, PinGateGuard, ShiftGuard } from './guards';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PosLayout } from '@/components/layout/PosLayout';
import { KitchenLayout } from '@/components/layout/KitchenLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Spinner } from '@/components/ui/Spinner';
import { UserRole } from '@/types/enums';

// Lazy-loaded pages
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const DashboardHubPage = lazy(() => import('@/pages/dashboard/DashboardHubPage'));

// POS pages
const OrderListPage = lazy(() => import('@/pages/pos/OrderListPage'));
const CreateOrderPage = lazy(() => import('@/pages/pos/CreateOrderPage'));
const PaymentPage = lazy(() => import('@/pages/pos/PaymentPage'));
const TableMapPage = lazy(() => import('@/pages/pos/TableMapPage'));
const OpenShiftPage = lazy(() => import('@/pages/pos/OpenShiftPage'));
const CloseShiftPage = lazy(() => import('@/pages/pos/CloseShiftPage'));

// Kitchen pages
const KitchenQueuePage = lazy(() => import('@/pages/kitchen/KitchenQueuePage'));
const RecipeViewerPage = lazy(() => import('@/pages/kitchen/RecipeViewerPage'));

// Admin pages
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'));
const MenuManagementPage = lazy(() => import('@/pages/admin/MenuManagementPage'));
const RecipeManagementPage = lazy(() => import('@/pages/admin/RecipeManagementPage'));
const InventoryPage = lazy(() => import('@/pages/admin/InventoryPage'));
const TransactionHistoryPage = lazy(() => import('@/pages/admin/TransactionHistoryPage'));
const UserAccessPage = lazy(() => import('@/pages/admin/UserAccessPage'));
const SettingsPage = lazy(() => import('@/pages/admin/SettingsPage'));

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[200px]">
      <Spinner size="lg" label="Memuat..." />
    </div>
  );
}

function SuspenseWrapper({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}

export const router = createBrowserRouter([
  {
    path: '/login',
    element: (
      <SuspenseWrapper>
        <LoginPage />
      </SuspenseWrapper>
    ),
  },

  // All authenticated routes
  {
    element: <AuthGuard />,
    children: [
      // Dashboard Hub — all roles
      {
        element: <DashboardLayout />,
        children: [
          {
            path: '/dashboard',
            element: (
              <SuspenseWrapper>
                <DashboardHubPage />
              </SuspenseWrapper>
            ),
          },
        ],
      },

      // POS routes — waiter-cashier + owner
      {
        element: <RoleGuard allowedRoles={[UserRole.WaiterCashier, UserRole.Owner]} />,
        children: [
          // PinGate-protected POS routes
          {
            element: <PinGateGuard />,
            children: [
              {
                element: <PosLayout />,
                children: [
                  {
                    path: '/pos/orders',
                    element: (
                      <SuspenseWrapper>
                        <OrderListPage />
                      </SuspenseWrapper>
                    ),
                  },
                  {
                    path: '/pos/tables',
                    element: (
                      <SuspenseWrapper>
                        <TableMapPage />
                      </SuspenseWrapper>
                    ),
                  },
                ],
              },
            ],
          },

          // POS routes without PinGate
          {
            element: <PosLayout />,
            children: [
              {
                path: '/pos/orders/new',
                element: (
                  <SuspenseWrapper>
                    <CreateOrderPage />
                  </SuspenseWrapper>
                ),
              },
              {
                path: '/pos/orders/:orderId/add',
                element: (
                  <SuspenseWrapper>
                    <CreateOrderPage />
                  </SuspenseWrapper>
                ),
              },
              // Payment requires active shift
              {
                element: <ShiftGuard />,
                children: [
                  {
                    path: '/pos/orders/:orderId/pay',
                    element: (
                      <SuspenseWrapper>
                        <PaymentPage />
                      </SuspenseWrapper>
                    ),
                  },
                ],
              },
              {
                path: '/pos/shift/open',
                element: (
                  <SuspenseWrapper>
                    <OpenShiftPage />
                  </SuspenseWrapper>
                ),
              },
            ],
          },

          // Close shift — standalone, no layout (decision D-063)
          {
            element: <ShiftGuard />,
            children: [
              {
                path: '/pos/shift/close',
                element: (
                  <SuspenseWrapper>
                    <CloseShiftPage />
                  </SuspenseWrapper>
                ),
              },
            ],
          },
        ],
      },

      // Kitchen routes — chef + owner
      {
        element: <RoleGuard allowedRoles={[UserRole.Chef, UserRole.Owner]} />,
        children: [
          {
            element: <KitchenLayout />,
            children: [
              {
                path: '/kitchen/queue',
                element: (
                  <SuspenseWrapper>
                    <KitchenQueuePage />
                  </SuspenseWrapper>
                ),
              },
              {
                path: '/kitchen/recipe',
                element: (
                  <SuspenseWrapper>
                    <RecipeViewerPage />
                  </SuspenseWrapper>
                ),
              },
              {
                path: '/kitchen/recipe/:menuItemId',
                element: (
                  <SuspenseWrapper>
                    <RecipeViewerPage />
                  </SuspenseWrapper>
                ),
              },
            ],
          },
        ],
      },

      // Admin routes — owner (+ cross-role access for certain screens)
      {
        element: <AdminLayout />,
        children: [
          // Owner-only routes
          {
            element: <RoleGuard allowedRoles={[UserRole.Owner]} />,
            children: [
              {
                path: '/admin/dashboard',
                element: (
                  <SuspenseWrapper>
                    <AdminDashboardPage />
                  </SuspenseWrapper>
                ),
              },
              {
                path: '/admin/transactions',
                element: (
                  <SuspenseWrapper>
                    <TransactionHistoryPage />
                  </SuspenseWrapper>
                ),
              },
              {
                path: '/admin/users',
                element: (
                  <SuspenseWrapper>
                    <UserAccessPage />
                  </SuspenseWrapper>
                ),
              },
              {
                path: '/admin/settings',
                element: (
                  <SuspenseWrapper>
                    <SettingsPage />
                  </SuspenseWrapper>
                ),
              },
            ],
          },

          // Cross-role accessible routes (permissions handled at page level)
          {
            path: '/admin/menu',
            element: (
              <SuspenseWrapper>
                <MenuManagementPage />
              </SuspenseWrapper>
            ),
          },
          {
            path: '/admin/recipes',
            element: (
              <SuspenseWrapper>
                <RecipeManagementPage />
              </SuspenseWrapper>
            ),
          },
          {
            path: '/admin/inventory',
            element: (
              <SuspenseWrapper>
                <InventoryPage />
              </SuspenseWrapper>
            ),
          },
        ],
      },
    ],
  },

  // Root redirect
  {
    path: '/',
    element: <Navigate to="/dashboard" replace />,
  },

  // Catch-all
  {
    path: '*',
    element: <Navigate to="/dashboard" replace />,
  },
]);
