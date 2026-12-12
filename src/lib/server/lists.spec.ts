import { describe, expect, it } from 'vitest';
import { user } from './db/schema.ts';
import { fakeFetch } from './fake-apis.ts';
import { hardcover } from './hardcover.ts';
import {
	addBookToList,
	bookStatusOf,
	createList,
	getList,
	listItems,
	renameList,
	setBookStatus,
	userLists
} from './lists.ts';
import { testDb } from './test-db.ts';

const books = hardcover('fake', fakeFetch);

describe('lists', () => {
	it('keeps private lists hidden from other household members', async () => {
		const db = await testDb();
		await db.insert(user).values([
			{ email: 'a@example.com', name: 'A' },
			{ email: 'b@example.com', name: 'B' }
		]);
		const aBooks = await createList(db, {
			name: 'A Books',
			kind: 'book',
			shared: false,
			userId: 1
		});
		await createList(db, { name: 'B Books', kind: 'book', shared: false, userId: 2 });

		const aLists = await userLists(db, 1);
		expect(aLists.map((l) => l.name)).toEqual(['Together · TV', 'Together · Films', 'A Books']);
		expect(await getList(db, aBooks.id, 1)).not.toBeNull();
		expect(await getList(db, aBooks.id, 2)).toBeNull();

		expect((await renameList(db, aBooks.id, 1, 'Reading List'))?.name).toBe('Reading List');
		expect(await renameList(db, aBooks.id, 2, 'Hacked')).toBeNull();
	});

	it('tracks Want to read, Reading and Read states for books', async () => {
		const db = await testDb();
		await db.insert(user).values({ email: 'a@example.com', name: 'A' });
		const list = await createList(db, { name: 'My Books', kind: 'book', shared: false, userId: 1 });
		const book = (await books.book(5001))!;

		await addBookToList(db, list.id, book, 1);
		expect(bookStatusOf((await listItems(db, list.id))[0])).toBe('want');

		await setBookStatus(db, list.id, book, 'reading', 1);
		expect(bookStatusOf((await listItems(db, list.id))[0])).toBe('reading');

		await setBookStatus(db, list.id, book, 'read', 1);
		expect(bookStatusOf((await listItems(db, list.id))[0])).toBe('read');
	});
});
