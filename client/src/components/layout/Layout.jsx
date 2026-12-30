
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { useAuth } from '../../context/AuthContext';

import './Layout.css';

export default function Layout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully!');
      navigate('/login', { replace: true });
    } catch (error) {
      toast.error(error.message || 'Logout failed');
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <Topbar
        collapsed={collapsed}
        onOpenMobile={() => setMobileOpen(true)}
      />

      <main
        className={`main-content${collapsed ? ' main-content--expanded' : ''}`}
        id="main-content"
      >
        <div style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: '12px',
          padding: '12px 24px',
        }}>
          <span>{user?.name || user?.email}</span>

          <button
            onClick={handleLogout}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid #ddd',
              cursor: 'pointer',
              background: '#fff',
            }}
          >
            Logout
          </button>
        </div>

        {children}
      </main>
    </div>
  );
}
