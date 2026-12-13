import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';

export const BOOK_CATEGORIES = [
  'Fiction',
  'Non-Fiction',
  'Science',
  'Mathematics',
  'History',
  'Literature',
  'Reference',
  'Technology',
  'Arts',
  'Other',
];

const booksCollection = collection(db, 'books');

function normalizeBookInput(data) {
  const title = (data.title || '').trim();
  const author = (data.author || '').trim();
  const category = (data.category || '').trim();
  const isbn = (data.isbn || '').trim();
  const description = (data.description || '').trim();
  const totalQuantity = Number.parseInt(data.total_quantity, 10);

  if (!title) throw new Error('Book title is required.');
  if (!author) throw new Error('Author name is required.');
  if (!category) throw new Error('Category is required.');
  if (Number.isNaN(totalQuantity) || totalQuantity < 0) {
    throw new Error('Total quantity must be 0 or greater.');
  }

  return {
    title,
    author,
    category,
    isbn,
    description,
    total_quantity: totalQuantity,
  };
}

export async function listBooks() {
  const snapshot = await getDocs(booksCollection);
  const items = snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  }));

  items.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
  return items;
}

export async function getBookById(bookId) {
  const bookRef = doc(db, 'books', bookId);
  const snapshot = await getDoc(bookRef);

  if (!snapshot.exists()) {
    throw new Error('Book record not found.');
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
}

export async function createBook(data) {
  const cleaned = normalizeBookInput(data);

  const docRef = await addDoc(booksCollection, {
    ...cleaned,
    available_quantity: cleaned.total_quantity,
    is_archived: false,
    created_at: serverTimestamp(),
    updated_at: serverTimestamp(),
  });

  return docRef.id;
}

export async function updateBook(bookId, data) {
  const cleaned = normalizeBookInput(data);
  const bookRef = doc(db, 'books', bookId);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(bookRef);
    if (!snapshot.exists()) {
      throw new Error('Book record not found.');
    }

    const current = snapshot.data();
    const oldTotal = Number(current.total_quantity ?? 0);
    const oldAvailable = Number(current.available_quantity ?? 0);
    const borrowedCount = Math.max(0, oldTotal - oldAvailable);

    if (cleaned.total_quantity < borrowedCount) {
      throw new Error(
        `Cannot set total quantity below ${borrowedCount} because ${borrowedCount} ${
          borrowedCount === 1 ? 'copy is' : 'copies are'
        } currently borrowed.`
      );
    }

    const nextAvailable = cleaned.total_quantity - borrowedCount;

    transaction.update(bookRef, {
      ...cleaned,
      available_quantity: nextAvailable,
      updated_at: serverTimestamp(),
    });
  });
}

export async function setBookArchived(bookId, isArchived) {
  const bookRef = doc(db, 'books', bookId);
  await updateDoc(bookRef, {
    is_archived: Boolean(isArchived),
    updated_at: serverTimestamp(),
  });
}

export async function deleteBook(bookId) {
  if (!bookId) {
    throw new Error('Invalid book record.');
  }
  const bookRef = doc(db, 'books', bookId);
  await deleteDoc(bookRef);
}
