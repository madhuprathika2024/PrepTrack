import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Code2, Briefcase, BookOpen,
  MessageSquare, StickyNote, FileText, BarChart3,
  ChevronLeft, ChevronRight, GraduationCap, X
} from 'lucide-react';
import './Sidebar.css';

const NAV_ITEMS = [
  { to: '/',               label: 'Dashboard',      icon: LayoutDashboard },
  { to: '/dsa',            label: 'DSA Tracker',    icon: Code2 },
  { to: '/jobs',           label: 'Jobs',           icon: Briefcase },
  { to: '/planner',        label: 'Study Planner',  icon: BookOpen },
  { to: '/interview',      label: 'Interview Prep', icon: MessageSquare },
  { to: '/board',          label: 'My Board',       icon: StickyNote },
  { to: '/resume',         label: 'Resume Manager', icon: FileText },
  { to: '/analytics',      label: 'Analytics',      icon: BarChart3 },
];

export default function Sidebar({ collapsed, onToggle, mobileOpen, onCloseMobile }) {
  const location = useLocation();

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside className={`sidebar${collapsed ? ' sidebar--collapsed' : ''}${mobileOpen ? ' sidebar--mobile-open' : ''}`}>
        {/* Logo */}
        <div className="sidebar__logo">
          <div className="sidebar__logo-icon">
            <GraduationCap size={20} />
          </div>
          {!collapsed && (
            <div className="sidebar__logo-text">
              <span className="sidebar__logo-title">PrepTrack</span>
              <span className="sidebar__logo-sub">Placement Platform</span>
            </div>
          )}
          <button
            className="sidebar__mobile-close"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="sidebar__nav" aria-label="Main navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const isActive = to === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(to);

            return (
              <NavLink
                key={to}
                to={to}
                onClick={onCloseMobile}
                className={`sidebar__link${isActive ? ' sidebar__link--active' : ''}`}
                title={collapsed ? label : undefined}
              >
                <span className="sidebar__link-icon">
                  <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
                </span>
                {!collapsed && (
                  <span className="sidebar__link-label">{label}</span>
                )}
                {isActive && !collapsed && (
                  <span className="sidebar__link-indicator" aria-hidden="true" />
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Collapse Toggle */}
        <button
          className="sidebar__toggle"
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </aside>
    </>
  );
}
