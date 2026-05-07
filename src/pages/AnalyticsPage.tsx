import React, { useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Wifi } from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

interface DataPoint { label: string; value: number; }

function groupByDay(items: { createdAt?: number }[], days = 14): { day: string; count: number }[] {
  const now = Date.now();
  const result: { day: string; count: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const start = now - (i + 1) * 86400000;
    const end   = now - i * 86400000;
    const day   = new Date(end).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
    const count = items.filter((x) => (x.createdAt ?? 0) >= start && (x.createdAt ?? 0) < end).length;
    result.push({ day, count });
  }
  return result;
}

function computeAnalytics(
  users: Record<string, any>[],
  posts: Record<string, any>[],
) {
  const userGrowth    = groupByDay(users);
  const postActivity  = groupByDay(posts);

  const cities: Record<string, number> = {};
  users.forEach((u) => { if (u.city) cities[u.city] = (cities[u.city] ?? 0) + 1; });
  const cityData = Object.entries(cities).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([label, value]) => ({ label, value }));

  const ages: Record<string, number> = { '18-22': 0, '23-27': 0, '28-32': 0, '33-40': 0, '40+': 0 };
  users.forEach((u) => {
    const age = u.age ?? 0;
    if (age >= 18 && age <= 22)      ages['18-22']++;
    else if (age >= 23 && age <= 27) ages['23-27']++;
    else if (age >= 28 && age <= 32) ages['28-32']++;
    else if (age >= 33 && age <= 40) ages['33-40']++;
    else if (age > 40)               ages['40+']++;
  });
  const ageData = Object.entries(ages).map(([label, value]) => ({ label, value }));

  const lf: Record<string, number> = {};
  users.forEach((u) => (u.lookingFor ?? []).forEach((f: string) => { lf[f] = (lf[f] ?? 0) + 1; }));
  const lookingForData = Object.entries(lf).map(([label, value]) => ({ label, value }));

  const pt: Record<string, number> = {};
  posts.forEach((p) => { const t = p.postType ?? 'moment'; pt[t] = (pt[t] ?? 0) + 1; });
  const postTypeData = Object.entries(pt).map(([label, value]) => ({
    label: label.charAt(0).toUpperCase() + label.slice(1), value,
  }));

  return { userGrowth, postActivity, cityData, ageData, lookingForData, postTypeData };
}

const COLORS = ['#FF4B6E', '#6C5CE7', '#00B894', '#FDCB6E', '#0984E3', '#E17055'];

export default function AnalyticsPage() {
  const [userGrowth,    setUserGrowth]    = useState<{ day: string; count: number }[]>([]);
  const [postActivity,  setPostActivity]  = useState<{ day: string; count: number }[]>([]);
  const [cityData,      setCityData]      = useState<DataPoint[]>([]);
  const [ageData,       setAgeData]       = useState<DataPoint[]>([]);
  const [lookingForData, setLookingForData] = useState<DataPoint[]>([]);
  const [postTypeData,  setPostTypeData]  = useState<DataPoint[]>([]);
  const [loading, setLoading]             = useState(true);

  // Hold raw data so either snapshot can trigger a recompute
  const rawUsers = React.useRef<Record<string, any>[]>([]);
  const rawPosts = React.useRef<Record<string, any>[]>([]);
  const usersReady = React.useRef(false);
  const postsReady = React.useRef(false);

  function recompute() {
    if (!usersReady.current || !postsReady.current) return;
    const { userGrowth, postActivity, cityData, ageData, lookingForData, postTypeData } =
      computeAnalytics(rawUsers.current, rawPosts.current);
    setUserGrowth(userGrowth);
    setPostActivity(postActivity);
    setCityData(cityData);
    setAgeData(ageData);
    setLookingForData(lookingForData);
    setPostTypeData(postTypeData);
    setLoading(false);
  }

  useEffect(() => {
    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      rawUsers.current = snap.docs.map((d) => d.data());
      usersReady.current = true;
      recompute();
    });
    const unsubPosts = onSnapshot(collection(db, 'posts'), (snap) => {
      rawPosts.current = snap.docs.map((d) => d.data());
      postsReady.current = true;
      recompute();
    });
    return () => { unsubUsers(); unsubPosts(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-sm text-gray-500 mt-0.5">Last 14 days · Live data from Firebase</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-green-600 bg-green-50 px-3 py-1.5 rounded-full">
          <Wifi size={12} className="animate-pulse" /> Live
        </div>
      </div>

      {/* Growth charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="stat-card">
          <p className="font-bold text-gray-900 mb-1">User Growth</p>
          <p className="text-xs text-gray-400 mb-4">New sign-ups per day</p>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={userGrowth}>
              <defs>
                <linearGradient id="ug" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF4B6E" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#FF4B6E" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#9CA3AF' }} axisLine={false} tickLine={false} interval={2} />
              <YAxis hide allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }} />
              <Area type="monotone" dataKey="count" name="New Users" stroke="#FF4B6E" strokeWidth={2.5} fill="url(#ug)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="stat-card">
          <p className="font-bold text-gray-900 mb-1">Post Activity</p>
          <p className="text-xs text-gray-400 mb-4">Posts created per day</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={postActivity} barSize={14}>
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#9CA3AF' }} axisLine={false} tickLine={false} interval={2} />
              <YAxis hide allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }} />
              <Bar dataKey="count" name="Posts" fill="#6C5CE7" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Distribution charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* City */}
        <div className="stat-card lg:col-span-2">
          <p className="font-bold text-gray-900 mb-4">Users by City</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={cityData} layout="vertical" barSize={14}>
              <XAxis type="number" hide />
              <YAxis dataKey="label" type="category" tick={{ fontSize: 11, fill: '#6B7280' }} width={90} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: 12 }} />
              <Bar dataKey="value" name="Users" fill="#0984E3" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Post types */}
        <div className="stat-card">
          <p className="font-bold text-gray-900 mb-4">Post Types</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={postTypeData} dataKey="value" nameKey="label" cx="50%" cy="50%" outerRadius={70} paddingAngle={3}>
                {postTypeData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 12, border: 'none', fontSize: 12 }} />
              <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Age distribution */}
        <div className="stat-card">
          <p className="font-bold text-gray-900 mb-4">Age Distribution</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={ageData} dataKey="value" nameKey="label" cx="50%" cy="50%" outerRadius={70} paddingAngle={3}>
                {ageData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 12, border: 'none', fontSize: 12 }} />
              <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Looking for */}
      {lookingForData.length > 0 && (
        <div className="stat-card">
          <p className="font-bold text-gray-900 mb-4">User Intent (Looking For)</p>
          <div className="flex flex-wrap gap-3">
            {lookingForData.map(({ label, value }, i) => (
              <div
                key={label}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold"
                style={{ backgroundColor: COLORS[i % COLORS.length] + '18', color: COLORS[i % COLORS.length] }}
              >
                <span className="text-lg">
                  {label === 'friends' ? '👫' : label === 'dating' ? '💘' : label === 'networking' ? '💼' : label === 'events' ? '🎉' : '✨'}
                </span>
                <span className="capitalize">{label}</span>
                <span className="bg-white/60 px-2 py-0.5 rounded-full text-xs">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
