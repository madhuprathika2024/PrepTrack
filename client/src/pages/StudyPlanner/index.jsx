import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  BookOpen, Plus, Search, CheckCircle2, Circle, Pencil,
  Trash2, Clock, AlertCircle, RefreshCw, ListTodo
} from 'lucide-react';
import { tasksApi } from '../../api';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/Loader';
import './StudyPlanner.css';

const CATEGORIES = [
  'DSA', 'DBMS', 'OS', 'Computer Networks', 'OOP',
  'System Design', 'Aptitude', 'Projects', 'Resume & Mock', 'General',
];
const PRIORITIES = ['High', 'Medium', 'Low'];

const PRIORITY_BADGE = {
  High: 'danger',
  Medium: 'warning',
  Low: 'default',
};

const INITIAL_FORM = {
  title: '',
  topic: 'DSA',
  priority: 'Medium',
  deadline: '',
  description: '',
};

export default function StudyPlanner() {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ total: 0, completed: 0, pending: 0, overdue: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'completed'
  const [topicFilter, setTopicFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [search, setSearch] = useState('');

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
      if (statusFilter === 'pending') params.isCompleted = 'false';
      if (statusFilter === 'completed') params.isCompleted = 'true';
      if (topicFilter) params.topic = topicFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (search.trim()) params.search = search.trim();

      const [listRes, statsRes] = await Promise.all([
        tasksApi.getAll(params),
        tasksApi.getStats(),
      ]);
      setTasks(listRes.data || []);
      setStats(statsRes.data || { total: 0, completed: 0, pending: 0, overdue: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load study tasks');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, topicFilter, priorityFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingId(task._id);
    setForm({
      title: task.title || '',
      topic: task.topic || 'General',
      priority: task.priority || 'Medium',
      deadline: task.deadline ? task.deadline.slice(0, 10) : '',
      description: task.description || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFormErrors({ title: 'Task title is required' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        deadline: form.deadline || null,
      };

      if (editingId) {
        await tasksApi.update(editingId, payload);
        toast.success('Task updated');
      } else {
        await tasksApi.create(payload);
        toast.success('Task created');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to save task');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleComplete = async (task) => {
    try {
      await tasksApi.update(task._id, { isCompleted: !task.isCompleted });
      toast.success(task.isCompleted ? 'Marked as pending' : 'Task completed!');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to update task');
    }
  };

  const handleDelete = async (task) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await tasksApi.remove(task._id);
      toast.success('Task deleted');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to delete task');
    }
  };

  const pendingTasks = tasks.filter((t) => !t.isCompleted);
  const completedTasks = tasks.filter((t) => t.isCompleted);
  const completionPct = stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;

  const renderTaskRow = (task) => {
    const isOverdue = !task.isCompleted && task.deadline && new Date(task.deadline) < new Date();
    return (
      <Card key={task._id} className={`planner__task${task.isCompleted ? ' planner__task--done' : ''}`}>
        <button
          type="button"
          className="planner__check-btn"
          onClick={() => handleToggleComplete(task)}
          aria-label={task.isCompleted ? `Mark "${task.title}" pending` : `Complete "${task.title}"`}
          title={task.isCompleted ? 'Mark pending' : 'Mark complete'}
        >
          {task.isCompleted ? (
            <CheckCircle2 size={20} className="text-success" />
          ) : (
            <Circle size={20} className="text-muted" />
          )}
        </button>

        <div className="planner__task-body">
          <div className="planner__task-top">
            <span className="planner__task-title">{task.title}</span>
            <div className="planner__task-badges">
              <Badge variant="primary">{task.topic}</Badge>
              <Badge variant={PRIORITY_BADGE[task.priority] || 'default'}>{task.priority}</Badge>
              {task.deadline && (
                <Badge variant={isOverdue ? 'danger' : 'default'}>
                  {isOverdue ? 'Overdue · ' : ''}
                  {new Date(task.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </Badge>
              )}
            </div>
          </div>
          {task.description && <p className="planner__task-desc">{task.description}</p>}
        </div>

        <div className="table-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => openEditModal(task)}
            title="Edit task"
            aria-label={`Edit ${task.title}`}
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--danger"
            onClick={() => handleDelete(task)}
            title="Delete task"
            aria-label={`Delete ${task.title}`}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </Card>
    );
  };

  return (
    <div className="page-container fade-in">
      <div className="page-header-row">
        <div className="page-header">
          <h2 className="page-title">Study Planner</h2>
          <p className="page-subtitle">Organize study tasks by category, priority, and deadline</p>
        </div>
        <Button icon={Plus} onClick={openAddModal}>Add Task</Button>
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <span><AlertCircle size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />{error}</span>
          <Button size="sm" variant="secondary" icon={RefreshCw} onClick={loadData}>Retry</Button>
        </div>
      )}

      <div className="stats-grid">
        <StatCard label="Total Tasks" value={stats.total} sublabel={`${completionPct}% completed`} icon={ListTodo} iconBg="primary" />
        <StatCard label="Pending" value={stats.pending} sublabel="In progress" icon={BookOpen} iconBg="accent" />
        <StatCard label="Completed" value={stats.completed} sublabel="Checked off" icon={CheckCircle2} iconBg="success" />
        <StatCard label="Overdue" value={stats.overdue} sublabel="Past deadline" icon={Clock} iconBg="danger" />
      </div>

      <div className="toolbar">
        <div className="toolbar__filters">
          <div className="toolbar__search">
            <Search size={15} className="toolbar__search-icon" />
            <input
              type="search"
              className="toolbar__search-input"
              placeholder="Search tasks…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search tasks"
            />
          </div>

          <select
            className="toolbar__select"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>

          <select
            className="toolbar__select"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
          >
            <option value="">All Priorities</option>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>

        <div className="filter-pills" role="group" aria-label="Filter by completion">
          {[
            { key: 'all', label: 'All' },
            { key: 'pending', label: 'Pending' },
            { key: 'completed', label: 'Completed' },
          ].map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className={`filter-pill${statusFilter === key ? ' filter-pill--active' : ''}`}
              onClick={() => setStatusFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <PageLoader />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No study tasks found"
          description={
            search || topicFilter || priorityFilter || statusFilter !== 'all'
              ? 'Try clearing your active filters.'
              : 'Create study tasks with deadlines and categories to stay consistent.'
          }
          action={<Button icon={Plus} onClick={openAddModal}>Add Task</Button>}
        />
      ) : (
        <div className="planner__sections">
          {(statusFilter === 'all' || statusFilter === 'pending') && pendingTasks.length > 0 && (
            <section>
              <h3 className="planner__section-heading">Pending Tasks ({pendingTasks.length})</h3>
              <div className="planner__list">{pendingTasks.map(renderTaskRow)}</div>
            </section>
          )}

          {(statusFilter === 'all' || statusFilter === 'completed') && completedTasks.length > 0 && (
            <section>
              <h3 className="planner__section-heading">Completed Tasks ({completedTasks.length})</h3>
              <div className="planner__list">{completedTasks.map(renderTaskRow)}</div>
            </section>
          )}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Study Task' : 'Add Study Task'}
      >
        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="task-title">Task Title *</label>
            <input
              id="task-title"
              type="text"
              className={`form-input${formErrors.title ? ' form-input--error' : ''}`}
              placeholder="e.g. Revise B+ Trees and Indexing"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            {formErrors.title && <span className="form-error">{formErrors.title}</span>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="task-topic">Category</label>
              <select
                id="task-topic"
                className="form-select"
                value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="task-priority">Priority</label>
              <select
                id="task-priority"
                className="form-select"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="task-deadline">Deadline</label>
            <input
              id="task-deadline"
              type="date"
              className="form-input"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="task-desc">Description / Resources</label>
            <textarea
              id="task-desc"
              className="form-textarea"
              placeholder="Chapters, lecture links, or goals for this session…"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="form-actions">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>
              {editingId ? 'Save Changes' : 'Add Task'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
