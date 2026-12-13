import {
  collection,
  doc,
  getDocs,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';

const loansCollection = collection(db, 'loans');

export function getTodayDateInput() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysToDateInput(dateStr, days) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  const nextYear = date.getFullYear();
  const nextMonth = String(date.getMonth() + 1).padStart(2, '0');
  const nextDay = String(date.getDate()).padStart(2, '0');
  return `${nextYear}-${nextMonth}-${nextDay}`;
}

export async function listLoans() {
  const snapshot = await getDocs(loansCollection);
  const items = snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  }));

  items.sort((a, b) => {
    const aTime = a.created_at?.toMillis ? a.created_at.toMillis() : 0;
    const bTime = b.created_at?.toMillis ? b.created_at.toMillis() : 0;
    return bTime - aTime;
  });

  return items;
}

export async function createLoan({
  bookId,
  borrowerName,
  studentNumber = '',
  checkoutDate,
  dueDate,
}) {
  const cleanBorrower = (borrowerName || '').trim();
  const cleanStudentNumber = (studentNumber || '').trim();

  if (!cleanBorrower) {
    throw new Error('Borrower name is required.');
  }
  if (!bookId) {
    throw new Error('Please select a book to borrow.');
  }
  if (!checkoutDate) {
    throw new Error('Checkout date is required.');
  }
  if (!dueDate) {
    throw new Error('Due date is required.');
  }
  if (dueDate < checkoutDate) {
    throw new Error('Due date cannot be earlier than the checkout date.');
  }

  const bookRef = doc(db, 'books', bookId);
  const loanRef = doc(loansCollection);

  await runTransaction(db, async (transaction) => {
    const bookSnap = await transaction.get(bookRef);
    if (!bookSnap.exists()) {
      throw new Error('Selected book was not found.');
    }

    const bookData = bookSnap.data();
    if (bookData.is_archived) {
      throw new Error('Archived books cannot be borrowed.');
    }

    const available = Number(bookData.available_quantity ?? 0);
    if (available <= 0) {
      throw new Error('No copies of this book are currently available.');
    }

    transaction.update(bookRef, {
      available_quantity: available - 1,
      updated_at: serverTimestamp(),
    });

    transaction.set(loanRef, {
      book_id: bookId,
      book_title: bookData.title || 'Untitled Book',
      book_author: bookData.author || '',
      borrower_name: cleanBorrower,
      student_number: cleanStudentNumber,
      checked_out_at: checkoutDate,
      due_at: dueDate,
      returned_at: null,
      status: 'active',
      created_at: serverTimestamp(),
    });
  });

  return loanRef.id;
}

export function isLoanOverdue(loan, todayStr = getTodayDateInput()) {
  return (
    loan?.status === 'active' &&
    Boolean(loan?.due_at) &&
    loan.due_at < todayStr
  );
}

export async function returnLoan(loanId) {
  if (!loanId) {
    throw new Error('Invalid loan record.');
  }

  const loanRef = doc(db, 'loans', loanId);
  const returnDate = getTodayDateInput();

  await runTransaction(db, async (transaction) => {
    const loanSnap = await transaction.get(loanRef);
    if (!loanSnap.exists()) {
      throw new Error('Loan transaction not found.');
    }

    const loanData = loanSnap.data();
    if (loanData.status === 'returned') {
      throw new Error('This loan has already been returned.');
    }

    const bookRef = doc(db, 'books', loanData.book_id);
    const bookSnap = await transaction.get(bookRef);

    if (bookSnap.exists()) {
      const bookData = bookSnap.data();
      const total = Number(bookData.total_quantity ?? 0);
      const available = Number(bookData.available_quantity ?? 0);
      const nextAvailable = Math.min(total, available + 1);

      transaction.update(bookRef, {
        available_quantity: nextAvailable,
        updated_at: serverTimestamp(),
      });
    }

    transaction.update(loanRef, {
      status: 'returned',
      returned_at: returnDate,
      updated_at: serverTimestamp(),
    });
  });

  return returnDate;
}

export async function deleteLoan(loanId) {
  if (!loanId) {
    throw new Error('Invalid loan record.');
  }

  const loanRef = doc(db, 'loans', loanId);

  await runTransaction(db, async (transaction) => {
    const loanSnap = await transaction.get(loanRef);
    if (!loanSnap.exists()) {
      throw new Error('Loan transaction not found.');
    }

    const loanData = loanSnap.data();

    if (loanData.status === 'active' && loanData.book_id) {
      const bookRef = doc(db, 'books', loanData.book_id);
      const bookSnap = await transaction.get(bookRef);

      if (bookSnap.exists()) {
        const bookData = bookSnap.data();
        const total = Number(bookData.total_quantity ?? 0);
        const available = Number(bookData.available_quantity ?? 0);
        const nextAvailable = Math.min(total, available + 1);

        transaction.update(bookRef, {
          available_quantity: nextAvailable,
          updated_at: serverTimestamp(),
        });
      }
    }

    transaction.delete(loanRef);
  });
}
