import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookPlus, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { createBook, listBooks } from '../services/books';
import { SAMPLE_BOOKS } from '../data/sampleBooks';

export default function Settings() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');

  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState('');
  const [seedError, setSeedError] = useState('');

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

  const handleSeedBooks = async () => {
    setSeedError('');
    setSeedMessage('');
    setSeeding(true);

    try {
      const existing = await listBooks();
      const existingTitles = new Set(
        existing.map((book) => (book.title || '').trim().toLowerCase())
      );

      const toAdd = SAMPLE_BOOKS.filter(
        (book) => !existingTitles.has(book.title.trim().toLowerCase())
      );

      if (toAdd.length === 0) {
        setSeedMessage('All 20 sample books are already in your catalog.');
        return;
      }

      await Promise.all(toAdd.map((book) => createBook(book)));
      setSeedMessage(`Added ${toAdd.length} sample books to your catalog.`);
    } catch (err) {
      setSeedError(err?.message || 'Unable to add sample books.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Settings</h1>
        <p>Librarian account details and catalog tools</p>
      </div>

      <div className="form-stack" style={{ maxWidth: '560px' }}>
        <div className="card">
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

        <div className="card">
          <h2>Appearance</h2>
          <p style={{ marginBottom: '16px' }}>
            Choose light or dark mode for the library interface.
          </p>
          <div className="form-actions">
            <button
              type="button"
              className={`btn ${theme === 'light' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTheme('light')}
              aria-pressed={theme === 'light'}
            >
              <Sun size={16} strokeWidth={1.5} />
              <span>Light mode</span>
            </button>
            <button
              type="button"
              className={`btn ${theme === 'dark' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTheme('dark')}
              aria-pressed={theme === 'dark'}
            >
              <Moon size={16} strokeWidth={1.5} />
              <span>Dark mode</span>
            </button>
          </div>
        </div>

        <div className="card">
          <h2>Sample catalog data</h2>
          <p style={{ marginBottom: '16px' }}>
            Populate Firestore with 20 real books across all categories for testing. Books
            already in your catalog are skipped automatically.
          </p>

          {seedError && (
            <div className="alert-error" role="alert" style={{ marginBottom: '16px' }}>
              {seedError}
            </div>
          )}

          {seedMessage && (
            <div className="alert-success" role="status" style={{ marginBottom: '16px' }}>
              {seedMessage}{' '}
              <Link to="/books" style={{ textDecoration: 'underline', fontWeight: 500 }}>
                View books
              </Link>
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSeedBooks}
            disabled={seeding}
          >
            <BookPlus size={16} strokeWidth={1.5} />
            <span>{seeding ? 'Adding sample books…' : 'Add 20 sample books'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
