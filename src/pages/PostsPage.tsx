import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Search, Trash2, Eye, Wifi } from 'lucide-react';

interface Post {
  id: string;
  userId: string;
  userName: string;
  caption?: string;
  mediaURL?: string;
  postType?: string;
  tags?: string[];
  likes: string[];
  comments: number;
  createdAt: number;
  reactions?: Record<string, string[]>;
  savedBy?: string[];
}

const TYPE_EMOJI: Record<string, string> = {
  moment: '📸', memory: '🌟', vibe: '✨', question: '🤔', achievement: '🏆',
};
const TYPE_COLORS: Record<string, string> = {
  moment: 'badge-blue', memory: 'badge-yellow', vibe: 'badge-purple',
  question: 'badge-green', achievement: 'badge-red',
};

function PostDetailModal({ post, onClose, onDelete }: {
  post: Post; onClose: () => void; onDelete: () => void;
}) {
  const totalReactions = Object.values(post.reactions ?? {}).reduce((s, a) => s + a.length, 0);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 z-10 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="font-bold text-gray-900 text-lg">{post.userName}</p>
            <p className="text-xs text-gray-400">{new Date(post.createdAt).toLocaleString()}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 text-xl font-bold">✕</button>
        </div>
        {post.postType && (
          <span className={`badge ${TYPE_COLORS[post.postType] ?? 'badge-gray'} mb-3 inline-flex`}>
            {TYPE_EMOJI[post.postType]} {post.postType}
          </span>
        )}
        {post.caption && <p className="text-gray-800 mb-4 leading-relaxed">{post.caption}</p>}
        {post.mediaURL && (
          <img src={post.mediaURL} alt="post" className="w-full rounded-xl mb-4 max-h-80 object-cover" />
        )}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-gray-50 rounded-xl p-3 text-center">
            <p className="text-lg font-bold text-gray-900">{post.likes?.length ?? 0}</p>
            <p className="text-xs text-gray-400">Likes</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-3 text-center">
            <p className="text-lg font-bold text-gray-900">{totalReactions}</p>
            <p className="text-xs text-gray-400">Reactions</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-3 text-center">
            <p className="text-lg font-bold text-gray-900">{post.comments}</p>
            <p className="text-xs text-gray-400">Comments</p>
          </div>
        </div>
        {(post.tags ?? []).length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {post.tags!.map((t) => <span key={t} className="badge badge-purple">{t}</span>)}
          </div>
        )}
        <button onClick={onDelete} className="btn-danger w-full flex items-center justify-center gap-2">
          <Trash2 size={14} /> Delete Post
        </button>
      </div>
    </div>
  );
}

export default function PostsPage() {
  const [posts, setPosts]   = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selected, setSelected] = useState<Post | null>(null);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'posts'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Post));
      setPosts(list.sort((a, b) => b.createdAt - a.createdAt));
      setLoading(false);
    });
    return unsub;
  }, []);

  async function deletePost(post: Post) {
    if (!confirm('Delete this post? This cannot be undone.')) return;
    await deleteDoc(doc(db, 'posts', post.id));
    setPosts((prev) => prev.filter((p) => p.id !== post.id));
    setSelected(null);
  }

  const types = ['all', 'moment', 'memory', 'vibe', 'question', 'achievement'];
  const filtered = posts.filter((p) => {
    const q = search.toLowerCase();
    const matchSearch = !q || p.userName?.toLowerCase().includes(q) || p.caption?.toLowerCase().includes(q);
    const matchType = typeFilter === 'all' || (p.postType ?? 'moment') === typeFilter;
    return matchSearch && matchType;
  });

  return (
    <div className="space-y-5">
      {selected && (
        <PostDetailModal post={selected} onClose={() => setSelected(null)} onDelete={() => deletePost(selected)} />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Posts</h1>
          <p className="text-sm text-gray-500 mt-0.5">{posts.length} total posts</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-green-600 bg-green-50 px-3 py-1.5 rounded-full">
          <Wifi size={12} className="animate-pulse" /> Live
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-9" placeholder="Search posts…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1 overflow-x-auto">
          {types.map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize whitespace-nowrap transition-all ${typeFilter === t ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
            >
              {t === 'all' ? '🌐 All' : `${TYPE_EMOJI[t]} ${t}`}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((p) => {
            const totalR = Object.values(p.reactions ?? {}).reduce((s, a) => s + a.length, 0);
            return (
              <div key={p.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                {p.mediaURL && (
                  <img src={p.mediaURL} alt="" className="w-full h-44 object-cover" />
                )}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{p.userName}</p>
                      <p className="text-xs text-gray-400">{new Date(p.createdAt).toLocaleDateString()}</p>
                    </div>
                    {p.postType && (
                      <span className={`badge ${TYPE_COLORS[p.postType] ?? 'badge-gray'} shrink-0`}>
                        {TYPE_EMOJI[p.postType]} {p.postType}
                      </span>
                    )}
                  </div>
                  {p.caption && <p className="text-sm text-gray-600 line-clamp-2 mb-3">{p.caption}</p>}
                  <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                    <div className="flex items-center gap-3 text-xs text-gray-400">
                      <span>❤️ {p.likes?.length ?? 0}</span>
                      <span>💬 {p.comments}</span>
                      {totalR > 0 && <span>🔥 {totalR}</span>}
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => setSelected(p)} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400"><Eye size={14} /></button>
                      <button onClick={() => deletePost(p)} className="p-1.5 hover:bg-red-50 rounded-lg text-red-400"><Trash2 size={14} /></button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="col-span-full py-16 text-center text-gray-400">No posts found.</div>
          )}
        </div>
      )}
    </div>
  );
}
