import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Plus, Search, Trash2 } from 'lucide-react';
import {
  deleteLoan,
  getTodayDateInput,
  isLoanOverdue,
  listLoans,
  returnLoan,
} from '../services/loans';

export default function Transactions() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [returningId, setReturningId] = useState('');
  const [deletingId, setDeletingId] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const today = getTodayDateInput();

  useEffect(() => {
    let active = true;
    listLoans()
      .then((data) => {
        if (active) {
          setLoans(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || 'Failed to load transactions from Firestore.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredLoans = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return loans.filter((loan) => {
      const overdue = isLoanOverdue(loan, today);

      if (statusFilter === 'active' && loan.status !== 'active') return false;
      if (statusFilter === 'overdue' && !overdue) return false;
      if (statusFilter === 'returned' && loan.status !== 'returned') return false;

      if (query) {
        const borrowerMatch = (loan.borrower_name || '').toLowerCase().includes(query);
        const studentMatch = (loan.student_number || '').toLowerCase().includes(query);
        const bookMatch = (loan.book_title || '').toLowerCase().includes(query);
        if (!borrowerMatch && !studentMatch && !bookMatch) return false;
      }

      return true;
    });
  }, [loans, searchQuery, statusFilter, today]);

  const handleReturn = async (loan) => {
    if (loan.status === 'returned' || returningId) return;

    const confirmed = window.confirm(
      `Confirm return of "${loan.book_title}" borrowed by ${loan.borrower_name}?`
    );
    if (!confirmed) return;

    setError('');
    setActionMessage('');
    setReturningId(loan.id);

    try {
      const returnDate = await returnLoan(loan.id);
      setLoans((prev) =>
        prev.map((item) =>
          item.id === loan.id
            ? { ...item, status: 'returned', returned_at: returnDate }
            : item
        )
      );
      setActionMessage(
        `Returned "${loan.book_title}" for ${loan.borrower_name}.`
      );
    } catch (err) {
      setError(err?.message || 'Unable to process return.');
    } finally {
      setReturningId('');
    }
  };

  const handleDelete = async (loan) => {
    if (deletingId) return;

    const note =
      loan.status === 'active'
        ? ' This is an active loan, so deleting it will also restore 1 available copy.'
        : '';
    const confirmed = window.confirm(
      `Permanently delete the loan record for ${loan.borrower_name} (${loan.book_title})?${note}`
    );
    if (!confirmed) return;

    setError('');
    setActionMessage('');
    setDeletingId(loan.id);

    try {
      await deleteLoan(loan.id);
      setLoans((prev) => prev.filter((item) => item.id !== loan.id));
      setActionMessage(`Deleted loan record for ${loan.borrower_name}.`);
    } catch (err) {
      setError(err?.message || 'Unable to delete loan record.');
    } finally {
      setDeletingId('');
    }
  };

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1>Transactions</h1>
          <p>Active loans, returns, and overdue tracking</p>
        </div>
        <Link to="/borrow" className="btn btn-primary">
          <Plus size={16} strokeWidth={1.5} />
          <span>Borrow a book</span>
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
        <div className="filter-bar" style={{ gridTemplateColumns: '2fr minmax(180px, 1fr)' }}>
          <div className="search-field">
            <Search size={16} strokeWidth={1.5} className="search-icon" />
            <input
              type="search"
              className="form-input search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search borrower, ID, or title"
              aria-label="Search transactions"
            />
          </div>

          <select
            className="form-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by transaction status"
          >
            <option value="all">All transactions</option>
            <option value="active">Active loans</option>
            <option value="overdue">Overdue only</option>
            <option value="returned">Returned</option>
          </select>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div className="empty-state">Loading transactions…</div>
        ) : filteredLoans.length === 0 ? (
          <div className="empty-state">
            {loans.length === 0
              ? 'No borrowing transactions yet. Select "Borrow a book" to record a checkout.'
              : 'No transactions match your current search or filter.'}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Borrower</th>
                  <th>Book</th>
                  <th>Checkout</th>
                  <th>Due date</th>
                  <th>Returned</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredLoans.map((loan) => {
                  const overdue = isLoanOverdue(loan, today);
                  const isReturned = loan.status === 'returned';

                  return (
                    <tr key={loan.id}>
                      <td>
                        <div className="cell-title">{loan.borrower_name}</div>
                        {loan.student_number && (
                          <div className="cell-subtitle mono">
                            {loan.student_number}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="cell-title">{loan.book_title}</div>
                        {loan.book_author && (
                          <div className="cell-subtitle">{loan.book_author}</div>
                        )}
                      </td>
                      <td className="mono">{loan.checked_out_at || '—'}</td>
                      <td className="mono">{loan.due_at || '—'}</td>
                      <td className="mono">{loan.returned_at || '—'}</td>
                      <td>
                        {isReturned ? (
                          <span className="pill pill-success">Returned</span>
                        ) : overdue ? (
                          <span className="pill pill-danger">Overdue</span>
                        ) : (
                          <span className="pill pill-info">Active</span>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          {!isReturned && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleReturn(loan)}
                              disabled={returningId === loan.id || deletingId === loan.id}
                            >
                              <CheckCircle2 size={16} strokeWidth={1.5} />
                              <span>
                                {returningId === loan.id ? 'Returning…' : 'Mark returned'}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => handleDelete(loan)}
                            disabled={deletingId === loan.id || returningId === loan.id}
                          >
                            <Trash2 size={16} strokeWidth={1.5} />
                            <span>
                              {deletingId === loan.id ? 'Deleting…' : 'Delete'}
                            </span>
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
