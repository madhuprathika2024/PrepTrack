import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Code2, Plus, Search, ExternalLink, Pencil, Trash2,
  CheckCircle2, RotateCcw, CircleDot, AlertCircle, RefreshCw
} from 'lucide-react';
import { problemsApi } from '../../api';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/Loader';
import './DSATracker.css';

const PLATFORMS = ['LeetCode', 'GeeksforGeeks', 'Codeforces', 'CodeStudio', 'HackerRank', 'InterviewBit', 'Other'];
const TOPICS = [
  'Arrays', 'Strings', 'Linked List', 'Stacks & Queues', 'Trees',
  'Graphs', 'Dynamic Programming', 'Binary Search', 'Recursion & Backtracking',
  'Heaps', 'Greedy', 'Tries', 'Bit Manipulation', 'Other',
];
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const STATUSES = ['Unsolved', 'Solved', 'Revisit'];

const INITIAL_FORM = {
  title: '',
  platform: 'LeetCode',
  topic: 'Arrays',
  difficulty: 'Medium',
  status: 'Unsolved',
  link: '',
  notes: '',
  tags: '',
};

export default function DSATracker() {
  const [problems, setProblems] = useState([]);
  const [stats, setStats] = useState({ total: 0, solved: 0, revisit: 0, unsolved: 0, byDifficulty: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [topicFilter, setTopicFilter] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modal & Form state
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
      if (topicFilter) params.topic = topicFilter;
      if (difficultyFilter) params.difficulty = difficultyFilter;
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();

      const [listRes, statsRes] = await Promise.all([
        problemsApi.getAll(params),
        problemsApi.getStats(),
      ]);
      setProblems(listRes.data || []);
      setStats(statsRes.data || { total: 0, solved: 0, revisit: 0, unsolved: 0, byDifficulty: [] });
    } catch (err) {
      setError(err.message || 'Failed to load DSA problems');
    } finally {
      setLoading(false);
    }
  }, [topicFilter, difficultyFilter, statusFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (problem) => {
    setEditingId(problem._id);
    setForm({
      title: problem.title || '',
      platform: problem.platform || 'LeetCode',
      topic: problem.topic || 'Arrays',
      difficulty: problem.difficulty || 'Medium',
      status: problem.status || 'Unsolved',
      link: problem.link || '',
      notes: problem.notes || '',
      tags: Array.isArray(problem.tags) ? problem.tags.join(', ') : '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) errs.title = 'Problem title is required';
    if (!form.platform.trim()) errs.platform = 'Platform is required';
    if (!form.topic.trim()) errs.topic = 'Topic is required';
    if (form.link.trim() && !/^https?:\/\/.+/i.test(form.link.trim())) {
      errs.link = 'Enter a valid URL starting with http:// or https://';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        link: form.link.trim(),
        notes: form.notes.trim(),
        tags: form.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };

      if (editingId) {
        await problemsApi.update(editingId, payload);
        toast.success('Problem updated');
      } else {
        await problemsApi.create(payload);
        toast.success('Problem added');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Could not save problem');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (problem, newStatus) => {
    try {
      await problemsApi.update(problem._id, { status: newStatus });
      toast.success(`Marked as ${newStatus}`);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const handleDelete = async (problem) => {
    if (!window.confirm(`Delete "${problem.title}"?`)) return;
    try {
      await problemsApi.remove(problem._id);
      toast.success('Problem deleted');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to delete problem');
    }
  };

  const solveRate = stats.total ? Math.round((stats.solved / stats.total) * 100) : 0;
  const diffMap = Object.fromEntries((stats.byDifficulty || []).map((d) => [d._id, d]));

  return (
    <div className="page-container fade-in">
      <div className="page-header-row">
        <div className="page-header">
          <h2 className="page-title">DSA Tracker</h2>
          <p className="page-subtitle">Track coding problems by topic, difficulty, platform, and status</p>
        </div>
        <Button icon={Plus} onClick={openAddModal}>Add Problem</Button>
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <span><AlertCircle size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />{error}</span>
          <Button size="sm" variant="secondary" icon={RefreshCw} onClick={loadData}>Retry</Button>
        </div>
      )}

      {/* Stats */}
      <div className="stats-grid">
        <StatCard
          label="Total Problems"
          value={stats.total}
          sublabel={`E: ${diffMap.Easy?.count || 0} · M: ${diffMap.Medium?.count || 0} · H: ${diffMap.Hard?.count || 0}`}
          icon={Code2}
          iconBg="primary"
        />
        <StatCard
          label="Solved"
          value={stats.solved}
          sublabel={`${solveRate}% solve rate`}
          icon={CheckCircle2}
          iconBg="success"
        />
        <StatCard
          label="To Revisit"
          value={stats.revisit}
          sublabel="Marked for revision"
          icon={RotateCcw}
          iconBg="warning"
        />
        <StatCard
          label="Unsolved"
          value={stats.unsolved}
          sublabel="Remaining in queue"
          icon={CircleDot}
          iconBg="accent"
        />
      </div>

      {/* Filters Toolbar */}
      <div className="toolbar">
        <div className="toolbar__filters">
          <div className="toolbar__search">
            <Search size={15} className="toolbar__search-icon" />
            <input
              type="search"
              className="toolbar__search-input"
              placeholder="Search title, topic, platform…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search problems"
            />
          </div>

          <select
            className="toolbar__select"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            aria-label="Filter by topic"
          >
            <option value="">All Topics</option>
            {TOPICS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          <select
            className="toolbar__select"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            aria-label="Filter by difficulty"
          >
            <option value="">All Difficulties</option>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        <div className="filter-pills" role="group" aria-label="Filter by status">
          {['', ...STATUSES].map((st) => (
            <button
              key={st || 'all'}
              type="button"
              className={`filter-pill${statusFilter === st ? ' filter-pill--active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st || 'All'}
            </button>
          ))}
        </div>
      </div>

      {/* Table or Empty */}
      {loading ? (
        <PageLoader />
      ) : problems.length === 0 ? (
        <EmptyState
          icon={Code2}
          title="No DSA problems found"
          description={
            search || topicFilter || difficultyFilter || statusFilter
              ? 'Try clearing or adjusting your active filters.'
              : 'Start logging coding problems from LeetCode, GFG, or Codeforces to track your progress.'
          }
          action={<Button icon={Plus} onClick={openAddModal}>Add Problem</Button>}
        />
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Problem</th>
                <th>Topic</th>
                <th>Platform</th>
                <th>Difficulty</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {problems.map((p) => (
                <tr key={p._id}>
                  <td>
                    <div className="dsa__problem-cell">
                      <span className="dsa__problem-title">{p.title}</span>
                      {p.notes && <span className="dsa__problem-notes">{p.notes}</span>}
                      {p.tags?.length > 0 && (
                        <div className="dsa__tags">
                          {p.tags.map((tag) => (
                            <span key={tag} className="dsa__tag">#{tag}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>
                  <td><Badge variant="primary">{p.topic}</Badge></td>
                  <td>{p.platform}</td>
                  <td>
                    <Badge variant={p.difficulty.toLowerCase()}>{p.difficulty}</Badge>
                  </td>
                  <td>
                    <select
                      className={`inline-select dsa__status--${p.status.toLowerCase()}`}
                      value={p.status}
                      onChange={(e) => handleQuickStatus(p, e.target.value)}
                      aria-label={`Status for ${p.title}`}
                    >
                      {STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div className="table-actions">
                      {p.link && (
                        <a
                          href={p.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="icon-btn icon-btn--primary"
                          title="Open problem link"
                          aria-label={`Open ${p.title}`}
                        >
                          <ExternalLink size={15} />
                        </a>
                      )}
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => openEditModal(p)}
                        title="Edit problem"
                        aria-label={`Edit ${p.title}`}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn--danger"
                        onClick={() => handleDelete(p)}
                        title="Delete problem"
                        aria-label={`Delete ${p.title}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit DSA Problem' : 'Add DSA Problem'}
      >
        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="dsa-title">Problem Title *</label>
            <input
              id="dsa-title"
              type="text"
              className={`form-input${formErrors.title ? ' form-input--error' : ''}`}
              placeholder="e.g. Two Sum"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            {formErrors.title && <span className="form-error">{formErrors.title}</span>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="dsa-topic">Topic *</label>
              <select
                id="dsa-topic"
                className="form-select"
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
              >
                {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="dsa-platform">Platform *</label>
              <select
                id="dsa-platform"
                className="form-select"
                value={form.platform}
                onChange={(e) => setForm({ ...form, platform: e.target.value })}
              >
                {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="dsa-difficulty">Difficulty *</label>
              <select
                id="dsa-difficulty"
                className="form-select"
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              >
                {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="dsa-status">Status</label>
              <select
                id="dsa-status"
                className="form-select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="dsa-link">Problem URL</label>
            <input
              id="dsa-link"
              type="url"
              className={`form-input${formErrors.link ? ' form-input--error' : ''}`}
              placeholder="https://leetcode.com/problems/two-sum/"
              value={form.link}
              onChange={(e) => setForm({ ...form, link: e.target.value })}
            />
            {formErrors.link && <span className="form-error">{formErrors.link}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="dsa-tags">Tags (comma separated)</label>
            <input
              id="dsa-tags"
              type="text"
              className="form-input"
              placeholder="blind75, hashmap, interview-favorite"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="dsa-notes">Notes &amp; Approach</label>
            <textarea
              id="dsa-notes"
              className="form-textarea"
              placeholder="Key intuition, time/space complexity, edge cases…"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <div className="form-actions">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>
              {editingId ? 'Save Changes' : 'Add Problem'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
