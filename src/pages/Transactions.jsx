import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Plus, Search } from 'lucide-react';
import {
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

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1>Transactions</h1>
          <p>Track active loans, process returns, and monitor overdue books.</p>
        </div>
        <Link to="/borrow" className="btn btn-primary">
          <Plus size={18} />
          <span>Borrow a Book</span>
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
        <div className="filter-bar" style={{ gridTemplateColumns: '2fr minmax(180px, 1fr)' }}>
          <div className="search-field">
            <Search size={16} className="search-icon" />
            <input
              type="search"
              className="form-input search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by borrower, student number, or book title..."
              aria-label="Search transactions"
            />
          </div>

          <select
            className="form-input filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by transaction status"
          >
            <option value="all">All Transactions</option>
            <option value="active">Active Loans</option>
            <option value="overdue">Overdue Only</option>
            <option value="returned">Returned</option>
          </select>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div className="empty-state">Loading transactions...</div>
        ) : filteredLoans.length === 0 ? (
          <div className="empty-state">
            {loans.length === 0
              ? 'No borrowing transactions yet. Click "Borrow a Book" to record a checkout.'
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
                  <th>Due Date</th>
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
                          <div className="cell-subtitle">
                            ID: {loan.student_number}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="cell-title">{loan.book_title}</div>
                        {loan.book_author && (
                          <div className="cell-subtitle">{loan.book_author}</div>
                        )}
                      </td>
                      <td>{loan.checked_out_at || '—'}</td>
                      <td>{loan.due_at || '—'}</td>
                      <td>{loan.returned_at || '—'}</td>
                      <td>
                        {isReturned ? (
                          <span className="pill pill-success">Returned</span>
                        ) : overdue ? (
                          <span className="pill pill-danger">Overdue</span>
                        ) : (
                          <span className="pill pill-info">Active</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {isReturned ? (
                          <span className="cell-subtitle">Completed</span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleReturn(loan)}
                            disabled={returningId === loan.id}
                          >
                            <CheckCircle2 size={14} />
                            <span>
                              {returningId === loan.id ? 'Returning...' : 'Mark Returned'}
                            </span>
                          </button>
                        )}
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
