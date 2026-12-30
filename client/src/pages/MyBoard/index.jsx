import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  StickyNote, Plus, Search, Pin, Pencil, Trash2,
  ArrowLeft, ArrowRight, AlertCircle, RefreshCw, GripVertical
} from 'lucide-react';
import { notesApi } from '../../api';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/Loader';
import './MyBoard.css';

const NOTE_COLORS = [
  { key: 'default', label: 'White' },
  { key: 'yellow',  label: 'Yellow' },
  { key: 'blue',    label: 'Blue' },
  { key: 'green',   label: 'Green' },
  { key: 'pink',    label: 'Pink' },
  { key: 'purple',  label: 'Purple' },
  { key: 'orange',  label: 'Orange' },
];

const INITIAL_FORM = {
  title: '',
  content: '',
  color: 'yellow',
  pinned: false,
};

export default function MyBoard() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [colorFilter, setColorFilter] = useState('');
  const [search, setSearch] = useState('');
  const [draggedId, setDraggedId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (colorFilter) params.color = colorFilter;
      if (search.trim()) params.search = search.trim();
      const res = await notesApi.getAll(params);
      setNotes(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load board notes');
    } finally {
      setLoading(false);
    }
  }, [colorFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (note) => {
    setEditingId(note._id);
    setForm({
      title: note.title || '',
      content: note.content || '',
      color: note.color || 'default',
      pinned: Boolean(note.pinned),
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() && !form.content.trim()) {
      setFormErrors({ title: 'Add a title or note content' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim() || 'Untitled Note',
        content: form.content.trim(),
        color: form.color,
        pinned: form.pinned,
      };
      if (editingId) {
        await notesApi.update(editingId, payload);
        toast.success('Note updated');
      } else {
        await notesApi.create(payload);
        toast.success('Note added to board');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Could not save note');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePin = async (note) => {
    try {
      await notesApi.update(note._id, { pinned: !note.pinned });
      toast.success(note.pinned ? 'Unpinned' : 'Pinned to top');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to update note');
    }
  };

  const handleDelete = async (note) => {
    if (!window.confirm(`Delete note "${note.title}"?`)) return;
    try {
      await notesApi.remove(note._id);
      toast.success('Note deleted');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to delete note');
    }
  };

  const persistOrder = async (reorderedList) => {
    setNotes(reorderedList);
    try {
      const res = await notesApi.reorder(reorderedList.map((n) => n._id));
      if (!colorFilter && !search.trim() && res?.data) {
        setNotes(res.data);
      }
    } catch (err) {
      toast.error(err.message || 'Could not save new note order');
      loadData();
    }
  };

  const handleMove = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= notes.length) return;
    // Keep pinned and unpinned groups cleanly ordered
    if (notes[index].pinned !== notes[targetIndex].pinned) {
      toast('Pin or unpin notes to move across sections');
      return;
    }
    const next = [...notes];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    persistOrder(next);
  };

  const handleDrop = (targetId) => {
    if (!draggedId || draggedId === targetId) return;
    const fromIndex = notes.findIndex((n) => n._id === draggedId);
    const toIndex = notes.findIndex((n) => n._id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;
    if (notes[fromIndex].pinned !== notes[toIndex].pinned) {
      toast('Pin or unpin notes to move between pinned and regular groups');
      return;
    }
    const next = [...notes];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setDraggedId(null);
    persistOrder(next);
  };

  return (
    <div className="page-container fade-in">
      <div className="page-header-row">
        <div className="page-header">
          <h2 className="page-title">My Board</h2>
          <p className="page-subtitle">Visual sticky-note workspace — drag cards or use arrows to organize</p>
        </div>
        <Button icon={Plus} onClick={openAddModal}>Add Note</Button>
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <span><AlertCircle size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />{error}</span>
          <Button size="sm" variant="secondary" icon={RefreshCw} onClick={loadData}>Retry</Button>
        </div>
      )}

      <div className="toolbar">
        <div className="toolbar__filters">
          <div className="toolbar__search">
            <Search size={15} className="toolbar__search-icon" />
            <input
              type="search"
              className="toolbar__search-input"
              placeholder="Search notes…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search notes"
            />
          </div>
        </div>

        <div className="filter-pills" role="group" aria-label="Filter by color">
          <button
            type="button"
            className={`filter-pill${colorFilter === '' ? ' filter-pill--active' : ''}`}
            onClick={() => setColorFilter('')}
          >
            All
          </button>
          {NOTE_COLORS.map((c) => (
            <button
              key={c.key}
              type="button"
              className={`filter-pill${colorFilter === c.key ? ' filter-pill--active' : ''}`}
              onClick={() => setColorFilter(c.key)}
            >
              <span className={`board__dot board__dot--${c.key}`} />
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <PageLoader />
      ) : notes.length === 0 ? (
        <EmptyState
          icon={StickyNote}
          title="Your board is empty"
          description="Create color-coded sticky notes for formulas, quick reminders, company prep checklists, or links."
          action={<Button icon={Plus} onClick={openAddModal}>Add Note</Button>}
        />
      ) : (
        <div className="board__grid">
          {notes.map((note, idx) => (
            <div
              key={note._id}
              draggable
              onDragStart={() => setDraggedId(note._id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(note._id)}
              onDragEnd={() => setDraggedId(null)}
              className={`board__card board__card--${note.color || 'default'}${
                draggedId === note._id ? ' board__card--dragging' : ''
              }`}
            >
              <div className="board__card-header">
                <div className="board__card-drag" title="Drag to reorder">
                  <GripVertical size={14} />
                  <h3 className="board__card-title">{note.title}</h3>
                </div>
                <button
                  type="button"
                  className={`icon-btn${note.pinned ? ' board__pin--active' : ''}`}
                  onClick={() => handleTogglePin(note)}
                  title={note.pinned ? 'Unpin note' : 'Pin note'}
                  aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                >
                  <Pin size={14} />
                </button>
              </div>

              <p className="board__card-content">{note.content || 'No content'}</p>

              <div className="board__card-footer">
                <span className="board__card-date">
                  {new Date(note.updatedAt || note.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                  })}
                </span>
                <div className="table-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0 || notes[idx - 1]?.pinned !== note.pinned}
                    title="Move earlier"
                    aria-label={`Move ${note.title} earlier`}
                  >
                    <ArrowLeft size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === notes.length - 1 || notes[idx + 1]?.pinned !== note.pinned}
                    title="Move later"
                    aria-label={`Move ${note.title} later`}
                  >
                    <ArrowRight size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => openEditModal(note)}
                    title="Edit note"
                    aria-label={`Edit ${note.title}`}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn--danger"
                    onClick={() => handleDelete(note)}
                    title="Delete note"
                    aria-label={`Delete ${note.title}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Note' : 'New Board Note'}
      >
        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="note-title">Title</label>
            <input
              id="note-title"
              type="text"
              className={`form-input${formErrors.title ? ' form-input--error' : ''}`}
              placeholder="e.g. DP Patterns Cheat Sheet"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            {formErrors.title && <span className="form-error">{formErrors.title}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="note-content">Content</label>
            <textarea
              id="note-content"
              className="form-textarea"
              style={{ minHeight: 130 }}
              placeholder="Write ideas, formulas, checklists, or links…"
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
            />
          </div>

          <div className="form-group">
            <span className="form-label">Card Color</span>
            <div className="board__color-picker">
              {NOTE_COLORS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  className={`board__color-swatch board__card--${c.key}${
                    form.color === c.key ? ' board__color-swatch--selected' : ''
                  }`}
                  onClick={() => setForm({ ...form, color: c.key })}
                  title={c.label}
                  aria-label={`Color ${c.label}`}
                />
              ))}
            </div>
          </div>

          <label className="interview__checkbox-label" style={{ marginTop: 0 }}>
            <input
              type="checkbox"
              checked={form.pinned}
              onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
            />
            <span>Pin this note to the top</span>
          </label>

          <div className="form-actions">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>
              {editingId ? 'Save Changes' : 'Create Note'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
