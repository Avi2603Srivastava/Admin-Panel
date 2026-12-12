"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getNews, deleteNews } from "../../lib/api";
import { useToast } from "../../lib/useToast";

export default function NewsPage() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast, ToastContainer } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await getNews();
      setNews(Array.isArray(res) ? res : []);
    } catch {
      showToast("Failed to load articles.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    getNews()
      .then((res) => {
        if (active) setNews(Array.isArray(res) ? res : []);
      })
      .catch(() => {
        if (active) showToast("Failed to load articles.", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const handleDelete = async (id) => {
    if (!confirm("Delete this article?")) return;
    try {
      await deleteNews(id);
      showToast("Article deleted.", "success");
      load();
    } catch {
      showToast("Failed to delete.", "error");
    }
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <h1 className="page-title">News</h1>
          <p className="page-sub">{news.length} articles total</p>
        </div>
        <Link href="/Dashboard/news/add" className="btn btn-primary">
          + Add Article
        </Link>
      </div>

      <div className="table-card">
        {loading ? (
          <div className="empty-state">
            <p>Loading…</p>
          </div>
        ) : news.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📰</div>
            <h3>No articles yet</h3>
            <p>Click &quot;Add Article&quot; to publish your first piece.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {news.map((item) => {
                const isPublished = item.isActive ?? item.published;
                return (
                <tr key={item._id}>
                  <td
                    style={{
                      fontWeight: 500,
                      maxWidth: 260,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {item.title}
                  </td>
                  <td>
                    {item.category ? (
                      <span className="badge badge-blue">{item.category}</span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td>
                    <span
                      className={`badge ${isPublished ? "badge-green" : "badge-yellow"}`}
                    >
                      {isPublished ? "Published" : "Draft"}
                    </span>
                  </td>
                  <td className="text-muted">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    <div className="flex-row" style={{ gap: 6 }}>
                      <Link
                        href={`/Dashboard/news/${item._id}`}
                        className="btn btn-ghost"
                        style={{ padding: "4px 10px", fontSize: 12 }}
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => handleDelete(item._id)}
                        className="btn btn-danger"
                        style={{ padding: "4px 10px", fontSize: 12 }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <ToastContainer />
    </>
  );
}
