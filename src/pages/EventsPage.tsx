import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Trash2, CheckCircle, XCircle, MapPin, Calendar, Wifi } from 'lucide-react';

interface AppEvent {
  id: string;
  title: string;
  description?: string;
  location?: string;
  date?: number;
  createdBy?: string;
  creatorName?: string;
  maxAttendees?: number;
  attendees?: string[];
  category?: string;
  status?: 'pending' | 'approved' | 'rejected';
  coverURL?: string;
  createdAt?: number;
}

const CAT_COLORS: Record<string, string> = {
  sports: 'badge-green', music: 'badge-purple', food: 'badge-yellow',
  social: 'badge-blue', gaming: 'badge-red', education: 'badge-gray',
};

export default function EventsPage() {
  const [events, setEvents] = useState<AppEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'events'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as AppEvent));
      setEvents(list.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)));
      setLoading(false);
    });
    return unsub;
  }, []);

  async function setStatus(event: AppEvent, status: 'approved' | 'rejected') {
    await updateDoc(doc(db, 'events', event.id), { status });
    setEvents((prev) => prev.map((e) => e.id === event.id ? { ...e, status } : e));
  }

  async function deleteEvent(event: AppEvent) {
    if (!confirm('Delete this event?')) return;
    await deleteDoc(doc(db, 'events', event.id));
    setEvents((prev) => prev.filter((e) => e.id !== event.id));
  }

  const displayed = events.filter((e) => filter === 'all' || (e.status ?? 'pending') === filter);
  const counts = { pending: 0, approved: 0, rejected: 0 };
  events.forEach((e) => { const s = (e.status ?? 'pending') as keyof typeof counts; counts[s]++; });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Events</h1>
          <p className="text-sm text-gray-500 mt-0.5">{events.length} total · {counts.pending} pending review</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-green-600 bg-green-50 px-3 py-1.5 rounded-full">
          <Wifi size={12} className="animate-pulse" /> Live
        </div>
      </div>

      {/* Stats pills */}
      <div className="flex gap-2 flex-wrap">
        <div className="badge badge-yellow">⏳ {counts.pending} Pending</div>
        <div className="badge badge-green">✓ {counts.approved} Approved</div>
        <div className="badge badge-red">✕ {counts.rejected} Rejected</div>
      </div>

      {/* Filter */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold capitalize transition-all ${filter === f ? 'bg-white shadow text-gray-900' : 'text-gray-500'}`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="space-y-3">
          {displayed.map((e) => (
            <div key={e.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <div className="flex items-start gap-4">
                {e.coverURL ? (
                  <img src={e.coverURL} alt="" className="w-16 h-16 rounded-xl object-cover shrink-0" />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center text-2xl shrink-0">
                    🎉
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-gray-900">{e.title}</p>
                      <p className="text-sm text-gray-500 mt-0.5">by {e.creatorName || 'Unknown'}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {(e.status ?? 'pending') === 'pending' && (
                        <>
                          <button onClick={() => setStatus(e, 'approved')} className="p-1.5 hover:bg-green-50 rounded-lg text-green-500" title="Approve">
                            <CheckCircle size={18} />
                          </button>
                          <button onClick={() => setStatus(e, 'rejected')} className="p-1.5 hover:bg-red-50 rounded-lg text-red-400" title="Reject">
                            <XCircle size={18} />
                          </button>
                        </>
                      )}
                      <button onClick={() => deleteEvent(e)} className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-400" title="Delete">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {e.description && (
                    <p className="text-sm text-gray-600 mt-1.5 line-clamp-2">{e.description}</p>
                  )}

                  <div className="flex items-center flex-wrap gap-3 mt-3 text-xs text-gray-400">
                    {e.location && (
                      <span className="flex items-center gap-1"><MapPin size={11} />{e.location}</span>
                    )}
                    {e.date && (
                      <span className="flex items-center gap-1"><Calendar size={11} />{new Date(e.date).toLocaleDateString()}</span>
                    )}
                    <span>👥 {(e.attendees ?? []).length}/{e.maxAttendees ?? '∞'} attendees</span>
                    {e.category && <span className={`badge ${CAT_COLORS[e.category] ?? 'badge-gray'}`}>{e.category}</span>}
                    <span className={`badge ${
                      (e.status ?? 'pending') === 'approved' ? 'badge-green'
                      : (e.status ?? 'pending') === 'rejected' ? 'badge-red'
                      : 'badge-yellow'
                    }`}>
                      {e.status ?? 'pending'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
          {displayed.length === 0 && (
            <div className="py-16 text-center text-gray-400">No events found.</div>
          )}
        </div>
      )}
    </div>
  );
}
