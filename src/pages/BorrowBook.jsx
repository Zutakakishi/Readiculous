import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { listBooks } from '../services/books';
import {
  addDaysToDateInput,
  createLoan,
  getTodayDateInput,
} from '../services/loans';

export default function BorrowBook() {
  const today = getTodayDateInput();

  const [books, setBooks] = useState([]);
  const [loadingBooks, setLoadingBooks] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [borrowerName, setBorrowerName] = useState('');
  const [studentNumber, setStudentNumber] = useState('');
  const [bookSearch, setBookSearch] = useState('');
  const [bookId, setBookId] = useState('');
  const [checkoutDate, setCheckoutDate] = useState(today);
  const [dueDate, setDueDate] = useState(addDaysToDateInput(today, 7));

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    let active = true;
    listBooks()
      .then((data) => {
        if (active) {
          setBooks(data.filter((item) => !item.is_archived));
          setLoadError('');
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(err?.message || 'Failed to load books from Firestore.');
        }
      })
      .finally(() => {
        if (active) setLoadingBooks(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const availableBooks = useMemo(
    () => books.filter((item) => Number(item.available_quantity ?? 0) > 0),
    [books]
  );

  const filteredBooks = useMemo(() => {
    const query = bookSearch.trim().toLowerCase();
    if (!query) return books;
    return books.filter((item) => {
      const titleMatch = (item.title || '').toLowerCase().includes(query);
      const authorMatch = (item.author || '').toLowerCase().includes(query);
      return titleMatch || authorMatch || item.id === bookId;
    });
  }, [books, bookSearch, bookId]);

  const selectedBook = useMemo(
    () => books.find((item) => item.id === bookId) || null,
    [books, bookId]
  );

  const handleCheckoutDateChange = (value) => {
    setCheckoutDate(value);
    if (value && (!dueDate || dueDate < value)) {
      setDueDate(addDaysToDateInput(value, 7));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    setSuccessMessage('');

    if (!borrowerName.trim()) {
      setSubmitError('Please enter the borrower name.');
      return;
    }
    if (!bookId) {
      setSubmitError('Please select an available book.');
      return;
    }
    if (!checkoutDate || !dueDate) {
      setSubmitError('Please provide both checkout and due dates.');
      return;
    }
    if (dueDate < checkoutDate) {
      setSubmitError('Due date cannot be earlier than checkout date.');
      return;
    }

    setSubmitting(true);
    try {
      await createLoan({
        bookId,
        borrowerName,
        studentNumber,
        checkoutDate,
        dueDate,
      });

      const borrowedTitle = selectedBook?.title || 'the selected book';
      setSuccessMessage(
        `Checkout recorded for ${borrowerName.trim()} (${borrowedTitle}).`
      );

      const refreshed = await listBooks();
      setBooks(refreshed.filter((item) => !item.is_archived));
      setBorrowerName('');
      setStudentNumber('');
      setBookSearch('');
      setBookId('');
    } catch (err) {
      setSubmitError(err?.message || 'Unable to record checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Borrow a book</h1>
        <p>Record a student checkout and set the return due date</p>
      </div>

      {loadError && (
        <div className="alert-error" role="alert" style={{ marginBottom: '16px' }}>
          {loadError}
        </div>
      )}

      {submitError && (
        <div className="alert-error" role="alert" style={{ marginBottom: '16px' }}>
          {submitError}
        </div>
      )}

      {successMessage && (
        <div className="alert-success" role="status" style={{ marginBottom: '16px' }}>
          {successMessage}{' '}
          <Link to="/transactions" style={{ textDecoration: 'underline', fontWeight: 500 }}>
            View transactions
          </Link>
        </div>
      )}

      <div className="card" style={{ maxWidth: '720px' }}>
        {loadingBooks ? (
          <p>Loading available books…</p>
        ) : books.length === 0 ? (
          <div>
            <p style={{ marginBottom: '16px' }}>
              There are no active books in the catalog yet.
            </p>
            <Link to="/books/new" className="btn btn-primary">
              Add a book first
            </Link>
          </div>
        ) : (
          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="borrower-name">Borrower name *</label>
                <input
                  id="borrower-name"
                  type="text"
                  className="form-input"
                  value={borrowerName}
                  onChange={(e) => setBorrowerName(e.target.value)}
                  placeholder="Maria Santos"
                  disabled={submitting}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="student-number">Student number (optional)</label>
                <input
                  id="student-number"
                  type="text"
                  className="form-input mono"
                  value={studentNumber}
                  onChange={(e) => setStudentNumber(e.target.value)}
                  placeholder="2026-0142"
                  disabled={submitting}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="book-search">Select book *</label>
              <div className="search-field" style={{ marginBottom: '8px' }}>
                <Search size={16} strokeWidth={1.5} className="search-icon" />
                <input
                  id="book-search"
                  type="search"
                  className="form-input search-input"
                  value={bookSearch}
                  onChange={(e) => setBookSearch(e.target.value)}
                  placeholder="Search book by title or author"
                  disabled={submitting}
                />
              </div>
              <select
                id="book-select"
                className="form-input"
                value={bookId}
                onChange={(e) => setBookId(e.target.value)}
                disabled={submitting}
                aria-label="Select book"
                required
              >
                <option value="">
                  {availableBooks.length === 0
                    ? 'No books currently available'
                    : filteredBooks.length === 0
                      ? 'No matching books found'
                      : `Choose an available book (${filteredBooks.length} shown)`}
                </option>
                {filteredBooks.map((item) => {
                  const available = Number(item.available_quantity ?? 0);
                  const total = Number(item.total_quantity ?? 0);
                  return (
                    <option
                      key={item.id}
                      value={item.id}
                      disabled={available <= 0}
                    >
                      {item.title} — {item.author} ({available}/{total} available)
                    </option>
                  );
                })}
              </select>
              {selectedBook && (
                <span className="field-hint tabular">
                  {selectedBook.available_quantity} of {selectedBook.total_quantity} copies
                  available
                </span>
              )}
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="checkout-date">Checkout date *</label>
                <input
                  id="checkout-date"
                  type="date"
                  className="form-input mono"
                  value={checkoutDate}
                  onChange={(e) => handleCheckoutDateChange(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="due-date">Due date *</label>
                <input
                  id="due-date"
                  type="date"
                  className="form-input mono"
                  min={checkoutDate}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || availableBooks.length === 0}
              >
                {submitting ? 'Recording checkout…' : 'Confirm checkout'}
              </button>
              <Link to="/books" className="btn btn-secondary">
                View books
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
