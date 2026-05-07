import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Trash2, Clock, Wifi } from 'lucide-react';

interface DriftStatus {
  uid: string;
  type: string;
  text?: string;
  location?: { venue: string; city?: string };
  audience: string;
  expiresAt: number;
  createdAt: number;
  views: string[];
  reactions: Record<string, string[]>;
}

const TYPE_CONFIG: Record<string, { emoji: string; label: string; color: string }> = {
  vibe_check:    { emoji: '✨', label: 'Vibe Check',    color: 'bg-purple-50 text-purple-700' },
  location_drop: { emoji: '📍', label: 'Location Drop', color: 'bg-green-50 text-green-700' },
  looking_for:   { emoji: '👀', label: 'Looking For',   color: 'bg-red-50 text-red-600' },
  game_invite:   { emoji: '🎮', label: 'Game Invite',   color: 'bg-blue-50 text-blue-700' },
  photo_moment:  { emoji: '📸', label: 'Photo Moment',  color: 'bg-orange-50 text-orange-700' },
  memory_share:  { emoji: '🌟', label: 'Memory Share',  color: 'bg-yellow-50 text-yellow-700' },
};

export default function StatusesPage() {
  const [statuses, setStatuses] = useState<DriftStatus[]>([]);
  const [loading, setLoading]   = useState(true);
  const [filter, setFilter]     = useState<'active' | 'all'>('active');

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'statuses'), (snap) => {
      const list = snap.docs.map((d) => ({ uid: d.id, ...d.data() } as DriftStatus));
      setStatuses(list.sort((a, b) => b.createdAt - a.createdAt));
      setLoading(false);
    });
    return unsub;
  }, []);

  async function deleteStatus(uid: string) {
    if (!confirm('Remove this status?')) return;
    await deleteDoc(doc(db, 'statuses', uid));
    setStatuses((prev) => prev.filter((s) => s.uid !== uid));
  }

  const now = Date.now();
  const displayed = filter === 'active'
    ? statuses.filter((s) => s.expiresAt > now)
    : statuses;

  const typeBreakdown = Object.entries(
    statuses.filter((s) => s.expiresAt > now).reduce((acc, s) => {
      acc[s.type] = (acc[s.type] ?? 0) + 1;
      return acc;
    }, {} as Record<string, number>),
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Drift Statuses</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {statuses.filter((s) => s.expiresAt > now).length} active · {statuses.length} total
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-green-600 bg-green-50 px-3 py-1.5 rounded-full">
          <Wifi size={12} className="animate-pulse" /> Live
        </div>
      </div>

      {/* Type breakdown */}
      <div className="flex flex-wrap gap-2">
        {typeBreakdown.map(([type, count]) => {
          const cfg = TYPE_CONFIG[type];
          return cfg ? (
            <div key={type} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold ${cfg.color}`}>
              <span>{cfg.emoji}</span>
              <span>{cfg.label}</span>
              <span className="bg-white/60 px-1.5 py-0.5 rounded-full text-xs">{count}</span>
            </div>
          ) : null;
        })}
      </div>

      {/* Filter */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {(['active', 'all'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold capitalize transition-all ${filter === f ? 'bg-white shadow text-gray-900' : 'text-gray-500'}`}
          >
            {f === 'active' ? '🟢 Active' : '📋 All'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {displayed.map((s) => {
            const cfg = TYPE_CONFIG[s.type] ?? { emoji: '✨', label: s.type, color: 'bg-gray-50 text-gray-700' };
            const hoursLeft = Math.max(0, Math.round((s.expiresAt - now) / 3600000));
            const isExpired = s.expiresAt <= now;
            return (
              <div key={s.uid} className={`bg-white rounded-2xl border shadow-sm p-4 ${isExpired ? 'opacity-60 border-gray-100' : 'border-gray-100'}`}>
                <div className="flex items-start justify-between mb-3">
                  <span className={`badge ${cfg.color}`}>{cfg.emoji} {cfg.label}</span>
                  <button onClick={() => deleteStatus(s.uid)} className="p-1 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-400">
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="mb-3">
                  {s.text ? (
                    <p className="text-gray-800 font-medium text-sm">{s.text}</p>
                  ) : s.location ? (
                    <div>
                      <p className="font-semibold text-gray-900">📍 {s.location.venue}</p>
                      {s.location.city && <p className="text-sm text-gray-500">{s.location.city}</p>}
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center justify-between text-xs text-gray-400 pt-3 border-t border-gray-50">
                  <div className="flex items-center gap-1">
                    <Clock size={11} />
                    {isExpired ? 'Expired' : `${hoursLeft}h left`}
                  </div>
                  <div className="flex items-center gap-2">
                    <span>👁 {s.views?.length ?? 0}</span>
                    <span className={`badge ${s.audience === 'everyone' ? 'badge-green' : 'badge-gray'}`}>
                      {s.audience === 'everyone' ? '🌍 Everyone' : '🫂 Connections'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
          {displayed.length === 0 && (
            <div className="col-span-full py-16 text-center text-gray-400">No statuses found.</div>
          )}
        </div>
      )}
    </div>
  );
}
