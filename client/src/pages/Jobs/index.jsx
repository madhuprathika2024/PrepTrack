import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Briefcase, Plus, Search, ExternalLink, Pencil, Trash2,
  Calendar, AlertCircle, RefreshCw, Award, Send
} from 'lucide-react';
import { jobsApi, resumesApi } from '../../api';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/Loader';
import './Jobs.css';

const JOB_STATUSES = ['Wishlist', 'Applied', 'OA', 'Interview', 'Offered', 'Rejected'];

const STATUS_BADGE = {
  Wishlist: 'default',
  Applied: 'primary',
  OA: 'accent',
  Interview: 'warning',
  Offered: 'success',
  Rejected: 'danger',
};

const INITIAL_FORM = {
  company: '',
  role: '',
  status: 'Applied',
  appliedDate: new Date().toISOString().slice(0, 10),
  deadline: '',
  jobLink: '',
  resumeId: '',
  notes: '',
};

export default function Jobs() {
  const [jobs, setJobs] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [stats, setStats] = useState({ total: 0, byStatus: [], upcomingDeadlines: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('');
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
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();

      const [listRes, statsRes, resumesRes] = await Promise.all([
        jobsApi.getAll(params),
        jobsApi.getStats(),
        resumesApi.getAll(),
      ]);
      setJobs(listRes.data || []);
      setStats(statsRes.data || { total: 0, byStatus: [], upcomingDeadlines: 0 });
      setResumes(resumesRes.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load job applications');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...INITIAL_FORM, appliedDate: new Date().toISOString().slice(0, 10) });
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (job) => {
    setEditingId(job._id);
    setForm({
      company: job.company || '',
      role: job.role || '',
      status: job.status || 'Applied',
      appliedDate: job.appliedDate ? job.appliedDate.slice(0, 10) : '',
      deadline: job.deadline ? job.deadline.slice(0, 10) : '',
      jobLink: job.jobLink || '',
      resumeId: job.resumeId?._id || job.resumeId || '',
      notes: job.notes || '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const validate = () => {
    const errs = {};
    if (!form.company.trim()) errs.company = 'Company name is required';
    if (!form.role.trim()) errs.role = 'Role is required';
    if (form.jobLink.trim() && !/^https?:\/\/.+/i.test(form.jobLink.trim())) {
      errs.jobLink = 'Enter a valid URL starting with http:// or https://';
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
        company: form.company.trim(),
        role: form.role.trim(),
        jobLink: form.jobLink.trim(),
        notes: form.notes.trim(),
        deadline: form.deadline || null,
        appliedDate: form.appliedDate || new Date().toISOString(),
        resumeId: form.resumeId || null,
      };

      if (editingId) {
        await jobsApi.update(editingId, payload);
        toast.success('Application updated');
      } else {
        await jobsApi.create(payload);
        toast.success('Application added');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Could not save application');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (job, newStatus) => {
    try {
      await jobsApi.update(job._id, { status: newStatus });
      toast.success(`${job.company} moved to ${newStatus}`);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const handleDelete = async (job) => {
    if (!window.confirm(`Delete application for ${job.company} (${job.role})?`)) return;
    try {
      await jobsApi.remove(job._id);
      toast.success('Application deleted');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to delete application');
    }
  };

  const statusMap = Object.fromEntries((stats.byStatus || []).map((s) => [s._id, s.count]));
  const activeInterviews = (statusMap.OA || 0) + (statusMap.Interview || 0);

  return (
    <div className="page-container fade-in">
      <div className="page-header-row">
        <div className="page-header">
          <h2 className="page-title">Jobs &amp; Internships</h2>
          <p className="page-subtitle">Manage your application pipeline, deadlines, and linked resumes</p>
        </div>
        <Button icon={Plus} onClick={openAddModal}>Add Application</Button>
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <span><AlertCircle size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />{error}</span>
          <Button size="sm" variant="secondary" icon={RefreshCw} onClick={loadData}>Retry</Button>
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          label="Total Applications"
          value={stats.total}
          sublabel={`${statusMap.Wishlist || 0} in wishlist`}
          icon={Briefcase}
          iconBg="primary"
        />
        <StatCard
          label="Applied"
          value={statusMap.Applied || 0}
          sublabel="Awaiting response"
          icon={Send}
          iconBg="accent"
        />
        <StatCard
          label="OA & Interview"
          value={activeInterviews}
          sublabel={`${statusMap.OA || 0} OA · ${statusMap.Interview || 0} Interview`}
          icon={Calendar}
          iconBg="warning"
        />
        <StatCard
          label="Offers"
          value={statusMap.Offered || 0}
          sublabel={`${stats.upcomingDeadlines} deadlines in 7 days`}
          icon={Award}
          iconBg="success"
        />
      </div>

      <div className="toolbar">
        <div className="toolbar__filters">
          <div className="toolbar__search">
            <Search size={15} className="toolbar__search-icon" />
            <input
              type="search"
              className="toolbar__search-input"
              placeholder="Search company or role…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search applications"
            />
          </div>
        </div>

        <div className="filter-pills" role="group" aria-label="Filter by status">
          <button
            type="button"
            className={`filter-pill${statusFilter === '' ? ' filter-pill--active' : ''}`}
            onClick={() => setStatusFilter('')}
          >
            All ({stats.total})
          </button>
          {JOB_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              className={`filter-pill${statusFilter === st ? ' filter-pill--active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st} ({statusMap[st] || 0})
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <PageLoader />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No job applications found"
          description={
            search || statusFilter
              ? 'Try clearing your search or status filter.'
              : 'Track companies, roles, application dates, deadlines, and interview stages in one place.'
          }
          action={<Button icon={Plus} onClick={openAddModal}>Add Application</Button>}
        />
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Company &amp; Role</th>
                <th>Applied Date</th>
                <th>Deadline</th>
                <th>Resume</th>
                <th>Stage</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => {
                const isDeadlineSoon =
                  job.deadline &&
                  !['Offered', 'Rejected'].includes(job.status) &&
                  new Date(job.deadline) <= new Date(Date.now() + 7 * 86400000);

                return (
                  <tr key={job._id}>
                    <td>
                      <div className="jobs__company-cell">
                        <span className="jobs__company-name">{job.company}</span>
                        <span className="jobs__role-name">{job.role}</span>
                        {job.notes && <span className="jobs__notes">{job.notes}</span>}
                      </div>
                    </td>
                    <td>
                      {job.appliedDate
                        ? new Date(job.appliedDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                        : '—'}
                    </td>
                    <td>
                      {job.deadline ? (
                        <Badge variant={isDeadlineSoon ? 'warning' : 'default'}>
                          {new Date(job.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </Badge>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td>
                      {job.resumeId ? (
                        <Badge variant="primary">
                          {job.resumeId.label} ({job.resumeId.version})
                        </Badge>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td>
                      <div className="jobs__stage-cell">
                        <Badge variant={STATUS_BADGE[job.status] || 'default'}>{job.status}</Badge>
                        <select
                          className="inline-select"
                          value={job.status}
                          onChange={(e) => handleStatusChange(job, e.target.value)}
                          aria-label={`Change stage for ${job.company}`}
                        >
                          {JOB_STATUSES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="table-actions">
                        {job.jobLink && (
                          <a
                            href={job.jobLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="icon-btn icon-btn--primary"
                            title="Open job posting"
                            aria-label={`Open ${job.company} posting`}
                          >
                            <ExternalLink size={15} />
                          </a>
                        )}
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => openEditModal(job)}
                          title="Edit application"
                          aria-label={`Edit ${job.company}`}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          onClick={() => handleDelete(job)}
                          title="Delete application"
                          aria-label={`Delete ${job.company}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Application' : 'Add Job Application'}
      >
        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="job-company">Company *</label>
              <input
                id="job-company"
                type="text"
                className={`form-input${formErrors.company ? ' form-input--error' : ''}`}
                placeholder="e.g. Google"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
              />
              {formErrors.company && <span className="form-error">{formErrors.company}</span>}
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="job-role">Role *</label>
              <input
                id="job-role"
                type="text"
                className={`form-input${formErrors.role ? ' form-input--error' : ''}`}
                placeholder="e.g. SDE Intern 2026"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              />
              {formErrors.role && <span className="form-error">{formErrors.role}</span>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="job-applied">Application Date</label>
              <input
                id="job-applied"
                type="date"
                className="form-input"
                value={form.appliedDate}
                onChange={(e) => setForm({ ...form, appliedDate: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="job-deadline">Deadline / OA Date</label>
              <input
                id="job-deadline"
                type="date"
                className="form-input"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="job-status">Status</label>
              <select
                id="job-status"
                className="form-select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {JOB_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="job-resume">Resume Used</label>
              <select
                id="job-resume"
                className="form-select"
                value={form.resumeId}
                onChange={(e) => setForm({ ...form, resumeId: e.target.value })}
              >
                <option value="">None linked</option>
                {resumes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.label} ({r.version}){r.targetRole ? ` — ${r.targetRole}` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="job-link">Job Posting URL</label>
            <input
              id="job-link"
              type="url"
              className={`form-input${formErrors.jobLink ? ' form-input--error' : ''}`}
              placeholder="https://careers.company.com/..."
              value={form.jobLink}
              onChange={(e) => setForm({ ...form, jobLink: e.target.value })}
            />
            {formErrors.jobLink && <span className="form-error">{formErrors.jobLink}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="job-notes">Notes</label>
            <textarea
              id="job-notes"
              className="form-textarea"
              placeholder="Referral details, recruiter contact, interview rounds…"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <div className="form-actions">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>
              {editingId ? 'Save Changes' : 'Add Application'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
