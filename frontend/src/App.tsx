import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './hooks/useAuth';
import { DemoTradingProvider } from './hooks/useDemoTrading';
import { PublicAuthRedirect, RequireAdminUser, RequireApprovedUser } from './routes/RouteGuards';

// Public Auth Pages
import { RegisterPage } from './pages/public/RegisterPage';
import { LoginPage } from './pages/public/LoginPage';
import { PendingPage } from './pages/public/PendingPage';
import { RejectedPage } from './pages/public/RejectedPage';

// User Workspace Pages
import { DashboardPage } from './pages/user/DashboardPage';
import { SelfTradingPage } from './pages/user/SelfTradingPage';
import { TradingBotsPage } from './pages/user/TradingBotsPage';
import { CopyTradingPage } from './pages/user/CopyTradingPage';
import { InvestmentsPage } from './pages/user/InvestmentsPage';
import { SectorsPage } from './pages/user/SectorsPage';
import { InstrumentsPage } from './pages/user/InstrumentsPage';
import { WalletPage } from './pages/user/WalletPage';
import { TransactionsPage } from './pages/user/TransactionsPage';
import { KycPage } from './pages/user/KycPage';
import { ReferralsPage } from './pages/user/ReferralsPage';
import { SettingsPage } from './pages/user/SettingsPage';

// Admin Workspace Pages
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminUserDetailPage } from './pages/admin/AdminUserDetailPage';
import { AdminRegistrationsPage } from './pages/admin/AdminRegistrationsPage';
import { AdminAuditLogsPage } from './pages/admin/AdminAuditLogsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
        <DemoTradingProvider>
          <Routes>
            {/* Default Root */}
            <Route path="/" element={<Navigate to="/login" replace />} />

            {/* Public Authentication Routes */}
            <Route
              path="/register"
              element={
                <PublicAuthRedirect>
                  <RegisterPage />
                </PublicAuthRedirect>
              }
            />
            <Route
              path="/login"
              element={
                <PublicAuthRedirect>
                  <LoginPage />
                </PublicAuthRedirect>
              }
            />
            <Route path="/pending" element={<PendingPage />} />
            <Route path="/rejected" element={<RejectedPage />} />

            {/* User Workspace Routes (Approved + Active Only) */}
            <Route
              path="/dashboard"
              element={
                <RequireApprovedUser>
                  <DashboardPage />
                </RequireApprovedUser>
              }
            />
            <Route
              path="/trading"
              element={
                <RequireApprovedUser>
                  <SelfTradingPage />
                </RequireApprovedUser>
              }
            />
            <Route
              path="/bots"
              element={
                <RequireApprovedUser>
                  <TradingBotsPage />
                </RequireApprovedUser>
              }
            />
            <Route
              path="/copy-trading"
              element={
                <RequireApprovedUser>
                  <CopyTradingPage />
                </RequireApprovedUser>
              }
            />
            <Route
              path="/investments"
              element={
                <RequireApprovedUser>
                  <InvestmentsPage />
                </RequireApprovedUser>
              }
            />
            <Route
              path="/sectors"
              element={
                <RequireApprovedUser>
                  <SectorsPage />
                </RequireApprovedUser>
              }
            />
            <Route
              path="/instruments"
              element={
                <RequireApprovedUser>
                  <InstrumentsPage />
                </RequireApprovedUser>
              }
            />
            <Route
              path="/wallet"
              element={
                <RequireApprovedUser>
                  <WalletPage />
                </RequireApprovedUser>
              }
            />
            <Route
              path="/transactions"
              element={
                <RequireApprovedUser>
                  <TransactionsPage />
                </RequireApprovedUser>
              }
            />
            <Route
              path="/kyc"
              element={
                <RequireApprovedUser>
                  <KycPage />
                </RequireApprovedUser>
              }
            />
            <Route
              path="/referrals"
              element={
                <RequireApprovedUser>
                  <ReferralsPage />
                </RequireApprovedUser>
              }
            />
            <Route
              path="/settings"
              element={
                <RequireApprovedUser>
                  <SettingsPage />
                </RequireApprovedUser>
              }
            />

            {/* Administrator Workspace Routes */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<Navigate to="/admin/overview" replace />} />
            <Route
              path="/admin/overview"
              element={
                <RequireAdminUser>
                  <AdminOverviewPage />
                </RequireAdminUser>
              }
            />
            <Route
              path="/admin/users"
              element={
                <RequireAdminUser>
                  <AdminUsersPage />
                </RequireAdminUser>
              }
            />
            <Route
              path="/admin/users/:id"
              element={
                <RequireAdminUser>
                  <AdminUserDetailPage />
                </RequireAdminUser>
              }
            />
            <Route
              path="/admin/registrations"
              element={
                <RequireAdminUser>
                  <AdminRegistrationsPage />
                </RequireAdminUser>
              }
            />
            <Route
              path="/admin/activity-logs"
              element={
                <RequireAdminUser>
                  <AdminAuditLogsPage />
                </RequireAdminUser>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <RequireAdminUser>
                  <AdminSettingsPage />
                </RequireAdminUser>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </DemoTradingProvider>
      </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
