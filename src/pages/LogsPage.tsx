import React, { useEffect, useState } from 'react';
import {
  collection, onSnapshot, query, orderBy, limit,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { AlertTriangle, Info, AlertCircle, Smartphone, Cloud, Filter } from 'lucide-react';

interface AppLog {
  id: string;
  level: 'error' | 'warn' | 'info';
  source: string;
  message: string;
  details?: string | null;
  uid?: string | null;
  platform: string;
  createdAt: number;
}

type LevelFilter = 'all' | 'error' | 'warn' | 'info';
type PlatformFilter = 'all' | 'android' | 'ios' | 'cloud-function';

const LEVEL_CONFIG = {
  error: { icon: AlertCircle, color: 'text-red-600',    bg: 'bg-red-50',    badge: 'bg-red-100 text-red-700',    label: 'ERROR' },
  warn:  { icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50',  badge: 'bg-amber-100 text-amber-700', label: 'WARN'  },
  info:  { icon: Info,          color: 'text-blue-600',  bg: 'bg-blue-50',   badge: 'bg-blue-100 text-blue-700',   label: 'INFO'  },
};

export default function LogsPage() {
  const [logs,      setLogs]      = useState<AppLog[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [expanded,  setExpanded]  = useState<string | null>(null);
  const [levelFilter, setLevelFilter]     = useState<LevelFilter>('all');
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('all');
  const [search,    setSearch]    = useState('');

  useEffect(() => {
    const q = query(
      collection(db, 'appLogs'),
      orderBy('createdAt', 'desc'),
      limit(200),
    );
    const unsub = onSnapshot(q, (snap) => {
      setLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() } as AppLog)));
      setLoading(false);
    }, () => setLoading(false));
    return unsub;
  }, []);

  const filtered = logs.filter((log) => {
    if (levelFilter !== 'all' && log.level !== levelFilter) return false;
    if (platformFilter !== 'all' && log.platform !== platformFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return log.message.toLowerCase().includes(s) || log.source.toLowerCase().includes(s);
    }
    return true;
  });

  const counts = {
    error: logs.filter((l) => l.level === 'error').length,
    warn:  logs.filter((l) => l.level === 'warn').length,
    info:  logs.filter((l) => l.level === 'info').length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">App Logs</h1>
          <p className="text-sm text-gray-500 mt-0.5">Real-time errors, warnings, and events from app and Cloud Functions</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-green-600 bg-green-50 px-3 py-1.5 rounded-full">
          <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" /> Live
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        {(['error', 'warn', 'info'] as const).map((level) => {
          const cfg = LEVEL_CONFIG[level];
          const Icon = cfg.icon;
          return (
            <button
              key={level}
              onClick={() => setLevelFilter(levelFilter === level ? 'all' : level)}
              className={`stat-card text-left transition-all ${levelFilter === level ? 'ring-2 ring-offset-1 ring-gray-300' : ''}`}
            >
              <div className={`w-10 h-10 ${cfg.bg} rounded-xl flex items-center justify-center mb-3`}>
                <Icon size={20} className={cfg.color} />
              </div>
              <p className="text-2xl font-bold text-gray-900">{counts[level]}</p>
              <p className="text-xs font-semibold text-gray-700 mt-0.5">{cfg.label}s</p>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="stat-card">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-500">
            <Filter size={14} /> Filters
          </div>

          {/* Level filter */}
          <div className="flex gap-1">
            {(['all', 'error', 'warn', 'info'] as LevelFilter[]).map((f) => (
              <button
                key={f}
                onClick={() => setLevelFilter(f)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${levelFilter === f ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {f.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="w-px h-5 bg-gray-200" />

          {/* Platform filter */}
          <div className="flex gap-1">
            {(['all', 'android', 'ios', 'cloud-function'] as PlatformFilter[]).map((f) => (
              <button
                key={f}
                onClick={() => setPlatformFilter(f)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors flex items-center gap-1 ${platformFilter === f ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {f === 'cloud-function' ? <Cloud size={10} /> : <Smartphone size={10} />}
                {f === 'cloud-function' ? 'Cloud Fn' : f}
              </button>
            ))}
          </div>

          <div className="flex-1 min-w-[160px]">
            <input
              className="input py-1.5 text-sm"
              placeholder="Search message or source…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <span className="text-xs text-gray-400 ml-auto">{filtered.length} logs</span>
        </div>
      </div>

      {/* Log list */}
      <div className="stat-card p-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-gray-400">
            <p className="text-3xl mb-2">✅</p>
            <p className="text-sm font-semibold">No logs matching filters</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filtered.map((log) => {
              const cfg = LEVEL_CONFIG[log.level] ?? LEVEL_CONFIG.info;
              const Icon = cfg.icon;
              const isOpen = expanded === log.id;

              return (
                <div key={log.id} className="hover:bg-gray-50 transition-colors">
                  <button
                    className="w-full text-left px-4 py-3 flex items-start gap-3"
                    onClick={() => setExpanded(isOpen ? null : log.id)}
                  >
                    {/* Level badge */}
                    <span className={`shrink-0 mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded ${cfg.badge}`}>
                      {cfg.label}
                    </span>

                    {/* Platform icon */}
                    <span className="shrink-0 mt-0.5 text-gray-400">
                      {log.platform === 'cloud-function'
                        ? <Cloud size={13} />
                        : <Smartphone size={13} />}
                    </span>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-mono font-semibold text-gray-500 shrink-0">{log.source}</span>
                        <span className="text-sm text-gray-800 truncate">{log.message}</span>
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs text-gray-400">
                          {new Date(log.createdAt).toLocaleString('en-IN', { hour12: false })}
                        </span>
                        {log.uid && (
                          <span className="text-xs text-gray-400 font-mono">uid: {log.uid.slice(0, 8)}…</span>
                        )}
                        <span className="text-xs text-gray-400 capitalize">{log.platform}</span>
                      </div>
                    </div>

                    {/* Expand arrow */}
                    {log.details && (
                      <span className={`text-gray-400 text-xs shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}>▼</span>
                    )}
                  </button>

                  {/* Expanded details */}
                  {isOpen && log.details && (
                    <div className="px-4 pb-3">
                      <pre className="bg-gray-900 text-green-400 text-xs p-3 rounded-xl overflow-x-auto whitespace-pre-wrap break-words max-h-60 overflow-y-auto font-mono leading-5">
                        {log.details}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
