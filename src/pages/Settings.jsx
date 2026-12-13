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
        <p>Librarian account details and session controls.</p>
      </div>

      <div className="card" style={{ maxWidth: '520px' }}>
        <h2>Signed-In Librarian</h2>
        <p style={{ marginBottom: '1rem' }}>
          Only authorized librarian accounts created in Firebase Authentication can access
          this system.
        </p>

        {error && (
          <div className="alert-error" role="alert" style={{ marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        <div style={{ marginBottom: '1.25rem', fontSize: '0.925rem' }}>
          <div>
            <strong>Email:</strong> {user?.email || 'Unknown'}
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.825rem', marginTop: '0.25rem' }}>
            <strong>User ID:</strong> {user?.uid || '—'}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleLogout}
          disabled={signingOut}
        >
          <LogOut size={16} />
          <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );
}
