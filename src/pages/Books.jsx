import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, ArchiveRestore, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  BOOK_CATEGORIES,
  deleteBook,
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

  const handleDelete = async (book) => {
    const confirmed = window.confirm(
      `Permanently delete "${book.title}"? This cannot be undone.`
    );
    if (!confirmed) return;

    setError('');
    setActionMessage('');
    try {
      await deleteBook(book.id);
      setBooks((prev) => prev.filter((item) => item.id !== book.id));
      setActionMessage(`"${book.title}" was deleted.`);
    } catch (err) {
      setError(err?.message || 'Unable to delete book.');
    }
  };

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1>Books</h1>
          <p>Library catalog, categories, and physical copy counts</p>
        </div>
        <Link to="/books/new" className="btn btn-primary">
          <Plus size={16} strokeWidth={1.5} />
          <span>Add book</span>
        </Link>
      </div>

      {error && (
        <div className="alert-error" role="alert" style={{ marginBottom: '16px' }}>
          {error}
        </div>
      )}

      {actionMessage && (
        <div className="alert-success" role="status" style={{ marginBottom: '16px' }}>
          {actionMessage}
        </div>
      )}

      <div className="card" style={{ marginBottom: '16px', padding: '16px' }}>
        <div className="filter-bar">
          <div className="search-field">
            <Search size={16} strokeWidth={1.5} className="search-icon" />
            <input
              type="search"
              className="form-input search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title or author"
              aria-label="Search books by title or author"
            />
          </div>

          <select
            className="form-input"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>
            {BOOK_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            className="form-input"
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            aria-label="Filter by availability"
          >
            <option value="all">All availability</option>
            <option value="available">Available now</option>
            <option value="unavailable">Out of stock</option>
          </select>

          <select
            className="form-input"
            value={archiveFilter}
            onChange={(e) => setArchiveFilter(e.target.value)}
            aria-label="Filter by archive status"
          >
            <option value="active">Active books</option>
            <option value="archived">Archived books</option>
            <option value="all">All records</option>
          </select>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div className="empty-state">Loading books…</div>
        ) : filteredBooks.length === 0 ? (
          <div className="empty-state">
            {books.length === 0
              ? 'No books in the catalog yet. Select "Add book" to create your first record.'
              : 'No books match your current search or filters.'}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title &amp; author</th>
                  <th>Category</th>
                  <th style={{ textAlign: 'right' }}>Available / total</th>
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
                          {book.isbn ? (
                            <span className="mono"> · {book.isbn}</span>
                          ) : null}
                        </div>
                      </td>
                      <td>{book.category}</td>
                      <td style={{ textAlign: 'right' }}>
                        <span className="mono">
                          {available} / {total}
                        </span>
                        {borrowed > 0 && (
                          <div className="cell-subtitle tabular">
                            {borrowed} borrowed
                          </div>
                        )}
                      </td>
                      <td>
                        {book.is_archived ? (
                          <span className="pill pill-muted">Archived</span>
                        ) : available > 0 ? (
                          <span className="pill pill-success">Available</span>
                        ) : (
                          <span className="pill pill-warning">All borrowed</span>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          <Link
                            to={`/books/${book.id}/edit`}
                            className="btn btn-secondary btn-sm"
                          >
                            <Pencil size={16} strokeWidth={1.5} />
                            <span>Edit</span>
                          </Link>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleToggleArchive(book)}
                          >
                            {book.is_archived ? (
                              <>
                                <ArchiveRestore size={16} strokeWidth={1.5} />
                                <span>Restore</span>
                              </>
                            ) : (
                              <>
                                <Archive size={16} strokeWidth={1.5} />
                                <span>Archive</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => handleDelete(book)}
                          >
                            <Trash2 size={16} strokeWidth={1.5} />
                            <span>Delete</span>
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
