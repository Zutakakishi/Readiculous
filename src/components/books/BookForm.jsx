import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BOOK_CATEGORIES } from '../../services/books';

export default function BookForm({
  initialValues = {},
  borrowedCount = 0,
  submitLabel = 'Save Book',
  onSubmit,
}) {
  const [title, setTitle] = useState(initialValues.title || '');
  const [author, setAuthor] = useState(initialValues.author || '');
  const [category, setCategory] = useState(initialValues.category || BOOK_CATEGORIES[0]);
  const [isbn, setIsbn] = useState(initialValues.isbn || '');
  const [description, setDescription] = useState(initialValues.description || '');
  const [totalQuantity, setTotalQuantity] = useState(
    initialValues.total_quantity !== undefined ? String(initialValues.total_quantity) : '1'
  );
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const parsedTotal = Number.parseInt(totalQuantity, 10);
    if (!title.trim() || !author.trim() || !category) {
      setError('Title, author, and category are required.');
      return;
    }
    if (Number.isNaN(parsedTotal) || parsedTotal < 0) {
      setError('Total quantity must be 0 or greater.');
      return;
    }
    if (parsedTotal < borrowedCount) {
      setError(
        `Total quantity cannot be less than ${borrowedCount} (currently borrowed copies).`
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        title,
        author,
        category,
        isbn,
        description,
        total_quantity: parsedTotal,
      });
    } catch (err) {
      setError(err?.message || 'Unable to save book. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <form className="form-stack" onSubmit={handleSubmit} noValidate>
      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="form-grid">
        <div className="form-group">
          <label htmlFor="book-title">Title *</label>
          <input
            id="book-title"
            type="text"
            className="form-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Introduction to Biology"
            disabled={submitting}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="book-author">Author *</label>
          <input
            id="book-author"
            type="text"
            className="form-input"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="e.g., Jane Doe"
            disabled={submitting}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="book-category">Category *</label>
          <select
            id="book-category"
            className="form-input"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            disabled={submitting}
          >
            {BOOK_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="book-isbn">ISBN (Optional)</label>
          <input
            id="book-isbn"
            type="text"
            className="form-input"
            value={isbn}
            onChange={(e) => setIsbn(e.target.value)}
            placeholder="e.g., 978-0-13-110362-7"
            disabled={submitting}
          />
        </div>

        <div className="form-group">
          <label htmlFor="book-quantity">Total Physical Copies *</label>
          <input
            id="book-quantity"
            type="number"
            min={borrowedCount}
            step="1"
            className="form-input"
            value={totalQuantity}
            onChange={(e) => setTotalQuantity(e.target.value)}
            disabled={submitting}
            required
          />
          {borrowedCount > 0 && (
            <span className="field-hint">
              {borrowedCount} {borrowedCount === 1 ? 'copy is' : 'copies are'} currently borrowed.
            </span>
          )}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="book-description">Description (Optional)</label>
        <textarea
          id="book-description"
          rows={3}
          className="form-input"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short summary or edition notes..."
          disabled={submitting}
        />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
        <Link to="/books" className="btn btn-secondary">
          Cancel
        </Link>
      </div>
    </form>
  );
}
