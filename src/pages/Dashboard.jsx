import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookPlus } from 'lucide-react';
import { listBooks } from '../services/books';
import {
  getTodayDateInput,
  isLoanOverdue,
  listLoans,
} from '../services/loans';

export default function Dashboard() {
  const [books, setBooks] = useState([]);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const today = getTodayDateInput();

  useEffect(() => {
    let active = true;
    Promise.all([listBooks(), listLoans()])
      .then(([booksData, loansData]) => {
        if (active) {
          setBooks(booksData);
          setLoans(loansData);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || 'Failed to load dashboard data from Firestore.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const activeBooks = books.filter((book) => !book.is_archived);
    const totalTitles = activeBooks.length;
    const totalCopies = activeBooks.reduce(
      (sum, book) => sum + Number(book.total_quantity ?? 0),
      0
    );
    const availableCopies = activeBooks.reduce(
      (sum, book) => sum + Number(book.available_quantity ?? 0),
      0
    );
    const borrowedCopies = Math.max(0, totalCopies - availableCopies);

    const activeLoans = loans.filter((loan) => loan.status === 'active');
    const overdueLoans = activeLoans.filter((loan) => isLoanOverdue(loan, today));

    return {
      totalTitles,
      totalCopies,
      availableCopies,
      borrowedCopies,
      activeLoanCount: activeLoans.length,
      overdueLoanCount: overdueLoans.length,
      overdueLoans,
      recentLoans: loans.slice(0, 6),
    };
  }, [books, loans, today]);

  const statCards = [
    {
      label: 'Book titles',
      value: stats.totalTitles,
      hint: 'Active catalog titles',
      alert: false,
    },
    {
      label: 'Physical copies',
      value: stats.totalCopies,
      hint: 'Total active stock',
      alert: false,
    },
    {
      label: 'Available copies',
      value: stats.availableCopies,
      hint: 'On shelf for checkout',
      alert: false,
    },
    {
      label: 'Borrowed copies',
      value: stats.borrowedCopies,
      hint: `${stats.activeLoanCount} active ${
        stats.activeLoanCount === 1 ? 'loan' : 'loans'
      }`,
      alert: false,
    },
    {
      label: 'Overdue loans',
      value: stats.overdueLoanCount,
      hint: 'Past due date',
      alert: stats.overdueLoanCount > 0,
    },
  ];

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1>Dashboard</h1>
          <p>Catalog inventory, active checkouts, and overdue loans</p>
        </div>
        <div className="form-actions">
          <Link to="/borrow" className="btn btn-primary">
            <BookPlus size={16} strokeWidth={1.5} />
            <span>Borrow a book</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert-error" role="alert" style={{ marginBottom: '16px' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="card">
          <p>Loading library statistics…</p>
        </div>
      ) : (
        <>
          <section className="stats-grid" aria-label="Library statistics">
            {statCards.map(({ label, value, hint, alert }) => (
              <div key={label} className={`card stat-card ${alert ? 'stat-alert' : ''}`}>
                <span className="stat-label">{label}</span>
                <div className="stat-value">{value}</div>
                <div className="stat-hint">{hint}</div>
              </div>
            ))}
          </section>

          <section className="dashboard-sections">
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="section-header">
                <h2>Recent transactions</h2>
                <Link to="/transactions" className="section-link">
                  View all
                </Link>
              </div>

              {stats.recentLoans.length === 0 ? (
                <div className="empty-state">
                  No borrowing or return activity recorded yet.
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Borrower</th>
                        <th>Book</th>
                        <th>Due date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recentLoans.map((loan) => {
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
                            </td>
                            <td className="mono">{loan.due_at || '—'}</td>
                            <td>
                              {isReturned ? (
                                <span className="pill pill-success">Returned</span>
                              ) : overdue ? (
                                <span className="pill pill-danger">Overdue</span>
                              ) : (
                                <span className="pill pill-info">Active</span>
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

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="section-header">
                <h2>Overdue records</h2>
                <Link to="/transactions" className="section-link">
                  Manage
                </Link>
              </div>

              {stats.overdueLoans.length === 0 ? (
                <div className="empty-state">
                  No overdue books right now.
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Borrower</th>
                        <th>Book</th>
                        <th>Due date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.overdueLoans.map((loan) => (
                        <tr key={loan.id}>
                          <td>
                            <div className="cell-title">{loan.borrower_name}</div>
                            {loan.student_number && (
                              <div className="cell-subtitle mono">
                                {loan.student_number}
                              </div>
                            )}
                          </td>
                          <td>{loan.book_title}</td>
                          <td>
                            <span className="pill pill-danger mono">{loan.due_at}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
