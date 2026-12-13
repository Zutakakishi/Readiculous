import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, ArchiveRestore, Pencil, Plus, Search } from 'lucide-react';
import {
  BOOK_CATEGORIES,
  listBooks,
  setBookArchived,
} from '../services/books';

export default function Books() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [archiveFilter, setArchiveFilter] = useState('active');

  useEffect(() => {
    let active = true;
    listBooks()
      .then((data) => {
        if (active) {
          setBooks(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || 'Failed to load books from Firestore.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredBooks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return books.filter((book) => {
      if (archiveFilter === 'active' && book.is_archived) return false;
      if (archiveFilter === 'archived' && !book.is_archived) return false;

      if (categoryFilter !== 'all' && book.category !== categoryFilter) {
        return false;
      }

      const available = Number(book.available_quantity ?? 0);
      if (availabilityFilter === 'available' && available <= 0) return false;
      if (availabilityFilter === 'unavailable' && available > 0) return false;

      if (query) {
        const titleMatch = (book.title || '').toLowerCase().includes(query);
        const authorMatch = (book.author || '').toLowerCase().includes(query);
        if (!titleMatch && !authorMatch) return false;
      }

      return true;
    });
  }, [books, searchQuery, categoryFilter, availabilityFilter, archiveFilter]);

  const handleToggleArchive = async (book) => {
    const nextArchived = !book.is_archived;
    const actionWord = nextArchived ? 'archive' : 'restore';
    const confirmed = window.confirm(
      `Are you sure you want to ${actionWord} "${book.title}"?`
    );
    if (!confirmed) return;

    setError('');
    setActionMessage('');
    try {
      await setBookArchived(book.id, nextArchived);
      setBooks((prev) =>
        prev.map((item) =>
          item.id === book.id ? { ...item, is_archived: nextArchived } : item
        )
      );
      setActionMessage(
        `"${book.title}" was ${nextArchived ? 'archived' : 'restored'}.`
      );
    } catch (err) {
      setError(err?.message || `Unable to ${actionWord} book.`);
    }
  };

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1>Books</h1>
          <p>Manage the school library catalog, categories, and copy counts.</p>
        </div>
        <Link to="/books/new" className="btn btn-primary">
          <Plus size={18} />
          <span>Add Book</span>
        </Link>
      </div>

      {error && (
        <div className="alert-error" role="alert" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {actionMessage && (
        <div className="alert-success" role="status" style={{ marginBottom: '1rem' }}>
          {actionMessage}
        </div>
      )}

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="filter-bar">
          <div className="search-field">
            <Search size={16} className="search-icon" />
            <input
              type="search"
              className="form-input search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title or author..."
              aria-label="Search books by title or author"
            />
          </div>

          <select
            className="form-input filter-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {BOOK_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            className="form-input filter-select"
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            aria-label="Filter by availability"
          >
            <option value="all">All Availability</option>
            <option value="available">Available Now</option>
            <option value="unavailable">Out of Stock (0 available)</option>
          </select>

          <select
            className="form-input filter-select"
            value={archiveFilter}
            onChange={(e) => setArchiveFilter(e.target.value)}
            aria-label="Filter by archive status"
          >
            <option value="active">Active Books</option>
            <option value="archived">Archived Books</option>
            <option value="all">All Records</option>
          </select>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div className="empty-state">Loading books...</div>
        ) : filteredBooks.length === 0 ? (
          <div className="empty-state">
            {books.length === 0
              ? 'No books in the library yet. Click "Add Book" to create your first record.'
              : 'No books match your current search or filters.'}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title & Author</th>
                  <th>Category</th>
                  <th>Copies (Avail / Total)</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBooks.map((book) => {
                  const available = Number(book.available_quantity ?? 0);
                  const total = Number(book.total_quantity ?? 0);
                  const borrowed = Math.max(0, total - available);

                  return (
                    <tr key={book.id}>
                      <td>
                        <div className="cell-title">{book.title}</div>
                        <div className="cell-subtitle">
                          {book.author}
                          {book.isbn ? ` • ISBN: ${book.isbn}` : ''}
                        </div>
                      </td>
                      <td>{book.category}</td>
                      <td>
                        <strong>{available}</strong> / {total}
                        {borrowed > 0 && (
                          <span className="cell-subtitle" style={{ display: 'block' }}>
                            {borrowed} borrowed
                          </span>
                        )}
                      </td>
                      <td>
                        {book.is_archived ? (
                          <span className="pill pill-muted">Archived</span>
                        ) : available > 0 ? (
                          <span className="pill pill-success">Available</span>
                        ) : (
                          <span className="pill pill-warning">All Borrowed</span>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          <Link
                            to={`/books/${book.id}/edit`}
                            className="btn btn-secondary btn-sm"
                          >
                            <Pencil size={14} />
                            <span>Edit</span>
                          </Link>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleToggleArchive(book)}
                          >
                            {book.is_archived ? (
                              <>
                                <ArchiveRestore size={14} />
                                <span>Restore</span>
                              </>
                            ) : (
                              <>
                                <Archive size={14} />
                                <span>Archive</span>
                              </>
                            )}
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
      </div>
    </div>
  );
}
