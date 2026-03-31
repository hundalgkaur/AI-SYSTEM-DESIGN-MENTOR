import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  LayoutDashboard,
  Cpu,
  PlusCircle,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/design',    icon: PlusCircle,      label: 'New Design'  },
];

export default function Layout({ title, children }) {
  const { user, logoutUser }          = useAuth();
  const { isDark, toggleTheme }       = useTheme();
  const navigate                      = useNavigate();
  const location                      = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function handleLogout() {
    logoutUser();
    navigate('/login', { replace: true });
  }

  const avatarLetter = user?.name?.[0]?.toUpperCase() ?? '?';

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 overflow-hidden transition-colors duration-200 noise-bg">

      {/* ── Mobile backdrop ──────────────────────────────────────────── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ──────────────────────────────────────────────────── */}
      <aside className={`
        fixed inset-y-0 left-0 z-30 w-64
        m-4 rounded-[2rem]
        bg-slate-900/90 dark:bg-slate-950/90 backdrop-blur-3xl
        border border-white/5 dark:border-slate-800/50
        flex flex-col
        transform transition-all duration-300 ease-in-out
        shadow-2xl shadow-black/40
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        md:relative md:translate-x-0
      `}>

        {/* Brand */}
        <div className="flex items-center gap-3 px-5 h-16 border-b border-slate-700/60 dark:border-slate-800 flex-shrink-0">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-lg">
            <Cpu className="w-4 h-4 text-white" />
          </div>
          <div className="leading-tight">
            <p className="text-white font-bold text-sm">AI Design</p>
            <p className="text-indigo-300 text-xs font-medium">Mentor</p>
          </div>
          <button
            className="ml-auto md:hidden text-slate-400 hover:text-white transition-colors"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav links */}
        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          <p className="text-slate-500 text-xs font-semibold uppercase tracking-widest px-3 mb-3">
            Menu
          </p>
          {NAV_ITEMS.map(({ to, icon: Icon, label }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                  transition-colors duration-150 group
                  ${active
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/40'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }
                `}
              >
                <Icon className={`w-4 h-4 flex-shrink-0 transition-transform duration-150
                  ${active ? '' : 'group-hover:scale-110'}`}
                />
                {label}
                {active && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-300" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* User block */}
        <div className="px-3 py-4 border-t border-slate-700/60 dark:border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600
              flex items-center justify-center text-white text-sm font-bold flex-shrink-0 shadow">
              {avatarLetter}
            </div>
            <div className="min-w-0">
              <p className="text-white text-sm font-semibold truncate">{user?.name}</p>
              <p className="text-slate-400 text-xs truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
              text-slate-400 hover:bg-red-500/10 hover:text-red-400
              transition-colors duration-150 group"
          >
            <LogOut className="w-4 h-4 flex-shrink-0 group-hover:-translate-x-0.5 transition-transform duration-150" />
            Log out
          </button>
        </div>
      </aside>

      {/* ── Main column ──────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Top bar — Now floating for 2026 style */}
        <header className="h-16 mt-4 mx-4 md:mx-8 rounded-[2rem]
          bg-white/60 dark:bg-slate-900/60 backdrop-blur-2xl
          border border-slate-200/40 dark:border-slate-800/40
          flex items-center px-4 md:px-6 gap-4 flex-shrink-0 z-20
          transition-all duration-300 shadow-sm sticky top-0">

          {/* Hamburger — mobile only */}
          <button
            className="md:hidden text-slate-500 dark:text-slate-400
              hover:text-slate-800 dark:hover:text-slate-200
              transition-colors p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>

          <h1 className="text-slate-800 dark:text-slate-100 font-semibold text-base md:text-lg tracking-tight">
            {title}
          </h1>

          <div className="ml-auto flex items-center gap-3">

            {/* ── Dark mode toggle ─────────────────────────────────── */}
            <button
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-9 h-9 flex items-center justify-center rounded-lg
                text-slate-500 dark:text-slate-400
                hover:text-slate-800 dark:hover:text-slate-100
                hover:bg-slate-100 dark:hover:bg-slate-800
                transition-colors duration-150"
            >
              {isDark
                ? <Sun  className="w-4 h-4" />
                : <Moon className="w-4 h-4" />
              }
            </button>

            {/* Avatar pill */}
            <div className="hidden sm:flex items-center gap-2
              bg-slate-50 dark:bg-slate-800
              border border-slate-200 dark:border-slate-700
              rounded-full px-3 py-1.5 transition-colors duration-200">
              <div className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600
                flex items-center justify-center text-white text-xs font-bold">
                {avatarLetter}
              </div>
              <span className="text-slate-600 dark:text-slate-300 text-xs font-medium">
                {user?.name}
              </span>
            </div>
          </div>
        </header>

        {/* Scrollable content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 transition-colors duration-200 relative">
          {/* Decorative background pattern */}
          <div className="absolute inset-0 z-0 pointer-events-none opacity-40 dark:opacity-20">
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px]" />
            <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-gradient-to-b from-indigo-50/50 to-transparent dark:from-indigo-950/20 blur-3xl rounded-full -translate-y-1/2 translate-x-1/4" />
            <div className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-gradient-to-t from-purple-50/50 to-transparent dark:from-purple-950/20 blur-3xl rounded-full translate-y-1/2 -translate-x-1/4" />
          </div>
          
          <div className="relative z-10">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
