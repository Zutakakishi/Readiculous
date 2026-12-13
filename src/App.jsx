import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { firebaseConfigError } from './services/firebase';
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Books from './pages/Books';
import AddBook from './pages/AddBook';
import EditBook from './pages/EditBook';
import BorrowBook from './pages/BorrowBook';
import Transactions from './pages/Transactions';
import Settings from './pages/Settings';

export default function App() {
  if (firebaseConfigError) {
    return (
      <div className="auth-shell">
        <div className="card auth-card">
          <h1 style={{ margin: '0 0 0.5rem', fontSize: '1.25rem' }}>
            Firebase Configuration Missing
          </h1>
          <div className="alert-error" role="alert" style={{ marginBottom: '1rem' }}>
            {firebaseConfigError}
          </div>
          <p>
            If you are viewing this on Vercel, add these variables in{' '}
            <strong>Project Settings → Environment Variables</strong> and then{' '}
            <strong>Redeploy</strong>. Locally, check your <code>.env.local</code> file.
          </p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/books" element={<Books />} />
            <Route path="/books/new" element={<AddBook />} />
            <Route path="/books/:id/edit" element={<EditBook />} />
            <Route path="/borrow" element={<BorrowBook />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
