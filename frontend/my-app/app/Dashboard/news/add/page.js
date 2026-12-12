'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createNews } from '../../../lib/api';
import { useToast } from '../../../lib/useToast';

const INITIAL = { title: '', content: '', category: '', isActive: false };

export default function AddNewsPage() {
  const [form, setForm]       = useState(INITIAL);
  const [saving, setSaving]   = useState(false);
  const router = useRouter();
  const { showToast, ToastContainer } = useToast();

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.title.trim()) { showToast('Title is required.', 'error'); return; }
    if (!form.content.trim()) { showToast('Content is required.', 'error'); return; }
    setSaving(true);
    try {
      await createNews(form);
      showToast('Article created!', 'success');
      setTimeout(() => router.push('/Dashboard/news'), 800);
    } catch {
      showToast('Failed to create article.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <h1 className="page-title">Add Article</h1>
          <p className="page-sub">Create a new news article</p>
        </div>
      </div>

      <div className="form-card">
        <div className="form-group">
          <label className="form-label">Title *</label>
          <input className="form-input" placeholder="Article headline…" value={form.title} onChange={e => set('title', e.target.value)} />
        </div>

        <div className="form-group">
          <label className="form-label">Category</label>
          <input className="form-input" placeholder="e.g. Technology, Sports…" value={form.category} onChange={e => set('category', e.target.value)} />
        </div>

        <div className="form-group">
          <label className="form-label">Content *</label>
          <textarea className="form-textarea" placeholder="Write the full article…" value={form.content} onChange={e => set('content', e.target.value)} />
        </div>

        <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input type="checkbox" id="pub" checked={form.isActive} onChange={e => set('isActive', e.target.checked)} style={{ width: 16, height: 16, accentColor: 'var(--accent)' }} />
          <label htmlFor="pub" className="form-label" style={{ margin: 0 }}>Publish immediately</label>
        </div>

        <div className="form-actions">
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : 'Create Article'}
          </button>
          <button className="btn btn-ghost" onClick={() => router.back()}>Cancel</button>
        </div>
      </div>

      <ToastContainer />
    </>
  );
}