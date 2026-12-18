import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const isAdminLogin = pathname.startsWith('/admin');

  return (
    <div className="min-h-screen bg-[#060A13] text-slate-100 flex flex-col">
      <header className="border-b border-slate-800/80 bg-[#070B14]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <Link
            to="/login"
            className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
          >
            <BrandMark size={26} />
            <span>Fortora Avex Trade</span>
          </Link>

          <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-slate-400">
            <Link
              to="/login"
              className={`transition-colors whitespace-nowrap shrink-0 hover:text-slate-100 ${
                pathname === '/login' ? 'text-slate-100' : ''
              }`}
            >
              Client Sign In
            </Link>
            <Link
              to="/register"
              className={`transition-colors whitespace-nowrap shrink-0 hover:text-slate-100 ${
                pathname === '/register' ? 'text-slate-100' : ''
              }`}
            >
              Create Account
            </Link>
            <Link
              to="/admin/login"
              className={`transition-colors whitespace-nowrap shrink-0 hover:text-slate-100 ${
                isAdminLogin ? 'text-blue-400' : ''
              }`}
            >
              Admin Console
            </Link>
          </nav>

          <div className="shrink-0">
            {pathname === '/register' ? (
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Sign In
              </Link>
            ) : (
              <Link
                to="/register"
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
              >
                Open Account
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        {children}
      </main>

      <footer className="border-t border-slate-800/70 px-6 py-4 text-center text-xs text-slate-500">
        Fortora Avex Trade · Institutional Multi-Asset Workspace · Protected by Server-Side Session Governance
      </footer>
    </div>
  );
}
