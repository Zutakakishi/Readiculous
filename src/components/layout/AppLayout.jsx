import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Library,
  BookPlus,
  ArrowLeftRight,
  Settings,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const navItems = [
  { to: '/', label: 'Dashboard', mobileLabel: 'Home', icon: LayoutDashboard, end: true },
  { to: '/books', label: 'Books', mobileLabel: 'Books', icon: Library },
  { to: '/borrow', label: 'Borrow a book', mobileLabel: 'Borrow', icon: BookPlus },
  { to: '/transactions', label: 'Transactions', mobileLabel: 'Loans', icon: ArrowLeftRight },
  { to: '/settings', label: 'Settings', mobileLabel: 'Settings', icon: Settings },
];

export default function AppLayout() {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
  };

  return (
    <div className="app-shell">
      <header className="mobile-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <img
            src="/favicon-32x32.png"
            alt=""
            width={24}
            height={24}
            style={{ borderRadius: '4px', display: 'block' }}
          />
          <span className="brand-title">Readiculous</span>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleLogout}
          aria-label="Sign out"
        >
          <LogOut size={16} strokeWidth={1.5} />
          <span>Sign out</span>
        </button>
      </header>

      <aside className="sidebar">
        <div className="brand">
          <img
            src="/icon-192.png"
            alt="Readiculous logo"
            width={28}
            height={28}
            style={{ borderRadius: '6px', display: 'block', objectFit: 'cover', flexShrink: 0 }}
          />
          <div>
            <div className="brand-title">Readiculous</div>
            <div className="brand-subtitle">Catalog &amp; circulation</div>
          </div>
        </div>

        <nav className="nav-list" aria-label="Main navigation">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''}`
              }
            >
              <Icon size={16} strokeWidth={1.5} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          {user?.email && <div className="user-meta">{user.email}</div>}
          <button
            type="button"
            className="nav-link"
            style={{ width: '100%', background: 'transparent', border: 'none' }}
            onClick={handleLogout}
          >
            <LogOut size={16} strokeWidth={1.5} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <main className="main-area">
        <div className="page-content">
          <Outlet />
        </div>
      </main>

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        {navItems.map(({ to, mobileLabel, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `mobile-nav-item ${isActive ? 'active' : ''}`
            }
          >
            <Icon size={16} strokeWidth={1.5} />
            <span>{mobileLabel}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
