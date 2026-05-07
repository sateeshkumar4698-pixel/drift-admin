import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, addDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Send, Bell, Users, User, Wifi } from 'lucide-react';

interface AppUser { uid: string; name: string; city?: string; }
interface NotifLog {
  id: string; title: string; body: string; target: string;
  sentAt: number; count: number;
  status?: 'queued' | 'sent' | 'failed';
  sentCount?: number;
  processedAt?: { seconds: number } | null;
}

const QUICK_TEMPLATES = [
  { title: '🔥 New Feature Alert', body: 'Something exciting just dropped on Drift. Check it out now!' },
  { title: '👋 Miss you on Drift!', body: 'Your connections are waiting — come say hi today.' },
  { title: '🎮 New game added!', body: 'UNO, Chess & Stake It are now live on the Play tab.' },
  { title: '✨ Weekend Vibes', body: "It's the weekend — share your vibe on Drift!" },
  { title: '🔔 You have new activity', body: 'Someone viewed your profile. Go check your Discover feed.' },
];

export default function NotificationsPage() {
  const [users, setUsers]       = useState<AppUser[]>([]);
  const [target, setTarget]     = useState<'all' | 'specific'>('all');
  const [selectedUid, setSelectedUid] = useState('');
  const [title, setTitle]       = useState('');
  const [body, setBody]         = useState('');
  const [logs, setLogs]         = useState<NotifLog[]>([]);
  const [sending, setSending]   = useState(false);
  const [sent, setSent]         = useState(false);

  useEffect(() => {
    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      setUsers(snap.docs.map((d) => ({ uid: d.id, ...d.data() } as AppUser)));
    });
    const unsubLogs = onSnapshot(collection(db, 'adminNotifications'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as NotifLog));
      setLogs(list.sort((a, b) => b.sentAt - a.sentAt));
    });
    return () => { unsubUsers(); unsubLogs(); };
  }, []);

  async function handleSend() {
    if (!title.trim() || !body.trim()) return;
    setSending(true);
    try {
      // Store notification intent in Firestore
      // Your backend / Firebase Functions would pick this up and send via FCM
      const log = {
        title: title.trim(),
        body: body.trim(),
        target: target === 'all' ? 'all' : selectedUid,
        sentAt: Date.now(),
        count: target === 'all' ? users.length : 1,
        status: 'queued',
      };
      await addDoc(collection(db, 'adminNotifications'), log);
      setSent(true);
      setTimeout(() => setSent(false), 3000);
      setTitle('');
      setBody('');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-sm text-gray-500 mt-0.5">Send push notifications to your users</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-green-600 bg-green-50 px-3 py-1.5 rounded-full">
          <Wifi size={12} className="animate-pulse" /> Live
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Composer */}
        <div className="stat-card space-y-4">
          <div className="flex items-center gap-2">
            <Bell size={18} className="text-primary" />
            <p className="font-bold text-gray-900">Compose Notification</p>
          </div>

          {/* Target */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Send To</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setTarget('all')}
                className={`flex items-center gap-2 p-3 rounded-xl border-2 text-sm font-semibold transition-all ${target === 'all' ? 'border-primary bg-primary/5 text-primary' : 'border-gray-200 text-gray-600'}`}
              >
                <Users size={16} /> All Users ({users.length})
              </button>
              <button
                onClick={() => setTarget('specific')}
                className={`flex items-center gap-2 p-3 rounded-xl border-2 text-sm font-semibold transition-all ${target === 'specific' ? 'border-primary bg-primary/5 text-primary' : 'border-gray-200 text-gray-600'}`}
              >
                <User size={16} /> Specific User
              </button>
            </div>
          </div>

          {target === 'specific' && (
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1.5">Select User</p>
              <select
                className="input"
                value={selectedUid}
                onChange={(e) => setSelectedUid(e.target.value)}
              >
                <option value="">Choose a user…</option>
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>{u.name} {u.city ? `· ${u.city}` : ''}</option>
                ))}
              </select>
            </div>
          )}

          {/* Quick templates */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Quick Templates</p>
            <div className="space-y-1.5">
              {QUICK_TEMPLATES.map((t) => (
                <button
                  key={t.title}
                  onClick={() => { setTitle(t.title); setBody(t.body); }}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-gray-50 border border-gray-100 transition-colors"
                >
                  <p className="font-semibold text-gray-800">{t.title}</p>
                  <p className="text-gray-400 text-xs truncate">{t.body}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Title & body */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Title</label>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Notification title" maxLength={60} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Message</label>
            <textarea
              className="input resize-none"
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Notification body…"
              maxLength={200}
            />
            <p className="text-xs text-gray-400 text-right mt-1">{body.length}/200</p>
          </div>

          {/* Preview */}
          {(title || body) && (
            <div className="bg-gray-900 rounded-xl p-3 text-white">
              <p className="text-xs text-gray-400 mb-1.5">Preview</p>
              <div className="flex items-start gap-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center shrink-0 text-sm">⚡</div>
                <div>
                  <p className="text-sm font-semibold">{title || 'Title'}</p>
                  <p className="text-xs text-gray-300 mt-0.5">{body || 'Body text here…'}</p>
                </div>
              </div>
            </div>
          )}

          <button
            onClick={handleSend}
            disabled={!title.trim() || !body.trim() || sending || (target === 'specific' && !selectedUid)}
            className={`btn-primary w-full flex items-center justify-center gap-2 py-3 rounded-xl ${sent ? 'bg-green-500' : ''}`}
          >
            {sending ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Sending…</>
            ) : sent ? (
              <>✓ Notification Queued!</>
            ) : (
              <><Send size={16} /> Send Notification</>
            )}
          </button>

          <p className="text-xs text-gray-400 text-center">
            Notifications are queued in Firestore and sent via Firebase Cloud Messaging.<br />
            Deploy a Cloud Function to process the <code className="bg-gray-100 px-1 rounded">adminNotifications</code> collection.
          </p>
        </div>

        {/* Sent log */}
        <div className="stat-card">
          <p className="font-bold text-gray-900 mb-4">Notification History</p>
          {logs.length === 0 ? (
            <p className="text-sm text-gray-400">No notifications sent yet.</p>
          ) : (
            <div className="space-y-3">
              {logs.map((log) => (
                <div key={log.id} className="border border-gray-100 rounded-xl p-3">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <p className="font-semibold text-gray-900 text-sm">{log.title}</p>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="badge badge-blue">{log.target === 'all' ? `👥 ${log.sentCount ?? log.count}` : '👤 1'}</span>
                      {log.status === 'sent' && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-green-100 text-green-700">✓ SENT</span>
                      )}
                      {log.status === 'queued' && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 animate-pulse">⏳ QUEUED</span>
                      )}
                      {log.status === 'failed' && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700">✗ FAILED</span>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{log.body}</p>
                  <div className="flex items-center justify-between mt-2">
                    <p className="text-xs text-gray-400">{new Date(log.sentAt).toLocaleString()}</p>
                    {log.status === 'sent' && log.processedAt && (
                      <p className="text-xs text-gray-400">
                        Delivered {new Date(log.processedAt.seconds * 1000).toLocaleTimeString()}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
