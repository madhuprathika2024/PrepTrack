import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  MessageSquare, Plus, Search, CheckCircle2, Circle,
  ChevronDown, ChevronUp, Pencil, Trash2, AlertCircle, RefreshCw, BookMarked
} from 'lucide-react';
import { questionsApi } from '../../api';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/Loader';
import './InterviewPrep.css';

const SUBJECTS = [
  'DBMS', 'OS', 'OOP', 'Computer Networks', 'System Design',
  'DSA Theory', 'JavaScript / React', 'SQL', 'HR & Behavioral', 'Other',
];

const INITIAL_FORM = {
  subject: 'DBMS',
  topic: '',
  question: '',
  answer: '',
  tags: '',
  isRevised: false,
};

export default function InterviewPrep() {
  const [questions, setQuestions] = useState([]);
  const [stats, setStats] = useState({ total: 0, revised: 0, pending: 0, bySubject: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [subjectFilter, setSubjectFilter] = useState('');
  const [revisedFilter, setRevisedFilter] = useState('all'); // 'all' | 'revised' | 'pending'
  const [search, setSearch] = useState('');
  const [expandedIds, setExpandedIds] = useState({});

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
      if (subjectFilter) params.subject = subjectFilter;
      if (revisedFilter === 'revised') params.isRevised = 'true';
      if (revisedFilter === 'pending') params.isRevised = 'false';
      if (search.trim()) params.search = search.trim();

      const [listRes, statsRes] = await Promise.all([
        questionsApi.getAll(params),
        questionsApi.getStats(),
      ]);
      setQuestions(listRes.data || []);
      setStats(statsRes.data || { total: 0, revised: 0, pending: 0, bySubject: [] });
    } catch (err) {
      setError(err.message || 'Failed to load interview questions');
    } finally {
      setLoading(false);
    }
  }, [subjectFilter, revisedFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleExpand = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...INITIAL_FORM, subject: subjectFilter || 'DBMS' });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (q) => {
    setEditingId(q._id);
    setForm({
      subject: q.subject || 'DBMS',
      topic: q.topic || '',
      question: q.question || '',
      answer: q.answer || '',
      tags: Array.isArray(q.tags) ? q.tags.join(', ') : '',
      isRevised: Boolean(q.isRevised),
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.subject.trim()) errs.subject = 'Subject is required';
    if (!form.question.trim()) errs.question = 'Question text is required';
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      const payload = {
        subject: form.subject.trim(),
        topic: form.topic.trim() || 'General',
        question: form.question.trim(),
        answer: form.answer.trim(),
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        isRevised: form.isRevised,
      };
      if (editingId) {
        await questionsApi.update(editingId, payload);
        toast.success('Question updated');
      } else {
        await questionsApi.create(payload);
        toast.success('Question added');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Could not save question');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleRevised = async (q) => {
    try {
      await questionsApi.update(q._id, { isRevised: !q.isRevised });
      toast.success(q.isRevised ? 'Marked for review' : 'Marked as revised');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const handleDelete = async (q) => {
    if (!window.confirm('Delete this interview question?')) return;
    try {
      await questionsApi.remove(q._id);
      toast.success('Question deleted');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to delete question');
    }
  };

  const readiness = stats.total ? Math.round((stats.revised / stats.total) * 100) : 0;

  return (
    <div className="page-container fade-in">
      <div className="page-header-row">
        <div className="page-header">
          <h2 className="page-title">Interview Prep</h2>
          <p className="page-subtitle">Organize questions by subject &amp; topic, save notes, and track revision</p>
        </div>
        <Button icon={Plus} onClick={openAddModal}>Add Question</Button>
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <span><AlertCircle size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />{error}</span>
          <Button size="sm" variant="secondary" icon={RefreshCw} onClick={loadData}>Retry</Button>
        </div>
      )}

      <div className="stats-grid">
        <StatCard label="Total Questions" value={stats.total} sublabel={`${stats.bySubject?.length || 0} subjects covered`} icon={MessageSquare} iconBg="primary" />
        <StatCard label="Revised" value={stats.revised} sublabel={`${readiness}% readiness`} icon={CheckCircle2} iconBg="success" />
        <StatCard label="Needs Revision" value={stats.pending} sublabel="Remaining to review" icon={BookMarked} iconBg="warning" />
      </div>

      {/* Subject Progress Strip */}
      {stats.bySubject?.length > 0 && (
        <div className="interview__subjects-strip">
          {stats.bySubject.map((subj) => {
            const pct = subj.total ? Math.round((subj.revised / subj.total) * 100) : 0;
            const active = subjectFilter === subj._id;
            return (
              <button
                key={subj._id}
                type="button"
                className={`interview__subject-chip${active ? ' interview__subject-chip--active' : ''}`}
                onClick={() => setSubjectFilter(active ? '' : subj._id)}
              >
                <div className="interview__subject-chip-top">
                  <span>{subj._id}</span>
                  <span>{subj.revised}/{subj.total}</span>
                </div>
                <div className="progress-bar" style={{ height: 5 }}>
                  <div className="progress-bar__fill progress-bar__fill--success" style={{ width: `${pct}%` }} />
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="toolbar">
        <div className="toolbar__filters">
          <div className="toolbar__search">
            <Search size={15} className="toolbar__search-icon" />
            <input
              type="search"
              className="toolbar__search-input"
              placeholder="Search question, topic, or answer…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search interview questions"
            />
          </div>

          <select
            className="toolbar__select"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter by subject"
          >
            <option value="">All Subjects</option>
            {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="filter-pills" role="group" aria-label="Filter by revision status">
          {[
            { key: 'all', label: 'All' },
            { key: 'pending', label: 'Needs Review' },
            { key: 'revised', label: 'Revised' },
          ].map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className={`filter-pill${revisedFilter === key ? ' filter-pill--active' : ''}`}
              onClick={() => setRevisedFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <PageLoader />
      ) : questions.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No interview questions found"
          description={
            search || subjectFilter || revisedFilter !== 'all'
              ? 'Try clearing your active filters.'
              : 'Save technical and HR questions organized by subject and topic with your prepared answers.'
          }
          action={<Button icon={Plus} onClick={openAddModal}>Add Question</Button>}
        />
      ) : (
        <div className="interview__list">
          {questions.map((q) => {
            const expanded = Boolean(expandedIds[q._id]);
            return (
              <Card key={q._id} className="interview__card">
                <div className="interview__card-head">
                  <button
                    type="button"
                    className="interview__revise-btn"
                    onClick={() => handleToggleRevised(q)}
                    title={q.isRevised ? 'Mark as needs review' : 'Mark as revised'}
                    aria-label={q.isRevised ? 'Mark as needs review' : 'Mark as revised'}
                  >
                    {q.isRevised ? (
                      <CheckCircle2 size={20} className="text-success" />
                    ) : (
                      <Circle size={20} className="text-muted" />
                    )}
                  </button>

                  <div className="interview__card-main" onClick={() => toggleExpand(q._id)}>
                    <div className="interview__meta">
                      <Badge variant="primary">{q.subject}</Badge>
                      {q.topic && <Badge variant="default">{q.topic}</Badge>}
                      {q.isRevised && <Badge variant="success">Revised</Badge>}
                      {q.tags?.map((tag) => (
                        <span key={tag} className="dsa__tag">#{tag}</span>
                      ))}
                    </div>
                    <h4 className="interview__question-text">{q.question}</h4>
                  </div>

                  <div className="table-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => toggleExpand(q._id)}
                      title={expanded ? 'Hide notes' : 'Show answer/notes'}
                      aria-label={expanded ? 'Hide notes' : 'Show answer/notes'}
                    >
                      {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => openEditModal(q)}
                      title="Edit question"
                      aria-label="Edit question"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn--danger"
                      onClick={() => handleDelete(q)}
                      title="Delete question"
                      aria-label="Delete question"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="interview__answer-box">
                    <div className="interview__answer-label">Prepared Answer / Notes</div>
                    <p className="interview__answer-text">
                      {q.answer || 'No answer notes saved yet. Click Edit to add your notes.'}
                    </p>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Interview Question' : 'Add Interview Question'}
        maxWidth={580}
      >
        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="iq-subject">Subject *</label>
              <select
                id="iq-subject"
                className="form-select"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              >
                {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              {formErrors.subject && <span className="form-error">{formErrors.subject}</span>}
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="iq-topic">Topic</label>
              <input
                id="iq-topic"
                type="text"
                className="form-input"
                placeholder="e.g. Indexing, Deadlocks, Polymorphism"
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="iq-question">Question *</label>
            <textarea
              id="iq-question"
              className={`form-textarea${formErrors.question ? ' form-input--error' : ''}`}
              style={{ minHeight: 72 }}
              placeholder="e.g. Explain ACID properties in DBMS with real-world examples."
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
            />
            {formErrors.question && <span className="form-error">{formErrors.question}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="iq-answer">Answer &amp; Key Points</label>
            <textarea
              id="iq-answer"
              className="form-textarea"
              style={{ minHeight: 130 }}
              placeholder="Write your concise explanation, key bullet points, or follow-up notes…"
              value={form.answer}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="iq-tags">Tags (comma separated)</label>
              <input
                id="iq-tags"
                type="text"
                className="form-input"
                placeholder="amazon, core-cs, frequently-asked"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ justifyContent: 'center' }}>
              <label className="interview__checkbox-label">
                <input
                  type="checkbox"
                  checked={form.isRevised}
                  onChange={(e) => setForm({ ...form, isRevised: e.target.checked })}
                />
                <span>Mark as revised</span>
              </label>
            </div>
          </div>

          <div className="form-actions">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>
              {editingId ? 'Save Changes' : 'Add Question'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
