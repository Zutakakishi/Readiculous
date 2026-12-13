import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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

      // Refresh book inventory locally and reset borrower fields
      const refreshed = await listBooks();
      setBooks(refreshed.filter((item) => !item.is_archived));
      setBorrowerName('');
      setStudentNumber('');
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
        <h1>Borrow a Book</h1>
        <p>Record a new student checkout and set a due date.</p>
      </div>

      {loadError && (
        <div className="alert-error" role="alert" style={{ marginBottom: '1rem' }}>
          {loadError}
        </div>
      )}

      {submitError && (
        <div className="alert-error" role="alert" style={{ marginBottom: '1rem' }}>
          {submitError}
        </div>
      )}

      {successMessage && (
        <div className="alert-success" role="status" style={{ marginBottom: '1rem' }}>
          {successMessage}{' '}
          <Link to="/transactions" style={{ textDecoration: 'underline', fontWeight: 600 }}>
            View Transactions
          </Link>
        </div>
      )}

      <div className="card" style={{ maxWidth: '720px' }}>
        {loadingBooks ? (
          <p>Loading available books...</p>
        ) : books.length === 0 ? (
          <div>
            <p style={{ marginBottom: '1rem' }}>
              There are no active books in the catalog yet.
            </p>
            <Link to="/books/new" className="btn btn-primary">
              Add a Book First
            </Link>
          </div>
        ) : (
          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="borrower-name">Borrower Name *</label>
                <input
                  id="borrower-name"
                  type="text"
                  className="form-input"
                  value={borrowerName}
                  onChange={(e) => setBorrowerName(e.target.value)}
                  placeholder="e.g., Maria Santos"
                  disabled={submitting}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="student-number">Student Number (Optional)</label>
                <input
                  id="student-number"
                  type="text"
                  className="form-input"
                  value={studentNumber}
                  onChange={(e) => setStudentNumber(e.target.value)}
                  placeholder="e.g., 2026-0142"
                  disabled={submitting}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="book-select">Select Book *</label>
              <select
                id="book-select"
                className="form-input"
                value={bookId}
                onChange={(e) => setBookId(e.target.value)}
                disabled={submitting}
                required
              >
                <option value="">
                  {availableBooks.length === 0
                    ? 'No books currently available to borrow'
                    : '-- Choose an available book --'}
                </option>
                {books.map((item) => {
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
                <span className="field-hint">
                  {selectedBook.available_quantity} of {selectedBook.total_quantity} copies
                  currently available.
                </span>
              )}
            </div>

            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="checkout-date">Checkout Date *</label>
                <input
                  id="checkout-date"
                  type="date"
                  className="form-input"
                  value={checkoutDate}
                  onChange={(e) => handleCheckoutDateChange(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="due-date">Due Date *</label>
                <input
                  id="due-date"
                  type="date"
                  className="form-input"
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
                {submitting ? 'Recording Checkout...' : 'Confirm Checkout'}
              </button>
              <Link to="/books" className="btn btn-secondary">
                View Books
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
