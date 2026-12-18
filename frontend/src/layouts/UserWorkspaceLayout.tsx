import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CandlestickChart,
  Bot,
  Users,
  Briefcase,
  Layers,
  BarChart3,
  Wallet,
  ArrowLeftRight,
  ShieldCheck,
  Share2,
  Settings,
  LogOut,
  Menu,
  X,
  Shield,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { StatusIndicator } from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';

interface NavSection {
  title: string;
  items: { to: string; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Overview',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Markets & Execution',
    items: [
      { to: '/trading', label: 'Self Trading', icon: CandlestickChart },
      { to: '/bots', label: 'AI Trading Bots', icon: Bot },
      { to: '/copy-trading', label: 'Copy Trading', icon: Users },
      { to: '/investments', label: 'Investments', icon: Briefcase },
      { to: '/sectors', label: 'Sectors', icon: Layers },
      { to: '/instruments', label: 'Stocks & ETFs', icon: BarChart3 },
    ],
  },
  {
    title: 'Capital & Ledger',
    items: [
      { to: '/wallet', label: 'Wallet & Transfers', icon: Wallet },
      { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
    ],
  },
  {
    title: 'Account & Compliance',
    items: [
      { to: '/kyc', label: 'Identity / KYC', icon: ShieldCheck },
      { to: '/referrals', label: 'Referrals', icon: Share2 },
      { to: '/settings', label: 'Account Settings', icon: Settings },
    ],
  },
];

export function UserWorkspaceLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentTitle =
    NAV_SECTIONS.flatMap((s) => s.items).find((item) => location.pathname.startsWith(item.to))?.label ||
    'Workspace';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isAdmin = user?.roles.includes('admin');

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#080D1A] border-r border-slate-800/80">
      <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <BrandMark size={26} />
          <span className="text-sm font-semibold tracking-tight text-slate-100 whitespace-nowrap">
            Fortora Avex Trade
          </span>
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

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="User Workspace Navigation">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title}>
            <p className="px-3 pb-1.5 text-[11px] font-medium tracking-wide text-slate-500">
              {section.title}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-blue-600/15 text-blue-400 border border-blue-500/25'
                          : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-800/80 p-3 space-y-2">
        {isAdmin && (
          <NavLink
            to="/admin/overview"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <Shield className="h-3.5 w-3.5 text-blue-400 shrink-0" />
            <span>Switch to Admin Console</span>
          </NavLink>
        )}

        <div className="rounded-lg border border-slate-800/80 bg-[#0C1322] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-200 truncate">
              {user?.firstName} {user?.lastName}
            </span>
            <StatusIndicator label={user?.accountStatus || 'Active'} />
          </div>
          <p className="mt-1 font-mono-tabular text-[11px] text-slate-400">
            ID: {user?.userCode}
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
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-68 max-w-[85vw] h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-800/80 bg-[#060A13]/95 px-4 py-3.5 sm:px-6 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>User Workspace</span>
                <span aria-hidden="true">/</span>
                <span className="text-slate-300 truncate">{currentTitle}</span>
              </div>
              <h1 className="text-base sm:text-lg font-semibold text-slate-100 truncate">
                {currentTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-flex font-mono-tabular text-xs text-slate-400">
              {user?.userCode}
            </span>
            <StatusIndicator label="Demonstration Mode" />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
