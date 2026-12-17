import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Compass,
  Edit3,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  Check,
  X,
} from "lucide-react";

function groupByDate(conversations) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 86400000;
  const weekStart = todayStart - 6 * 86400000;

  const groups = { Today: [], Yesterday: [], "This Week": [], Earlier: [] };
  conversations.forEach(c => {
    const ts = c.updated_at ? new Date(c.updated_at).getTime() : 0;
    if (ts >= todayStart) groups.Today.push(c);
    else if (ts >= yesterdayStart) groups.Yesterday.push(c);
    else if (ts >= weekStart) groups["This Week"].push(c);
    else groups.Earlier.push(c);
  });
  return Object.entries(groups).filter(([, list]) => list.length > 0);
}

function formatDate(iso) {
  if (!iso) return "Unknown date";
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function SailmapView({
  api,
  activeConversationId,
  onSelectConversation,
  onNewVoyage,
}) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [actionError, setActionError] = useState("");

  const loadConversations = useCallback(async () => {
    setLoading(true);
    setActionError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (includeArchived) params.set("include_archived", "true");
      const data = await api(`/conversations?${params.toString()}`);
      setConversations(data);
    } catch (err) {
      setConversations([]);
      setActionError(err?.message || "Could not load your Sailmap voyages.");
    } finally {
      setLoading(false);
    }
  }, [api, search, includeArchived]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const grouped = useMemo(() => groupByDate(conversations), [conversations]);

  const handleRename = async id => {
    const title = editTitle.trim();
    if (!title) return;
    setActionError("");
    try {
      await api(`/conversations/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ title }),
      });
      setEditingId(null);
      loadConversations();
    } catch (err) {
      setActionError(err?.message || "Failed to rename voyage.");
    }
  };

  const handleArchiveToggle = async conv => {
    setActionError("");
    try {
      await api(`/conversations/${conv.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_archived: !conv.is_archived }),
      });
      loadConversations();
    } catch (err) {
      setActionError(err?.message || "Failed to update voyage archive state.");
    }
  };

  const handleDelete = async id => {
    setActionError("");
    try {
      await api(`/conversations/${id}`, { method: "DELETE" });
      setConfirmDeleteId(null);
      loadConversations();
    } catch (err) {
      setActionError(err?.message || "Failed to delete voyage.");
    }
  };

  return (
    <main className="content-page parchment-page sailmap-parchment">
      {/* Stationary Hand-Drawn Sea Chart Backdrop */}
      <svg className="sailmap-chart-bg" viewBox="0 0 800 420" preserveAspectRatio="none" aria-hidden="true">
        <path d="M40 90 Q180 40 310 110 T580 95 T750 150" fill="none" stroke="rgba(139, 98, 45, 0.25)" strokeWidth="2" strokeDasharray="7 6" />
        <path d="M80 280 Q240 230 390 295 T710 250" fill="none" stroke="rgba(139, 98, 45, 0.22)" strokeWidth="2" strokeDasharray="5 6" />
        <circle cx="140" cy="110" r="24" fill="rgba(139, 175, 118, 0.16)" stroke="rgba(112, 75, 36, 0.25)" />
        <circle cx="620" cy="270" r="32" fill="rgba(139, 175, 118, 0.16)" stroke="rgba(112, 75, 36, 0.25)" />
      </svg>

      <div className="page-heading sailmap-head">
        <div>
          <small>GRAND LINE NAVIGATION CHART</small>
          <h1>Sailmap — Voyage History</h1>
        </div>
        <button type="button" className="primary" onClick={onNewVoyage}>
          <Plus size={15} /> New Voyage
        </button>
      </div>

      <section className="df-toolbar sailmap-toolbar">
        <div className="df-search-box">
          <Search size={16} />
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search past voyages by title..."
            aria-label="Search voyages"
          />
        </div>
        <label className="sailmap-archive-toggle">
          <input
            type="checkbox"
            checked={includeArchived}
            onChange={e => setIncludeArchived(e.target.checked)}
          />
          <span>Show Archived Voyages</span>
        </label>
      </section>

      {actionError && (
        <p className="df-equip-error" role="alert">
          {actionError}
        </p>
      )}

      {loading ? (
        <p className="sailmap-status">Charting sea routes...</p>
      ) : grouped.length === 0 ? (
        <div className="df-empty-state">
          <Compass size={28} />
          <p>No voyages charted yet. Start a New Voyage to set sail!</p>
        </div>
      ) : (
        <div className="sailmap-groups">
          {grouped.map(([groupName, list]) => (
            <section key={groupName} className="sailmap-group">
              <h2 className="sailmap-group-title">{groupName}</h2>
              <div className="sailmap-voyage-grid">
                {list.map(conv => {
                  const isActive = activeConversationId === conv.id;
                  const isEditing = editingId === conv.id;
                  const isConfirming = confirmDeleteId === conv.id;

                  return (
                    <article
                      key={conv.id}
                      className={`sailmap-voyage-card ${isActive ? "active" : ""} ${conv.is_archived ? "archived" : ""}`}
                    >
                      <div className="sailmap-card-top">
                        <span className="df-plate-mini">Voyage #{conv.id}</span>
                        <span className="sailmap-date">{formatDate(conv.updated_at)}</span>
                      </div>

                      {isEditing ? (
                        <div className="sailmap-edit-row">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={e => setEditTitle(e.target.value)}
                            aria-label="Rename voyage"
                          />
                          <button type="button" className="primary" onClick={() => handleRename(conv.id)} aria-label="Save title">
                            <Check size={14} />
                          </button>
                          <button type="button" className="outline" onClick={() => setEditingId(null)} aria-label="Cancel rename">
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <h3 className="sailmap-voyage-title" onClick={() => onSelectConversation(conv.id)}>
                          {conv.title || `Voyage #${conv.id}`}
                        </h3>
                      )}

                      <div className="sailmap-card-actions">
                        <button
                          type="button"
                          className="primary"
                          onClick={() => onSelectConversation(conv.id)}
                        >
                          <MessageSquare size={13} /> {isActive ? "Active" : "Resume"}
                        </button>
                        <button
                          type="button"
                          className="outline"
                          onClick={() => {
                            setEditingId(conv.id);
                            setEditTitle(conv.title || `Voyage #${conv.id}`);
                          }}
                          title="Rename voyage"
                          aria-label="Rename voyage"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          className="outline"
                          onClick={() => handleArchiveToggle(conv)}
                          title={conv.is_archived ? "Restore voyage" : "Archive voyage"}
                          aria-label={conv.is_archived ? "Restore voyage" : "Archive voyage"}
                        >
                          {conv.is_archived ? <ArchiveRestore size={13} /> : <Archive size={13} />}
                        </button>
                        {isConfirming ? (
                          <button
                            type="button"
                            className="df-clear-btn"
                            onClick={() => handleDelete(conv.id)}
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="outline"
                            onClick={() => setConfirmDeleteId(conv.id)}
                            title="Delete voyage"
                            aria-label="Delete voyage"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
