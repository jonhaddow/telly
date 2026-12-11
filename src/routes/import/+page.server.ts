import { userLists } from '#lib/server/lists.ts';
import { watchlistActions } from '#lib/server/watchlist-actions.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const lists = (await userLists(locals.db, locals.user!.id))
		.filter((l) => l.kind === 'book')
		.map((l) => ({ id: l.id, name: l.name, shared: l.ownerId === null }));
	const asked = Number(url.searchParams.get('listId')) || null;
	const selectedListId =
		(asked && lists.some((l) => l.id === asked) ? asked : null) ?? lists[0]?.id ?? null;
	return { lists, selectedListId };
};

export const actions: Actions = { createList: watchlistActions.createList };
