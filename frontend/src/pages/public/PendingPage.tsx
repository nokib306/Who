import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Clock, RefreshCw, LogOut } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { StatusIndicator } from '../../components/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { useState } from 'react';

export function PendingPage() {
  const { user, refreshAuth, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);

  const stateData = (location.state || {}) as {
    userCode?: string;
    firstName?: string;
    registrationStatus?: string;
    accountStatus?: string;
  };

  const displayName = user?.firstName || stateData.firstName || 'Applicant';
  const displayCode = user?.userCode || stateData.userCode || 'Assigned on file';

  const handleRefreshStatus = async () => {
    setChecking(true);
    await refreshAuth();
    setChecking(false);
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <PublicLayout>
      <div className="w-full max-w-lg rounded-xl border border-slate-800/90 bg-[#0C1322] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-300">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-100">Registration Pending Approval</h1>
              <p className="text-xs text-slate-400">Account verification queue</p>
            </div>
          </div>
          <StatusIndicator label="Pending" />
        </div>

        <div className="mt-5 space-y-4 text-sm text-slate-300">
          <p>
            Hello <span className="font-medium text-slate-100">{displayName}</span>, your Fortora Avex Trade
            registration has been received and is awaiting administrator review.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-lg border border-slate-800 bg-[#070B14] p-4">
            <div>
              <span className="block text-xs text-slate-500">Assigned User ID</span>
              <span className="mt-0.5 block font-mono-tabular text-sm font-medium text-slate-100">
                {displayCode}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Account Access Status</span>
              <span className="mt-0.5 block text-sm font-medium text-slate-300">
                {user?.accountStatus || stateData.accountStatus || 'Inactive'} (Blocked until approved)
              </span>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-slate-400">
            Access to the trading workspace, wallet, and portfolio modules remains restricted until an
            administrator explicitly approves your registration and activates your account.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-5">
          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Back to Sign In
            </Link>
          )}

          {user && (
            <button
              type="button"
              onClick={handleRefreshStatus}
              disabled={checking}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
              <span>{checking ? 'Checking...' : 'Check Approval Status'}</span>
            </button>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
