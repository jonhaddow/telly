import { error, json } from '@sveltejs/kit';
import type { GoodreadsRow } from '#lib/goodreads.ts';
import { apis } from '#lib/server/apis.ts';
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

	let list;
	if (body.listId != null) {
		if (!Number.isInteger(body.listId) || body.listId <= 0) error(400, 'Invalid list');
		list = await getList(locals.db, body.listId, userId);
		if (!list) error(404, 'List not found');
		if (list.kind !== 'book') error(400, 'Target list must be a Books list');
	} else {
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
			let found: {
				id: number;
				name: string;
				author: string | null;
				cover: string | null;
				genres: string[];
			} | null = isbn ? await books.byIsbn(isbn) : null;
			if (!found) {
				const q = row.author ? `${row.title} ${row.author}` : row.title;
				const hits = await books.search(q);
				// Avoid a third fetch per row; opening the book refreshes genres.
				if (hits[0]) found = { ...hits[0], genres: [] };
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
