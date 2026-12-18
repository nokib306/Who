import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutGrid,
  Users,
  UserCheck,
  ScrollText,
  Settings,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
  Shield,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { StatusIndicator } from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';

const ADMIN_NAV_ITEMS = [
  { to: '/admin/overview', label: 'Overview', icon: LayoutGrid },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/registrations', label: 'Registration Requests', icon: UserCheck },
  { to: '/admin/activity-logs', label: 'Activity Logs', icon: ScrollText },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminWorkspaceLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const matched = ADMIN_NAV_ITEMS.find((i) => location.pathname.startsWith(i.to));
  const pageTitle = matched
    ? matched.label
    : location.pathname.includes('/admin/users/')
      ? 'User Account Profile'
      : 'Administrator Console';

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#070B14] border-r border-slate-800/90">
      <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <BrandMark size={26} />
          <div>
            <span className="block text-sm font-semibold tracking-tight text-slate-100 whitespace-nowrap">
              Fortora Avex Trade
            </span>
            <span className="block text-[11px] font-medium text-blue-400">
              Administrator Console
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1" aria-label="Administrator Navigation">
        <p className="px-3 pb-2 text-[11px] font-medium tracking-wide text-slate-500">
          Governance & Operations
        </p>
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-600/15 text-blue-400 border border-blue-500/25'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-800/80 p-3 space-y-2">
        <NavLink
          to="/dashboard"
          onClick={() => setMobileOpen(false)}
          className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0C1322] px-3 py-2 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-slate-100 transition-colors"
        >
          <span>Open User Workspace</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
        </NavLink>

        <div className="rounded-lg border border-slate-800/80 bg-[#0C1322] p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Shield className="h-3.5 w-3.5 text-blue-400 shrink-0" />
              <span className="text-xs font-medium text-slate-200 truncate">
                {user?.firstName} {user?.lastName}
              </span>
            </div>
            <StatusIndicator label={user?.accountStatus || 'Active'} />
          </div>
          <p className="mt-1 font-mono-tabular text-[11px] text-slate-400">
            Admin ID: {user?.userCode}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 hover:bg-slate-800/70 hover:text-rose-300 transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#060A13] text-slate-100 flex">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-68 max-w-[85vw] h-full">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-800/80 bg-[#060A13]/95 px-4 py-3.5 sm:px-6 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
              aria-label="Open admin navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Administrator</span>
                <span aria-hidden="true">/</span>
                <span className="text-slate-300 truncate">{pageTitle}</span>
              </div>
              <h1 className="text-base sm:text-lg font-semibold text-slate-100 truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline font-mono-tabular text-xs text-slate-400">
              @{user?.username}
            </span>
            <StatusIndicator label="Active" />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
