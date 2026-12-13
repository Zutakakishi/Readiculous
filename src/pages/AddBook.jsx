import { useNavigate } from 'react-router-dom';
import BookForm from '../components/books/BookForm';
import { createBook } from '../services/books';

export default function AddBook() {
  const navigate = useNavigate();

  const handleCreate = async (values) => {
    await createBook(values);
    navigate('/books');
  };

  return (
    <div>
      <div className="page-header">
        <h1>Add Book</h1>
        <p>Create a new book record in the library catalog.</p>
      </div>
      <div className="card">
        <BookForm submitLabel="Add Book" onSubmit={handleCreate} />
      </div>
    </div>
  );
}
