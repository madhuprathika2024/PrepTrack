
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  FileText, Plus, Search, Upload, ExternalLink, Pencil,
  Trash2, Briefcase, AlertCircle, RefreshCw, Download
} from 'lucide-react';
import { resumesApi } from '../../api';
import { resolveFileUrl } from '../../api/client';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { PageLoader } from '../../components/ui/Loader';
import './ResumeManager.css';

const INITIAL_FORM = {
  label: '',
  version: 'v1.0',
  targetRole: '',
  fileUrl: '',
  notes: '',
  fileData: '',
  fileName: '',
  mimeType: '',
};

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ResumeManager() {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [roleSearch, setRoleSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = {};
      if (roleSearch.trim()) params.targetRole = roleSearch.trim();

      const res = await resumesApi.getAll(params);
      setResumes(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load resumes');
    } finally {
      setLoading(false);
    }
  }, [roleSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (resume) => {
    setEditingId(resume._id);

    setForm({
      label: resume.label || '',
      version: resume.version || 'v1.0',
      targetRole: resume.targetRole || '',
      fileUrl: resume.fileUrl || '',
      notes: resume.notes || '',
      fileData: '',
      fileName: resume.fileName || '',
      mimeType: resume.mimeType || '',
    });

    setFormErrors({});
    setModalOpen(true);
  };

  // Securely download uploaded resumes through the authenticated API
  const handleDownload = async (resume) => {
    try {
      setDownloadingId(resume._id);

      const response = await resumesApi.download(resume._id);

      const blob = response.data;
      const objectUrl = window.URL.createObjectURL(blob);

      let fileName = resume.fileName || 'resume';

      const disposition = response.headers['content-disposition'];

      if (disposition) {
        const encodedMatch = disposition.match(/filename\*=UTF-8''([^;]+)/i);
        const normalMatch = disposition.match(/filename="?([^";]+)"?/i);

        if (encodedMatch) {
          fileName = decodeURIComponent(encodedMatch[1]);
        } else if (normalMatch) {
          fileName = normalMatch[1];
        }
      }

      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(objectUrl);

      toast.success('Resume downloaded successfully');
    } catch (err) {
      toast.error(err.message || 'Could not download resume');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validExt = /\.(pdf|doc|docx)$/i.test(file.name);

    if (!validExt) {
      setFormErrors((prev) => ({
        ...prev,
        file: 'Only PDF, DOC, or DOCX files are supported',
      }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormErrors((prev) => ({
        ...prev,
        file: 'File size must be 5 MB or less',
      }));
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setFormErrors((prev) => ({ ...prev, file: undefined }));

      setForm((prev) => ({
        ...prev,
        fileData: reader.result,
        fileName: file.name,
        mimeType: file.type,
        label: prev.label || file.name.replace(/\.[^.]+$/, ''),
      }));
    };

    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const errs = {};

    if (!form.label.trim()) {
      errs.label = 'Resume label is required';
    }

    if (
      !form.fileData &&
      form.fileUrl.trim() &&
      !form.fileUrl.startsWith('/uploads/') &&
      !/^https?:\/\/.+/i.test(form.fileUrl.trim())
    ) {
      errs.fileUrl = 'Enter a valid URL starting with http:// or https://';
    }

    setFormErrors(errs);

    if (Object.keys(errs).length > 0) return;

    setSaving(true);

    try {
      const payload = {
        label: form.label.trim(),
        version: form.version.trim() || 'v1.0',
        targetRole: form.targetRole.trim(),
        notes: form.notes.trim(),
        fileUrl: form.fileUrl.trim(),
      };

      if (form.fileData && form.fileName) {
        payload.fileData = form.fileData;
        payload.fileName = form.fileName;
        payload.mimeType = form.mimeType;
      }

      if (editingId) {
        await resumesApi.update(editingId, payload);
        toast.success('Resume updated');
      } else {
        await resumesApi.create(payload);
        toast.success('Resume saved');
      }

      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Could not save resume');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (resume) => {
    if (
      !window.confirm(
        `Delete resume "${resume.label} (${resume.version})"?`
      )
    ) {
      return;
    }

    try {
      await resumesApi.remove(resume._id);
      toast.success('Resume deleted');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to delete resume');
    }
  };

  const uniqueRoles = new Set(
    resumes.map((r) => r.targetRole).filter(Boolean)
  ).size;

  const uploadedFilesCount = resumes.filter(
    (r) => r.fileUrl?.startsWith('/uploads/')
  ).length;

  return (
    <div className="page-container fade-in">
      <div className="page-header-row">
        <div className="page-header">
          <h2 className="page-title">Resume Manager</h2>
          <p className="page-subtitle">
            Upload PDF/DOCX versions or link Overleaf/Drive resumes per target role
          </p>
        </div>

        <Button icon={Plus} onClick={openAddModal}>
          Add Resume
        </Button>
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <span>
            <AlertCircle
              size={16}
              style={{ verticalAlign: 'middle', marginRight: 6 }}
            />
            {error}
          </span>

          <Button
            size="sm"
            variant="secondary"
            icon={RefreshCw}
            onClick={loadData}
          >
            Retry
          </Button>
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          label="Resume Versions"
          value={resumes.length}
          sublabel="Stored in library"
          icon={FileText}
          iconBg="primary"
        />

        <StatCard
          label="Target Roles"
          value={uniqueRoles}
          sublabel="Tailored variants"
          icon={Briefcase}
          iconBg="accent"
        />

        <StatCard
          label="Uploaded Files"
          value={uploadedFilesCount}
          sublabel="Hosted locally on server"
          icon={Upload}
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
              placeholder="Filter by target role (e.g. SDE, Backend)…"
              value={roleSearch}
              onChange={(e) => setRoleSearch(e.target.value)}
              aria-label="Filter resumes by target role"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <PageLoader />
      ) : resumes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No resume versions yet"
          description="Upload a PDF/DOCX file or save a Google Drive / Overleaf link tailored for each job role."
          action={
            <Button icon={Plus} onClick={openAddModal}>
              Add Resume
            </Button>
          }
        />
      ) : (
        <div className="cards-grid">
          {resumes.map((resume) => {
            const isLocalUpload = resume.fileUrl?.startsWith('/uploads/');
            const href = isLocalUpload
              ? ''
              : resolveFileUrl(resume.fileUrl);

            return (
              <Card key={resume._id} className="resume__card">
                <div className="resume__card-top">
                  <div className="resume__icon">
                    <FileText size={20} />
                  </div>

                  <div className="resume__head-info">
                    <div className="resume__title-row">
                      <h3 className="resume__label">{resume.label}</h3>
                      <Badge variant="primary">
                        {resume.version || 'v1.0'}
                      </Badge>
                    </div>

                    {resume.targetRole && (
                      <Badge variant="accent">
                        {resume.targetRole}
                      </Badge>
                    )}
                  </div>
                </div>

                {resume.fileName && (
                  <div className="resume__file-meta">
                    <span>{resume.fileName}</span>

                    {resume.fileSize > 0 && (
                      <span>{formatBytes(resume.fileSize)}</span>
                    )}
                  </div>
                )}

                {resume.notes && (
                  <p className="resume__notes">{resume.notes}</p>
                )}

                <div className="resume__card-footer">
                  <span className="resume__date">
                    Updated{' '}
                    {new Date(
                      resume.uploadedAt || resume.createdAt
                    ).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>

                  <div className="table-actions">
                    {isLocalUpload && (
                      <button
                        type="button"
                        className="icon-btn icon-btn--primary"
                        onClick={() => handleDownload(resume)}
                        disabled={downloadingId === resume._id}
                        title="Securely download uploaded resume"
                        aria-label={`Download ${resume.label}`}
                      >
                        <Download size={15} />
                      </button>
                    )}

                    {!isLocalUpload && href && (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="icon-btn icon-btn--primary"
                        title="Open resume link"
                        aria-label={`Open ${resume.label}`}
                      >
                        <ExternalLink size={15} />
                      </a>
                    )}

                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => openEditModal(resume)}
                      title="Edit resume"
                      aria-label={`Edit ${resume.label}`}
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      type="button"
                      className="icon-btn icon-btn--danger"
                      onClick={() => handleDelete(resume)}
                      title="Delete resume"
                      aria-label={`Delete ${resume.label}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Resume Version' : 'Add Resume Version'}
      >
        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="res-label">
                Resume Label *
              </label>

              <input
                id="res-label"
                type="text"
                className={`form-input${formErrors.label ? ' form-input--error' : ''}`}
                placeholder="e.g. SDE Intern Master Resume"
                value={form.label}
                onChange={(e) =>
                  setForm({ ...form, label: e.target.value })
                }
              />

              {formErrors.label && (
                <span className="form-error">{formErrors.label}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="res-version">
                Version
              </label>

              <input
                id="res-version"
                type="text"
                className="form-input"
                placeholder="v1.0"
                value={form.version}
                onChange={(e) =>
                  setForm({ ...form, version: e.target.value })
                }
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="res-role">
              Target Job Role
            </label>

            <input
              id="res-role"
              type="text"
              className="form-input"
              placeholder="e.g. Full Stack Developer, Backend Engineer"
              value={form.targetRole}
              onChange={(e) =>
                setForm({ ...form, targetRole: e.target.value })
              }
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="res-file">
              Upload Resume File (PDF / DOC / DOCX, max 5MB)
            </label>

            <label className="resume__upload-box" htmlFor="res-file">
              <Upload size={18} />

              <span>
                {form.fileName
                  ? `Selected: ${form.fileName}`
                  : 'Choose a file to upload'}
              </span>

              <input
                id="res-file"
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
            </label>

            {formErrors.file && (
              <span className="form-error">{formErrors.file}</span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="res-url">
              Or External Link (Google Drive / Overleaf)
            </label>

            <input
              id="res-url"
              type="url"
              className={`form-input${formErrors.fileUrl ? ' form-input--error' : ''}`}
              placeholder="https://drive.google.com/file/d/..."
              value={form.fileUrl}
              onChange={(e) =>
                setForm({ ...form, fileUrl: e.target.value })
              }
            />

            {formErrors.fileUrl && (
              <span className="form-error">{formErrors.fileUrl}</span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="res-notes">
              Changelog / Notes
            </label>

            <textarea
              id="res-notes"
              className="form-textarea"
              placeholder="Key projects highlighted or changes made in this version…"
              value={form.notes}
              onChange={(e) =>
                setForm({ ...form, notes: e.target.value })
              }
            />
          </div>

          <div className="form-actions">
            <Button
              variant="secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>

            <Button type="submit" loading={saving}>
              {editingId ? 'Save Changes' : 'Save Resume'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
