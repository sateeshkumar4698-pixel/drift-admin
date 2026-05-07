import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Search, Ban, Trash2, Eye, Download, Wifi } from 'lucide-react';

interface AppUser {
  uid: string;
  name: string;
  phone?: string;
  email?: string;
  city?: string;
  age?: number;
  createdAt?: number;
  banned?: boolean;
  photoURL?: string;
  interests?: string[];
  lookingFor?: string[];
  bio?: string;
  college?: string;
  work?: string;
}

function Avatar({ user }: { user: AppUser }) {
  return (
    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white text-sm font-bold shrink-0">
      {user.name?.[0]?.toUpperCase() ?? '?'}
    </div>
  );
}

function UserDetailModal({ user, onClose, onBanToggle, onDelete }: {
  user: AppUser;
  onClose: () => void;
  onBanToggle: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 z-10 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white text-xl font-bold">
              {user.name?.[0]?.toUpperCase() ?? '?'}
            </div>
            <div>
              <p className="font-bold text-gray-900 text-lg">{user.name}</p>
              <p className="text-sm text-gray-500">{user.city || 'No city'}{user.age ? ` · Age ${user.age}` : ''}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 text-xl font-bold p-1">✕</button>
        </div>

        <div className="space-y-4">
          {/* Status */}
          <div className="flex items-center gap-2">
            {user.banned
              ? <span className="badge badge-red">🚫 Banned</span>
              : <span className="badge badge-green">✓ Active</span>}
            {user.phone && <span className="badge badge-gray">📱 {user.phone}</span>}
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              { label: 'User ID', value: user.uid.slice(0, 16) + '…' },
              { label: 'Joined', value: user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—' },
              { label: 'College', value: user.college || '—' },
              { label: 'Work', value: user.work || '—' },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-50 rounded-xl p-3">
                <p className="text-xs text-gray-400 font-medium">{label}</p>
                <p className="font-semibold text-gray-800 mt-0.5 break-all">{value}</p>
              </div>
            ))}
          </div>

          {/* Bio */}
          {user.bio && (
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs text-gray-400 font-medium mb-1">Bio</p>
              <p className="text-sm text-gray-700">{user.bio}</p>
            </div>
          )}

          {/* Interests */}
          {(user.interests ?? []).length > 0 && (
            <div>
              <p className="text-xs text-gray-400 font-medium mb-2">Interests</p>
              <div className="flex flex-wrap gap-1.5">
                {user.interests!.map((i) => (
                  <span key={i} className="badge badge-purple">{i}</span>
                ))}
              </div>
            </div>
          )}

          {/* Looking For */}
          {(user.lookingFor ?? []).length > 0 && (
            <div>
              <p className="text-xs text-gray-400 font-medium mb-2">Looking For</p>
              <div className="flex flex-wrap gap-1.5">
                {user.lookingFor!.map((l) => (
                  <span key={l} className="badge badge-blue">{l}</span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-6 pt-5 border-t border-gray-100">
          <button
            onClick={onBanToggle}
            className={user.banned ? 'btn-secondary flex items-center gap-2' : 'btn-danger flex items-center gap-2'}
          >
            <Ban size={14} />
            {user.banned ? 'Unban User' : 'Ban User'}
          </button>
          <button
            onClick={onDelete}
            className="btn-danger flex items-center gap-2 ml-auto"
          >
            <Trash2 size={14} />
            Delete Account
          </button>
        </div>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const [users, setUsers]       = useState<AppUser[]>([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [filter, setFilter]     = useState<'all' | 'active' | 'banned'>('all');
  const [selected, setSelected] = useState<AppUser | null>(null);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'users'), (snap) => {
      const list = snap.docs.map((d) => ({ uid: d.id, ...d.data() } as AppUser));
      setUsers(list.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)));
      setLoading(false);
    });
    return unsub;
  }, []);

  async function toggleBan(user: AppUser) {
    await updateDoc(doc(db, 'users', user.uid), { banned: !user.banned });
    setUsers((prev) => prev.map((u) => u.uid === user.uid ? { ...u, banned: !u.banned } : u));
    setSelected((prev) => prev ? { ...prev, banned: !prev.banned } : null);
  }

  async function deleteUser(user: AppUser) {
    if (!confirm(`Delete ${user.name}? This cannot be undone.`)) return;
    await deleteDoc(doc(db, 'users', user.uid));
    setUsers((prev) => prev.filter((u) => u.uid !== user.uid));
    setSelected(null);
  }

  function exportCSV() {
    const headers = ['Name', 'City', 'Age', 'Phone', 'Joined', 'Status'];
    const rows = users.map((u) => [
      u.name, u.city || '', u.age || '', u.phone || '',
      u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '',
      u.banned ? 'Banned' : 'Active',
    ]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'drift_users.csv'; a.click();
  }

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    const matchSearch = !q || u.name?.toLowerCase().includes(q) || u.city?.toLowerCase().includes(q) || u.phone?.includes(q);
    const matchFilter = filter === 'all' || (filter === 'banned' ? !!u.banned : !u.banned);
    return matchSearch && matchFilter;
  });

  return (
    <div className="space-y-5">
      {selected && (
        <UserDetailModal
          user={selected}
          onClose={() => setSelected(null)}
          onBanToggle={() => toggleBan(selected)}
          onDelete={() => deleteUser(selected)}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Users</h1>
          <p className="text-sm text-gray-500 mt-0.5">{users.length} total accounts</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-green-600 bg-green-50 px-3 py-1.5 rounded-full">
            <Wifi size={12} className="animate-pulse" /> Live
          </div>
          <button onClick={exportCSV} className="btn-secondary flex items-center gap-2">
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-9"
            placeholder="Search by name, city, or phone…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
          {(['all', 'active', 'banned'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold capitalize transition-all ${filter === f ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="text-left py-3 px-4 font-semibold text-gray-500 text-xs uppercase tracking-wide">User</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-500 text-xs uppercase tracking-wide">City</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-500 text-xs uppercase tracking-wide">Age</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-500 text-xs uppercase tracking-wide">Joined</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-500 text-xs uppercase tracking-wide">Status</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-500 text-xs uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="py-12 text-center text-gray-400">
                  <div className="flex justify-center"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-gray-400">No users found.</td></tr>
              ) : filtered.map((u) => (
                <tr key={u.uid} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <Avatar user={u} />
                      <div>
                        <p className="font-semibold text-gray-900">{u.name || 'Unknown'}</p>
                        <p className="text-xs text-gray-400">{u.phone || u.uid.slice(0, 12)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-gray-600">{u.city || '—'}</td>
                  <td className="py-3 px-4 text-gray-600">{u.age || '—'}</td>
                  <td className="py-3 px-4 text-gray-400 text-xs">
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                  </td>
                  <td className="py-3 px-4">
                    {u.banned
                      ? <span className="badge badge-red">🚫 Banned</span>
                      : <span className="badge badge-green">✓ Active</span>}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1">
                      <button onClick={() => setSelected(u)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-700" title="View">
                        <Eye size={15} />
                      </button>
                      <button onClick={() => toggleBan(u)} className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500" title={u.banned ? 'Unban' : 'Ban'}>
                        <Ban size={15} />
                      </button>
                      <button onClick={() => deleteUser(u)} className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500" title="Delete">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {!loading && (
        <p className="text-xs text-gray-400 text-right">
          Showing {filtered.length} of {users.length} users
        </p>
      )}
    </div>
  );
}
