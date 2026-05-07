import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../config/firebase';
import { ADMIN_FLAG } from '../App';
import {
  LayoutDashboard, Users, FileText, Radio, Calendar,
  Gamepad2, BarChart3, Bell, Settings, LogOut, Menu, X,
  Zap, Terminal,
} from 'lucide-react';

const NAV = [
  { to: '/dashboard',     icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/users',         icon: Users,            label: 'Users' },
  { to: '/posts',         icon: FileText,         label: 'Posts' },
  { to: '/statuses',      icon: Radio,            label: 'Statuses' },
  { to: '/events',        icon: Calendar,         label: 'Events' },
  { to: '/games',         icon: Gamepad2,         label: 'Games' },
  { to: '/analytics',     icon: BarChart3,        label: 'Analytics' },
  { to: '/notifications', icon: Bell,             label: 'Notifications' },
  { to: '/logs',          icon: Terminal,         label: 'Logs' },
  { to: '/settings',      icon: Settings,         label: 'Settings' },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const navigate   = useNavigate();
  const [open, setOpen] = useState(false);

  async function handleLogout() {
    localStorage.removeItem(ADMIN_FLAG);
    await signOut(auth);
    navigate('/login');
  }

  const Sidebar = (
    <aside className="flex flex-col h-full bg-dark text-white w-64 shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
        <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
          <Zap size={16} className="text-white" />
        </div>
        <div>
          <p className="font-bold text-base leading-tight">Drift Admin</p>
          <p className="text-white/40 text-xs">Control Center</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-primary text-white shadow-sm shadow-primary/30'
                  : 'text-white/60 hover:text-white hover:bg-white/8'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="px-3 py-4 border-t border-white/10">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-white/60 hover:text-white hover:bg-white/8 transition-all"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden md:flex">{Sidebar}</div>

      {/* Mobile sidebar overlay */}
      {open && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="relative z-10 flex flex-col w-64">{Sidebar}</div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between shrink-0">
          <button
            className="md:hidden text-gray-500 hover:text-gray-800"
            onClick={() => setOpen(true)}
          >
            <Menu size={22} />
          </button>
          <div className="hidden md:block">
            <p className="text-xs text-gray-400 font-medium">Drift App · Admin Portal</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-green-50 border border-green-200 px-3 py-1.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs font-semibold text-green-700">Live</span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
