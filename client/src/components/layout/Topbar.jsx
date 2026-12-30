import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, Calendar, Clock, Menu, Search } from 'lucide-react';
import { analyticsApi } from '../../api';
import './Topbar.css';

const PAGE_TITLES = {
  '/':           { title: 'Dashboard',          subtitle: 'Your placement preparation overview' },
  '/dsa':        { title: 'DSA Tracker',        subtitle: 'Track your coding practice progress' },
  '/jobs':       { title: 'Jobs & Internships', subtitle: 'Manage your job applications' },
  '/planner':    { title: 'Study Planner',      subtitle: 'Organize your study schedule' },
  '/interview':  { title: 'Interview Prep',     subtitle: 'Prepare for technical interviews' },
  '/board':      { title: 'My Board',           subtitle: 'Your personal notes workspace' },
  '/resume':     { title: 'Resume Manager',     subtitle: 'Manage your resume versions' },
  '/analytics':  { title: 'Analytics',          subtitle: 'Insights from your preparation data' },
};

const QUICK_ROUTES = [
  { to: '/dsa',       label: 'DSA Tracker',    keywords: 'dsa problem leetcode coding array dp tree graph' },
  { to: '/jobs',      label: 'Jobs & Internships', keywords: 'job internship application company role oa interview offer' },
  { to: '/planner',   label: 'Study Planner',  keywords: 'study task planner deadline todo priority' },
  { to: '/interview', label: 'Interview Prep', keywords: 'interview question dbms os cn oop system design' },
  { to: '/board',     label: 'My Board',       keywords: 'note board sticky idea memo' },
  { to: '/resume',    label: 'Resume Manager', keywords: 'resume cv version pdf role' },
  { to: '/analytics', label: 'Analytics',      keywords: 'analytics chart graph stats progress' },
];

function getPageInfo(pathname) {
  const key = Object.keys(PAGE_TITLES)
    .filter((k) => k !== '/')
    .find((k) => pathname.startsWith(k));
  return PAGE_TITLES[key] || PAGE_TITLES['/'];
}

export default function Topbar({ collapsed, onOpenMobile }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { title, subtitle } = getPageInfo(pathname);

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [alerts, setAlerts] = useState({ jobDeadlines: [], pendingTasks: [], overdueCount: 0 });

  const notifRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    let active = true;
    analyticsApi
      .getOverview()
      .then((res) => {
        if (!active || !res?.data) return;
        setAlerts({
          jobDeadlines: res.data.jobs?.upcomingDeadlines || [],
          pendingTasks: (res.data.tasks?.upcoming || []).slice(0, 4),
          overdueCount: res.data.tasks?.overdue || 0,
        });
      })
      .catch(() => {
        // Silent in topbar if backend is temporarily offline
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  const totalAlertCount = alerts.jobDeadlines.length + alerts.overdueCount;
  const filteredRoutes = query.trim()
    ? QUICK_ROUTES.filter(
        (r) =>
          r.label.toLowerCase().includes(query.toLowerCase()) ||
          r.keywords.includes(query.toLowerCase())
      )
    : QUICK_ROUTES;

  const handleSearchSelect = (to) => {
    setSearchOpen(false);
    setQuery('');
    navigate(to);
  };

  return (
    <header
      className={`topbar${collapsed ? ' topbar--sidebar-collapsed' : ''}`}
      role="banner"
    >
      <div className="topbar__left-wrap">
        <button
          className="topbar__menu-btn"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>
        <div className="topbar__left">
          <h1 className="topbar__title">{title}</h1>
          <p className="topbar__subtitle">{subtitle}</p>
        </div>
      </div>

      <div className="topbar__right">
        <div className="topbar__search" role="search" ref={searchRef}>
          <Search size={15} className="topbar__search-icon" />
          <input
            type="search"
            value={query}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && filteredRoutes.length > 0) {
                handleSearchSelect(filteredRoutes[0].to);
              }
            }}
            placeholder="Jump to module…"
            className="topbar__search-input"
            aria-label="Jump to module"
          />
          {searchOpen && (
            <div className="topbar__dropdown topbar__dropdown--search">
              <div className="topbar__dropdown-header">Quick Navigation</div>
              {filteredRoutes.length === 0 ? (
                <div className="topbar__dropdown-empty">No matching module</div>
              ) : (
                filteredRoutes.map((item) => (
                  <button
                    key={item.to}
                    type="button"
                    className="topbar__dropdown-item"
                    onClick={() => handleSearchSelect(item.to)}
                  >
                    {item.label}
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="topbar__notif-wrap" ref={notifRef}>
          <button
            className="topbar__icon-btn"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Upcoming deadlines and alerts"
            title="Upcoming deadlines and alerts"
          >
            <Bell size={18} />
            {totalAlertCount > 0 && (
              <span className="topbar__badge-dot">{totalAlertCount}</span>
            )}
          </button>

          {notifOpen && (
            <div className="topbar__dropdown topbar__dropdown--notif">
              <div className="topbar__dropdown-header">
                Deadlines & Reminders
              </div>
              {alerts.jobDeadlines.length === 0 && alerts.pendingTasks.length === 0 ? (
                <div className="topbar__dropdown-empty">
                  You&apos;re all caught up! No urgent deadlines.
                </div>
              ) : (
                <div className="topbar__notif-list">
                  {alerts.jobDeadlines.map((job) => (
                    <button
                      key={job._id}
                      type="button"
                      className="topbar__notif-item"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/jobs');
                      }}
                    >
                      <Calendar size={14} className="text-warning" />
                      <div>
                        <div className="topbar__notif-title">
                          {job.company} — {job.role}
                        </div>
                        <div className="topbar__notif-sub">
                          Due {new Date(job.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </div>
                      </div>
                    </button>
                  ))}
                  {alerts.pendingTasks.map((task) => (
                    <button
                      key={task._id}
                      type="button"
                      className="topbar__notif-item"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/planner');
                      }}
                    >
                      <Clock size={14} className="text-primary-color" />
                      <div>
                        <div className="topbar__notif-title">{task.title}</div>
                        <div className="topbar__notif-sub">
                          {task.topic} · {task.priority} priority
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <button
          className="topbar__avatar"
          onClick={() => navigate('/analytics')}
          aria-label="View Analytics"
          title="PrepTrack Student — View Analytics"
        >
          <span>P</span>
        </button>
      </div>
    </header>
  );
}
