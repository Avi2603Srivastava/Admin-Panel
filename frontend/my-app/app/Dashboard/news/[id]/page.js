'use client';
import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { getNewsById, updateNews } from '../../../lib/api';
import { useToast } from '../../../lib/useToast';

export default function EditNewsPage() {
  const { id } = useParams();
  const router = useRouter();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const { showToast, ToastContainer } = useToast();

  useEffect(() => {
    getNewsById(id)
      .then((res) => {
        const d = res?.data || res;
        if (!d) return;
        setForm({
          ...d,
          isActive: d.isActive ?? Boolean(d.published),
        });
      })
      .catch(() => showToast('Article not found.', 'error'));
  }, [id]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.title?.trim()) { showToast('Title is required.', 'error'); return; }
    if (!form.content?.trim()) { showToast('Content is required.', 'error'); return; }
    setSaving(true);
    try {
      await updateNews(id, {
        title: form.title,
        category: form.category,
        content: form.content,
        isActive: Boolean(form.isActive),
      });
      showToast('Article updated!', 'success');
      setTimeout(() => router.push('/Dashboard/news'), 800);
    } catch {
      showToast('Failed to update.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <div className="empty-state"><p>Loading…</p></div>;

  return (
    <>
      <div className="page-heading">
        <div>
          <h1 className="page-title">Edit Article</h1>
          <p className="page-sub">ID: {id}</p>
        </div>
        <span className={`badge ${form.isActive ? 'badge-green' : 'badge-yellow'}`}>
          {form.isActive ? 'Published' : 'Draft'}
        </span>
      </div>

      <div className="form-card">
        <div className="form-group">
          <label className="form-label">Title *</label>
          <input className="form-input" value={form.title || ''} onChange={e => set('title', e.target.value)} />
        </div>

        <div className="form-group">
          <label className="form-label">Category</label>
          <input className="form-input" value={form.category || ''} onChange={e => set('category', e.target.value)} />
        </div>

        <div className="form-group">
          <label className="form-label">Content *</label>
          <textarea className="form-textarea" value={form.content || ''} onChange={e => set('content', e.target.value)} />
        </div>

        <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input type="checkbox" id="pub" checked={!!form.isActive} onChange={e => set('isActive', e.target.checked)} style={{ width: 16, height: 16, accentColor: 'var(--accent)' }} />
          <label htmlFor="pub" className="form-label" style={{ margin: 0 }}>Published</label>
        </div>

        <div className="form-actions">
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
          <button className="btn btn-ghost" onClick={() => router.back()}>Cancel</button>
        </div>
      </div>

      <ToastContainer />
    </>
  );
}