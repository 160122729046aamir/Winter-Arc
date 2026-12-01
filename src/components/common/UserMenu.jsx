import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Settings, Cloud, CloudOff, Loader2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePlanner } from '../../context/PlannerContext';

const SYNC = {
  saved: { label: 'All progress saved', dot: 'bg-emerald-400', icon: Cloud, cls: 'text-emerald-300' },
  saving: { label: 'Saving…', dot: 'bg-amber-400 animate-pulse', icon: Loader2, cls: 'text-amber-300', spin: true },
  offline: { label: 'Offline – will save when back online', dot: 'bg-slate-400', icon: CloudOff, cls: 'text-slate-300' },
  error: { label: "Couldn't save – retrying", dot: 'bg-rose-400', icon: AlertTriangle, cls: 'text-rose-300' },
  local: { label: 'Saved on this device', dot: 'bg-slate-400', icon: Cloud, cls: 'text-slate-300' }
};

export default function UserMenu() {
  const { user, logout } = useAuth();
  const { syncStatus, flushSync } = usePlanner();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const ref = useRef(null);
  const sync = SYNC[syncStatus] || SYNC.saved;

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) return null;
  const initials = user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';

  const handleLogout = async () => {
    setLeaving(true);
    try {
      await flushSync(); // make sure the latest progress is saved first
    } finally {
      await logout();
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        title={`${user.name} · ${sync.label}`}
        className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-cyan-500 text-white text-xs font-bold apple-press border border-white/20 shadow-md"
      >
        {initials}
        <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-slate-900 ${sync.dot}`} />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-64 glass-panel rounded-2xl p-2 z-50 animate-scaleIn origin-top-right">
          <div className="px-3 py-2.5">
            <p className="text-sm font-bold text-slate-100 truncate">{user.name}</p>
            <p className="text-xs text-slate-400 truncate">{user.email}</p>
            <p className={`text-[11px] mt-2 flex items-center gap-1.5 ${sync.cls}`}>
              <sync.icon className={`w-3.5 h-3.5 ${sync.spin ? 'animate-spin' : ''}`} />
              {sync.label}
            </p>
          </div>
          <div className="h-px bg-white/10 my-1" />
          <Link
            to="/settings"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-200 hover:bg-white/[0.06]"
          >
            <Settings className="w-4 h-4 text-slate-400" /> Settings
          </Link>
          <button
            role="menuitem"
            onClick={handleLogout}
            disabled={leaving}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-rose-300 hover:bg-rose-500/10 disabled:opacity-60"
          >
            {leaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
            {leaving ? 'Saving & logging out…' : 'Log out'}
          </button>
        </div>
      )}
    </div>
  );
}
