import { error, json } from '@sveltejs/kit';
import { apis } from '#lib/server/apis.ts';
import type { GoodreadsRow } from '#lib/server/goodreads.ts';
import { addBookToList, createList, getList } from '#lib/server/lists.ts';
import type { RequestHandler } from './$types';

const MAX_BATCH = 15;

export const POST: RequestHandler = async ({ request, locals }) => {
	const userId = locals.user!.id;
	const body = (await request.json().catch(() => null)) as {
		listId?: number | null;
		rows?: GoodreadsRow[];
	} | null;
	if (!body || !Array.isArray(body.rows)) error(400, 'Invalid payload');

	let list =
		body.listId && Number.isInteger(body.listId)
			? await getList(locals.db, body.listId, userId)
			: null;
	if (list && list.kind !== 'book') error(400, 'Target list must be a Books list');
	if (!list) {
		list = await createList(locals.db, {
			name: 'My Books',
			kind: 'book',
			shared: false,
			userId
		});
	}

	const { books } = await apis();
	if (!books.configured) error(503, 'HARDCOVER_TOKEN is not configured');

	const batch = body.rows.slice(0, MAX_BATCH);
	let imported = 0;
	const unmatched: string[] = [];

	for (const row of batch) {
		if (!row.title) continue;
		try {
			const isbn = row.isbn13 || row.isbn;
			let found = isbn ? await books.byIsbn(isbn) : null;
			if (!found) {
				const q = row.author ? `${row.title} ${row.author}` : row.title;
				const hits = await books.search(q);
				if (hits[0]) found = await books.book(hits[0].id);
			}
			if (!found) {
				unmatched.push(row.title);
				continue;
			}
			await addBookToList(locals.db, list.id, found, userId, {
				status: row.shelf,
				seenAt: row.shelf === 'read' && row.dateRead ? `${row.dateRead}T12:00:00.000Z` : undefined
			});
			imported++;
		} catch (e) {
			console.error('Goodreads import row failed', row.title, e);
			unmatched.push(row.title);
		}
	}

	return json({ listId: list.id, imported, unmatched });
};
