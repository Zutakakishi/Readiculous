import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import BookForm from '../components/books/BookForm';
import { getBookById, updateBook } from '../services/books';

export default function EditBook() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getBookById(id)
      .then((data) => {
        if (active) setBook(data);
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Unable to load book.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleUpdate = async (values) => {
    await updateBook(id, values);
    navigate('/books');
  };

  const borrowedCount = book
    ? Math.max(0, Number(book.total_quantity ?? 0) - Number(book.available_quantity ?? 0))
    : 0;

  return (
    <div>
      <div className="page-header">
        <h1>Edit Book</h1>
        <p>Update book details or adjust total physical copies.</p>
      </div>

      <div className="card">
        {loading ? (
          <p>Loading book details...</p>
        ) : error ? (
          <div>
            <div className="alert-error" role="alert" style={{ marginBottom: '1rem' }}>
              {error}
            </div>
            <Link to="/books" className="btn btn-secondary">
              Back to Books
            </Link>
          </div>
        ) : (
          <BookForm
            initialValues={book}
            borrowedCount={borrowedCount}
            submitLabel="Save Changes"
            onSubmit={handleUpdate}
          />
        )}
      </div>
    </div>
  );
}
