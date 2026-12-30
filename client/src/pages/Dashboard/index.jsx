import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Code2, Briefcase, BookOpen, MessageSquare, StickyNote,
  FileText, TrendingUp, CheckCircle2, Clock, AlertCircle, RefreshCw, ArrowRight
} from 'lucide-react';
import { analyticsApi } from '../../api';
import StatCard from '../../components/ui/StatCard';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { PageLoader } from '../../components/ui/Loader';
import './Dashboard.css';

const QUICK_LINKS = [
  { to: '/dsa',       label: 'DSA Tracker',      icon: Code2,         desc: 'Log and review problems',     color: 'primary' },
  { to: '/jobs',      label: 'Jobs',             icon: Briefcase,     desc: 'Track applications',          color: 'accent' },
  { to: '/planner',   label: 'Study Planner',    icon: BookOpen,      desc: 'Plan your schedule',          color: 'success' },
  { to: '/interview', label: 'Interview Prep',   icon: MessageSquare, desc: 'Prepare interview questions', color: 'warning' },
  { to: '/board',     label: 'My Board',         icon: StickyNote,    desc: 'Quick notes workspace',       color: 'danger' },
  { to: '/resume',    label: 'Resume Manager',   icon: FileText,      desc: 'Manage resume versions',      color: 'primary' },
];

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsApi.getOverview();
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="page-container">
        <PageLoader />
      </div>
    );
  }

  const dsa = data?.dsa || { total: 0, solved: 0, revisit: 0, byDifficulty: [] };
  const jobs = data?.jobs || { total: 0, byStatus: [], upcomingDeadlinesCount: 0, upcomingDeadlines: [] };
  const tasks = data?.tasks || { total: 0, completed: 0, pending: 0, overdue: 0, upcoming: [] };
  const interview = data?.interview || { total: 0, revised: 0, pending: 0 };
  const counts = data?.counts || { notes: 0, resumes: 0 };

  const dsaRate = dsa.total ? Math.round((dsa.solved / dsa.total) * 100) : 0;
  const taskRate = tasks.total ? Math.round((tasks.completed / tasks.total) * 100) : 0;
  const interviewRate = interview.total ? Math.round((interview.revised / interview.total) * 100) : 0;

  const jobStatusMap = Object.fromEntries((jobs.byStatus || []).map((s) => [s._id, s.count]));
  const activePipeline = (jobStatusMap.Applied || 0) + (jobStatusMap.OA || 0) + (jobStatusMap.Interview || 0);

  const checklist = [
    { label: 'Add your first DSA problem in DSA Tracker', done: dsa.total > 0, to: '/dsa' },
    { label: 'Log a job application in Jobs & Internships', done: jobs.total > 0, to: '/jobs' },
    { label: 'Create a study task in Study Planner', done: tasks.total > 0, to: '/planner' },
    { label: 'Save an interview question in Interview Prep', done: interview.total > 0, to: '/interview' },
    { label: 'Write a note in My Board', done: counts.notes > 0, to: '/board' },
    { label: 'Add a resume version in Resume Manager', done: counts.resumes > 0, to: '/resume' },
  ];

  return (
    <div className="page-container fade-in">
      {error && (
        <div className="error-banner" role="alert">
          <span><AlertCircle size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />{error}</span>
          <Button size="sm" variant="secondary" icon={RefreshCw} onClick={loadDashboard}>
            Retry
          </Button>
        </div>
      )}

      {/* Welcome Banner */}
      <div className="dashboard__welcome">
        <div className="dashboard__welcome-text">
          <h2 className="dashboard__greeting">Welcome back</h2>
          <p className="dashboard__date">
            {new Date().toLocaleDateString('en-IN', {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
            })}
          </p>
        </div>
        <div className="dashboard__welcome-badge">
          <TrendingUp size={16} />
          <span>
            {dsa.solved} solved · {activePipeline} active applications · {tasks.pending} tasks pending
          </span>
        </div>
      </div>

      {/* Live Statistics */}
      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="sr-only">Overview Statistics</h2>
        <div className="stats-grid">
          <StatCard
            label="DSA Solved"
            value={`${dsa.solved}/${dsa.total}`}
            sublabel={`${dsaRate}% solve rate · ${dsa.revisit} to revisit`}
            icon={Code2}
            iconBg="primary"
          />
          <StatCard
            label="Jobs Applied"
            value={jobs.total}
            sublabel={`${jobStatusMap.Interview || 0} interviews · ${jobStatusMap.Offered || 0} offers`}
            icon={Briefcase}
            iconBg="accent"
          />
          <StatCard
            label="Tasks Complete"
            value={`${tasks.completed}/${tasks.total}`}
            sublabel={`${taskRate}% done · ${tasks.overdue} overdue`}
            icon={CheckCircle2}
            iconBg="success"
          />
          <StatCard
            label="Upcoming Deadlines"
            value={jobs.upcomingDeadlinesCount}
            sublabel={`${interview.revised}/${interview.total} interview Qs revised`}
            icon={Clock}
            iconBg="warning"
          />
        </div>
      </section>

      {/* Progress & Upcoming Grid */}
      <div className="dashboard__two-col">
        <Card className="dashboard__panel">
          <div className="dashboard__panel-header">
            <h3 className="dashboard__section-title" style={{ marginBottom: 0 }}>Preparation Progress</h3>
            <Link to="/analytics" className="dashboard__panel-link">
              Full Analytics <ArrowRight size={14} />
            </Link>
          </div>
          <div className="dashboard__progress-list">
            <div className="dashboard__progress-item">
              <div className="dashboard__progress-meta">
                <span>DSA Mastery</span>
                <strong>{dsa.solved} / {dsa.total} ({dsaRate}%)</strong>
              </div>
              <div className="progress-bar">
                <div className="progress-bar__fill" style={{ width: `${dsaRate}%` }} />
              </div>
            </div>

            <div className="dashboard__progress-item">
              <div className="dashboard__progress-meta">
                <span>Study Plan Completion</span>
                <strong>{tasks.completed} / {tasks.total} ({taskRate}%)</strong>
              </div>
              <div className="progress-bar">
                <div className="progress-bar__fill progress-bar__fill--success" style={{ width: `${taskRate}%` }} />
              </div>
            </div>

            <div className="dashboard__progress-item">
              <div className="dashboard__progress-meta">
                <span>Interview Prep Revision</span>
                <strong>{interview.revised} / {interview.total} ({interviewRate}%)</strong>
              </div>
              <div className="progress-bar">
                <div className="progress-bar__fill progress-bar__fill--accent" style={{ width: `${interviewRate}%` }} />
              </div>
            </div>
          </div>
        </Card>

        <Card className="dashboard__panel">
          <div className="dashboard__panel-header">
            <h3 className="dashboard__section-title" style={{ marginBottom: 0 }}>Upcoming Tasks &amp; Deadlines</h3>
            <Link to="/planner" className="dashboard__panel-link">
              Open Planner <ArrowRight size={14} />
            </Link>
          </div>
          {tasks.upcoming.length === 0 && jobs.upcomingDeadlines.length === 0 ? (
            <p className="dashboard__empty-note">
              No pending tasks or upcoming deadlines. Add tasks in Study Planner or job deadlines in Jobs.
            </p>
          ) : (
            <ul className="dashboard__upcoming-list">
              {jobs.upcomingDeadlines.map((job) => (
                <li key={`job-${job._id}`} className="dashboard__upcoming-item">
                  <div>
                    <div className="dashboard__upcoming-title">{job.company} — {job.role}</div>
                    <div className="dashboard__upcoming-sub">
                      Application deadline · {new Date(job.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </div>
                  </div>
                  <Badge variant="warning">{job.status}</Badge>
                </li>
              ))}
              {tasks.upcoming.slice(0, 4).map((task) => {
                const isOverdue = task.deadline && new Date(task.deadline) < new Date();
                return (
                  <li key={`task-${task._id}`} className="dashboard__upcoming-item">
                    <div>
                      <div className="dashboard__upcoming-title">{task.title}</div>
                      <div className="dashboard__upcoming-sub">
                        {task.topic}
                        {task.deadline && ` · Due ${new Date(task.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`}
                      </div>
                    </div>
                    <Badge variant={isOverdue ? 'danger' : task.priority === 'High' ? 'warning' : 'default'}>
                      {isOverdue ? 'Overdue' : task.priority}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {/* Quick Access Grid */}
      <section aria-labelledby="modules-heading" style={{ marginTop: 'var(--space-8)' }}>
        <h3 id="modules-heading" className="dashboard__section-title">Quick Access</h3>
        <div className="dashboard__modules-grid">
          {QUICK_LINKS.map(({ to, label, icon: Icon, desc, color }) => (
            <Link key={to} to={to} className="dashboard__module-card">
              <div className={`dashboard__module-icon dashboard__module-icon--${color}`}>
                <Icon size={22} />
              </div>
              <div className="dashboard__module-info">
                <span className="dashboard__module-label">{label}</span>
                <span className="dashboard__module-desc">{desc}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Dynamic Checklist */}
      <section aria-labelledby="getting-started-heading" style={{ marginTop: 'var(--space-8)' }}>
        <h3 id="getting-started-heading" className="dashboard__section-title">Placement Setup Checklist</h3>
        <Card className="dashboard__checklist">
          <ul className="dashboard__checklist-list">
            {checklist.map((item, i) => (
              <li key={item.to} className="dashboard__checklist-item">
                <span className={`dashboard__checklist-num${item.done ? ' dashboard__checklist-num--done' : ''}`}>
                  {item.done ? '✓' : i + 1}
                </span>
                <Link
                  to={item.to}
                  className={`dashboard__checklist-link${item.done ? ' dashboard__checklist-link--done' : ''}`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </section>
    </div>
  );
}
