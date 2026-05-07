import React, { useEffect, useState, useCallback } from 'react';
import {
  collection, getDocs, query, where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar,
} from 'recharts';
import {
  Users, FileText, Radio, Calendar, Gamepad2,
  TrendingUp, UserCheck, Activity, RefreshCw,
} from 'lucide-react';

interface Stats {
  totalUsers: number; newUsersToday: number; totalPosts: number;
  activeStatuses: number; totalEvents: number; activeGames: number; totalConnections: number;
}
interface RecentUser  { uid: string; name: string; city?: string; createdAt: number; }
interface RecentPost  { id: string; userName: string; caption: string; postType?: string; createdAt: number; likes: string[]; }
interface WeeklyPoint { day: string; users: number; posts: number; }

function buildWeekly(users: RecentUser[], posts: RecentPost[]): WeeklyPoint[] {
  const now = Date.now();
  const result: WeeklyPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const start = now - (i + 1) * 86_400_000;
    const end   = now - i * 86_400_000;
    result.push({
      day: new Date(end).toLocaleDateString('en-IN', { weekday: 'short' }),
      users: users.filter((u) => (u.createdAt ?? 0) >= start && (u.createdAt ?? 0) < end).length,
      posts: posts.filter((p) => (p.createdAt ?? 0) >= start && (p.createdAt ?? 0) < end).length,
    });
  }
  return result;
}

export default function DashboardPage() {
  const [stats,       setStats]      = useState<Stats>({ totalUsers:0, newUsersToday:0, totalPosts:0, activeStatuses:0, totalEvents:0, activeGames:0, totalConnections:0 });
  const [recentUsers, setRecentUsers] = useState<RecentUser[]>([]);
  const [recentPosts, setRecentPosts] = useState<RecentPost[]>([]);
  const [weeklyData,  setWeeklyData] = useState<WeeklyPoint[]>([]);
  const [loading,     setLoading]    = useState(true);
  const [syncing,     setSyncing]    = useState(false);
  const [lastSynced,  setLastSynced] = useState<Date | null>(null);

  const fetchAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setSyncing(true);
    else setLoading(true);

    try {
      const todayStart = Date.now() - 86_400_000;
      const now = Date.now();

      const [usersSnap, postsSnap, statusesSnap, eventsSnap, gamesSnap, connsSnap] =
        await Promise.allSettled([
          getDocs(collection(db, 'users')),
          getDocs(collection(db, 'posts')),
          getDocs(query(collection(db, 'statuses'), where('expiresAt', '>', now))),
          getDocs(collection(db, 'events')),
          getDocs(query(collection(db, 'gameRooms'), where('status', '==', 'playing'))),
          getDocs(collection(db, 'connections')),
        ]);

      const users  = usersSnap.status  === 'fulfilled' ? usersSnap.value.docs  : [];
      const posts  = postsSnap.status  === 'fulfilled' ? postsSnap.value.docs  : [];
      const statuses = statusesSnap.status === 'fulfilled' ? statusesSnap.value.docs : [];
      const events = eventsSnap.status === 'fulfilled' ? eventsSnap.value.docs : [];
      const games  = gamesSnap.status  === 'fulfilled' ? gamesSnap.value.docs  : [];
      const conns  = connsSnap.status  === 'fulfilled' ? connsSnap.value.docs  : [];

      const newToday = users.filter((d) => (d.data().createdAt ?? 0) > todayStart).length;

      setStats({
        totalUsers:      users.length,
        newUsersToday:   newToday,
        totalPosts:      posts.length,
        activeStatuses:  statuses.length,
        totalEvents:     events.length,
        activeGames:     games.length,
        totalConnections: conns.length,
      });

      const allUsers = users.map((d) => ({ uid: d.id, ...d.data() } as RecentUser));
      const allPosts = posts.map((d) => ({ id: d.id, ...d.data() } as RecentPost));

      setRecentUsers(
        allUsers
          .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
          .slice(0, 6),
      );

      setRecentPosts(
        allPosts
          .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
          .slice(0, 5),
      );

      setWeeklyData(buildWeekly(allUsers, allPosts));
      setLastSynced(new Date());
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const STAT_CARDS = [
    { label: 'Total Users',     value: stats.totalUsers,        icon: Users,     color: 'text-blue-600',   bg: 'bg-blue-50',   sub: `+${stats.newUsersToday} today` },
    { label: 'Total Posts',     value: stats.totalPosts,        icon: FileText,  color: 'text-purple-600', bg: 'bg-purple-50', sub: 'all time' },
    { label: 'Active Statuses', value: stats.activeStatuses,    icon: Radio,     color: 'text-primary',    bg: 'bg-red-50',    sub: 'live now' },
    { label: 'Events',          value: stats.totalEvents,       icon: Calendar,  color: 'text-orange-600', bg: 'bg-orange-50', sub: 'created' },
    { label: 'Active Games',    value: stats.activeGames,       icon: Gamepad2,  color: 'text-green-600',  bg: 'bg-green-50',  sub: 'in session' },
    { label: 'Connections',     value: stats.totalConnections,  icon: UserCheck, color: 'text-indigo-600', bg: 'bg-indigo-50', sub: 'total pairs' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {lastSynced && (
            <p className="text-xs text-gray-400 hidden sm:block">
              Last synced {lastSynced.toLocaleTimeString()}
            </p>
          )}
          <button
            onClick={() => fetchAll(true)}
            disabled={syncing}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors disabled:opacity-60"
          >
            <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} />
            {syncing ? 'Syncing…' : 'Sync'}
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {STAT_CARDS.map(({ label, value, icon: Icon, color, bg, sub }) => (
          <div key={label} className="stat-card">
            <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center mb-3`}>
              <Icon size={20} className={color} />
            </div>
            <p className="text-2xl font-bold text-gray-900">{value.toLocaleString()}</p>
            <p className="text-xs font-semibold text-gray-700 mt-0.5">{label}</p>
            <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <div><p className="font-bold text-gray-900">User Growth</p><p className="text-xs text-gray-400">New sign-ups this week</p></div>
            <TrendingUp size={18} className="text-primary" />
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={weeklyData}>
              <defs>
                <linearGradient id="ug" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF4B6E" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#FF4B6E" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }} />
              <Area type="monotone" dataKey="users" stroke="#FF4B6E" strokeWidth={2.5} fill="url(#ug)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <div><p className="font-bold text-gray-900">Post Activity</p><p className="text-xs text-gray-400">Posts created this week</p></div>
            <Activity size={18} className="text-secondary" />
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={weeklyData} barSize={20}>
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }} />
              <Bar dataKey="posts" fill="#6C5CE7" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <p className="font-bold text-gray-900">Recent Sign-ups</p>
            <span className="badge badge-green">{stats.newUsersToday} today</span>
          </div>
          <div className="space-y-3">
            {recentUsers.length === 0
              ? <p className="text-sm text-gray-400">No users yet.</p>
              : recentUsers.map((u) => (
                <div key={u.uid} className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white text-sm font-bold shrink-0">
                    {u.name?.[0]?.toUpperCase() ?? '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{u.name || 'Unknown'}</p>
                    <p className="text-xs text-gray-400">{u.city || 'No city'} · {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</p>
                  </div>
                  <span className="badge badge-gray">New</span>
                </div>
              ))}
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <p className="font-bold text-gray-900">Recent Posts</p>
            <span className="badge badge-purple">{stats.totalPosts} total</span>
          </div>
          <div className="space-y-3">
            {recentPosts.length === 0
              ? <p className="text-sm text-gray-400">No posts yet.</p>
              : recentPosts.map((p) => (
                <div key={p.id} className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 flex items-center justify-center text-lg shrink-0">
                    {p.postType === 'memory' ? '🌟' : p.postType === 'vibe' ? '✨' : p.postType === 'question' ? '🤔' : p.postType === 'achievement' ? '🏆' : '📸'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{p.userName}</p>
                    <p className="text-xs text-gray-400 truncate">{p.caption || '(no caption)'}</p>
                  </div>
                  <span className="text-xs text-gray-400 shrink-0">❤️ {p.likes?.length ?? 0}</span>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

