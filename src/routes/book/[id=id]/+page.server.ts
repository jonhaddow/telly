import { error } from '@sveltejs/kit';
import { apis } from '#lib/server/apis.ts';
import {
	bookStatusOf,
	getListItem,
	refreshListedBook,
	userLists,
	type BookStatus
} from '#lib/server/lists.ts';
import { watchlistActions } from '#lib/server/watchlist-actions.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const { books } = await apis();
	const book = await books.book(params.id);
	if (!book) error(404, 'Not found');

	const userId = locals.user!.id;
	const [allLists] = await Promise.all([
		userLists(locals.db, userId),
		refreshListedBook(locals.db, book)
	]);
	const bookLists = allLists
		.filter((l) => l.kind === 'book')
		.map((l) => ({ id: l.id, name: l.name, shared: l.ownerId === null }));

	const askedId = Number(url.searchParams.get('list')) || null;
	const activeList =
		(askedId ? bookLists.find((l) => l.id === askedId) : null) ?? bookLists[0] ?? null;

	const row = activeList ? await getListItem(locals.db, activeList.id, book.id) : null;
	const status: BookStatus | null = row ? bookStatusOf(row) : null;

	return {
		book,
		bookLists,
		activeList,
		listed: !!row,
		status
	};
};

export const actions: Actions = watchlistActions;
