import React, { useState, useEffect } from 'react';
import { Megaphone, Plus, Trash2, Edit, CheckCircle2, X } from 'lucide-react';
import { fetchAnnouncements, saveAnnouncement, deleteAnnouncement } from '../../../lib/adminService';
import { Announcement } from '../../../types/admin';

export const AnnouncementsPage: React.FC = () => {
  const [items, setItems] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<Partial<Announcement>>({
    title: '🚀 MetaExpress V2.5 Released',
    content: 'We are thrilled to announce Gemini Flash Live capabilities and 3x faster response speeds!',
    type: 'banner',
    target: 'all',
    is_active: true,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const data = await fetchAnnouncements();
    setItems(data);
    setLoading(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing.title || !editing.content) return;
    const ann: Announcement = {
      id: editing.id || `ann_${Date.now()}`,
      title: editing.title,
      content: editing.content,
      type: editing.type || 'banner',
      target: editing.target || 'all',
      is_active: editing.is_active ?? true,
      created_at: editing.created_at || new Date().toISOString(),
    };

    await saveAnnouncement(ann);
    await loadData();
    setModalOpen(false);
  };

  const handleDelete = async (id: string) => {
    await deleteAnnouncement(id);
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#09090b] border border-zinc-800 p-6 rounded-2xl">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold mb-1">
            <Megaphone className="w-3.5 h-3.5" /> Site Broadcast System
          </div>
          <h1 className="text-2xl font-bold text-zinc-100">Announcements & Maintenance Banners</h1>
          <p className="text-xs text-zinc-400">
            Publish site-wide banner notices, product updates, system outage warnings, and popup alerts.
          </p>
        </div>

        <button
          onClick={() => {
            setEditing({
              title: '⚡ System Upgrade Notice',
              content: 'Scheduled maintenance this Sunday at 02:00 UTC.',
              type: 'banner',
              target: 'all',
              is_active: true,
            });
            setModalOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-lg shadow-blue-600/30 transition flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Create Broadcast
        </button>
      </div>

      <div className="space-y-4">
        {items.map((ann) => (
          <div
            key={ann.id}
            className="bg-[#09090b] border border-zinc-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-zinc-100">{ann.title}</span>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                    ann.type === 'popup'
                      ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                      : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                  }`}
                >
                  {ann.type}
                </span>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    ann.is_active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-500'
                  }`}
                >
                  {ann.is_active ? 'Active' : 'Draft / Off'}
                </span>
              </div>
              <p className="text-xs text-zinc-300">{ann.content}</p>
              <div className="text-[11px] text-zinc-500 font-mono">
                Audience: <span className="text-zinc-400 capitalize">{ann.target}</span> • Created:{' '}
                {new Date(ann.created_at).toLocaleDateString()}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  setEditing(ann);
                  setModalOpen(true);
                }}
                className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium"
              >
                <Edit className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => handleDelete(ann.id)}
                className="p-2 rounded-xl bg-zinc-800 hover:bg-rose-500/20 text-zinc-300 hover:text-rose-400 text-xs font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#09090b] border border-zinc-800 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-zinc-100">
                {editing.id ? 'Edit Announcement' : 'Create Broadcast'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Title</label>
                <input
                  type="text"
                  value={editing.title || ''}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Message Body</label>
                <textarea
                  rows={3}
                  value={editing.content || ''}
                  onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Display Style</label>
                  <select
                    value={editing.type || 'banner'}
                    onChange={(e) => setEditing({ ...editing, type: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                  >
                    <option value="banner">Top Banner</option>
                    <option value="popup">Modal Popup</option>
                    <option value="maintenance">Maintenance Notice</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Target Audience</label>
                  <select
                    value={editing.target || 'all'}
                    onChange={(e) => setEditing({ ...editing, target: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white"
                  >
                    <option value="all">All Visitors & Users</option>
                    <option value="users_only">Logged-in Users Only</option>
                    <option value="paid_only">Paid Subscribers Only</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer pt-2">
                <input
                  type="checkbox"
                  checked={editing.is_active ?? true}
                  onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
                  className="rounded border-zinc-700 text-blue-600"
                />
                <span>Broadcast Is Active</span>
              </label>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
                >
                  Publish Announcement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
