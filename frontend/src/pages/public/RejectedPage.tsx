import { Link, useLocation, useNavigate } from 'react-router-dom';
import { XCircle, LogOut } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { StatusIndicator } from '../../components/StatusBadge';
import { useAuth } from '../../hooks/useAuth';

export function RejectedPage() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const stateData = (location.state || {}) as {
    userCode?: string;
    firstName?: string;
    rejectionReason?: string;
  };

  const displayName = user?.firstName || stateData.firstName || 'Applicant';
  const displayCode = user?.userCode || stateData.userCode || 'On file';
  const reason =
    user?.rejectionReason ||
    stateData.rejectionReason ||
    'Your registration did not meet platform onboarding requirements.';

  const handleSignOut = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <PublicLayout>
      <div className="w-full max-w-lg rounded-xl border border-slate-800/90 bg-[#0C1322] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400">
              <XCircle className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-100">Registration Not Approved</h1>
              <p className="text-xs text-slate-400">Application decision notice</p>
            </div>
          </div>
          <StatusIndicator label="Rejected" />
        </div>

        <div className="mt-5 space-y-4 text-sm text-slate-300">
          <p>
            Hello <span className="font-medium text-slate-100">{displayName}</span>, an administrator reviewed
            your registration (ID: <span className="font-mono-tabular text-slate-200">{displayCode}</span>) and
            declined workspace access.
          </p>

          <div className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-4">
            <span className="block text-xs font-medium text-rose-300">Recorded Decision Reason</span>
            <p className="mt-1 text-sm text-slate-100">{reason}</p>
          </div>

          <p className="text-xs text-slate-400">
            Rejected accounts cannot access the User Workspace. Contact compliance support if you believe
            this decision was recorded in error.
          </p>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-800 pt-5">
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
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-500"
            >
              Return to Sign In
            </Link>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
