import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Trash2, Wifi } from 'lucide-react';

interface GameRoom {
  id: string;
  gameId: string;
  hostUid: string;
  status: 'waiting' | 'playing' | 'finished' | 'abandoned';
  maxPlayers: number;
  players: Record<string, { uid: string; name: string; ready: boolean; isHost: boolean }>;
  createdAt: number;
  startedAt?: number;
  finishedAt?: number;
  winnerUid?: string;
}

const GAME_CONFIG: Record<string, { emoji: string; name: string; color: string }> = {
  ludo:         { emoji: '🎲', name: 'Ludo',          color: 'bg-purple-50 text-purple-700' },
  'truth-dare': { emoji: '🎯', name: 'Truth or Dare', color: 'bg-red-50 text-red-600' },
  uno:          { emoji: '🃏', name: 'UNO',           color: 'bg-orange-50 text-orange-700' },
  chess:        { emoji: '♟️', name: 'Chess',          color: 'bg-gray-100 text-gray-700' },
  bet:          { emoji: '🎰', name: 'Stake It',       color: 'bg-yellow-50 text-yellow-700' },
};

const STATUS_BADGE: Record<string, string> = {
  waiting: 'badge-yellow', playing: 'badge-green', finished: 'badge-gray', abandoned: 'badge-red',
};

export default function GamesPage() {
  const [rooms, setRooms]   = useState<GameRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'gameRooms'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as GameRoom));
      setRooms(list.sort((a, b) => b.createdAt - a.createdAt));
      setLoading(false);
    });
    return unsub;
  }, []);

  async function deleteRoom(id: string) {
    if (!confirm('Delete this game room?')) return;
    await deleteDoc(doc(db, 'gameRooms', id));
    setRooms((prev) => prev.filter((r) => r.id !== id));
  }

  const statuses = ['all', 'waiting', 'playing', 'finished', 'abandoned'];
  const displayed = filter === 'all' ? rooms : rooms.filter((r) => r.status === filter);

  const stats = {
    playing:  rooms.filter((r) => r.status === 'playing').length,
    waiting:  rooms.filter((r) => r.status === 'waiting').length,
    finished: rooms.filter((r) => r.status === 'finished').length,
    total:    rooms.length,
  };

  const byGame = Object.entries(
    rooms.reduce((acc, r) => { acc[r.gameId] = (acc[r.gameId] ?? 0) + 1; return acc; }, {} as Record<string, number>),
  ).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Game Rooms</h1>
          <p className="text-sm text-gray-500 mt-0.5">{stats.total} total · {stats.playing} live now</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-green-600 bg-green-50 px-3 py-1.5 rounded-full">
          <Wifi size={12} className="animate-pulse" /> Live
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Live Now', value: stats.playing, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'In Lobby', value: stats.waiting, color: 'text-yellow-600', bg: 'bg-yellow-50' },
          { label: 'Finished', value: stats.finished, color: 'text-gray-600', bg: 'bg-gray-50' },
          { label: 'Total Rooms', value: stats.total, color: 'text-blue-600', bg: 'bg-blue-50' },
        ].map(({ label, value, color, bg }) => (
          <div key={label} className="stat-card text-center">
            <p className={`text-3xl font-bold ${color}`}>{value}</p>
            <p className="text-xs text-gray-500 mt-1 font-medium">{label}</p>
          </div>
        ))}
      </div>

      {/* Game popularity */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <p className="font-bold text-gray-900 mb-3">Game Popularity</p>
        <div className="flex flex-wrap gap-2">
          {byGame.map(([gameId, count]) => {
            const cfg = GAME_CONFIG[gameId] ?? { emoji: '🎮', name: gameId, color: 'bg-gray-100 text-gray-700' };
            return (
              <div key={gameId} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold ${cfg.color}`}>
                <span>{cfg.emoji}</span>
                <span>{cfg.name}</span>
                <span className="bg-white/60 px-1.5 py-0.5 rounded-full text-xs">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {statuses.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold capitalize transition-all ${filter === s ? 'bg-white shadow text-gray-900' : 'text-gray-500'}`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                {['Game', 'Room ID', 'Players', 'Status', 'Created', 'Actions'].map((h) => (
                  <th key={h} className="text-left py-3 px-4 font-semibold text-gray-500 text-xs uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="py-12 text-center"><div className="flex justify-center"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div></td></tr>
              ) : displayed.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-gray-400">No rooms found.</td></tr>
              ) : displayed.map((r) => {
                const cfg = GAME_CONFIG[r.gameId] ?? { emoji: '🎮', name: r.gameId, color: '' };
                const playerList = Object.values(r.players ?? {});
                return (
                  <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{cfg.emoji}</span>
                        <span className="font-semibold text-gray-900">{cfg.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-500 font-mono text-xs">{r.id.slice(0, 10)}…</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-col gap-0.5">
                        {playerList.map((p) => (
                          <span key={p.uid} className="text-xs text-gray-600">{p.name}{p.isHost ? ' 👑' : ''}</span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`badge ${STATUS_BADGE[r.status] ?? 'badge-gray'}`}>{r.status}</span>
                    </td>
                    <td className="py-3 px-4 text-gray-400 text-xs">{new Date(r.createdAt).toLocaleString()}</td>
                    <td className="py-3 px-4">
                      <button onClick={() => deleteRoom(r.id)} className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-400">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
