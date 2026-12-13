import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function Settings() {
  const { user, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');

  const handleLogout = async () => {
    setError('');
    setSigningOut(true);
    try {
      await logout();
    } catch {
      setError('Failed to sign out. Please try again.');
      setSigningOut(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Settings</h1>
        <p>Librarian account details and session controls</p>
      </div>

      <div className="card" style={{ maxWidth: '520px' }}>
        <h2>Signed-in librarian</h2>
        <p style={{ marginBottom: '16px' }}>
          Only authorized librarian accounts created in Firebase Authentication can access
          this system.
        </p>

        {error && (
          <div className="alert-error" role="alert" style={{ marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <div style={{ marginBottom: '20px', fontSize: '14px' }}>
          <div>
            <span style={{ color: 'var(--text-secondary)' }}>Email: </span>
            <span>{user?.email || 'Unknown'}</span>
          </div>
          <div className="mono" style={{ color: 'var(--text-muted)', fontSize: '12px', marginTop: '4px' }}>
            UID: {user?.uid || '—'}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleLogout}
          disabled={signingOut}
        >
          <LogOut size={16} strokeWidth={1.5} />
          <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
        </button>
      </div>
    </div>
  );
}
