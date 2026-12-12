import { apis } from '#lib/server/apis.ts';
import { listedIdsByKind, userLists } from '#lib/server/lists.ts';
import { watchlistActions } from '#lib/server/watchlist-actions.ts';
import { MEDIA_KINDS, type MediaKind } from '#lib/titles.ts';
import type { Actions, PageServerLoad } from './$types';

export type SearchResult = {
	kind: MediaKind;
	id: number;
	name: string;
	subtitle: string | null;
	poster: string | null;
	rating: number | null;
	listIds: number[];
};

export const load: PageServerLoad = async ({ url, locals, cookies }) => {
	const userId = locals.user!.id;
	const lists = await userLists(locals.db, userId);
	const askedKind = MEDIA_KINDS.find((k) => k === url.searchParams.get('kind'));
	const cookieListId = Number(cookies.get('active_list')) || null;
	const cookieKind = lists.find((l) => l.id === cookieListId)?.kind;
	const kind: MediaKind = askedKind ?? cookieKind ?? 'tv';
	const matchingLists = lists
		.filter((l) => l.kind === kind)
		.map((l) => ({ id: l.id, name: l.name, shared: l.ownerId === null }));

	const q = url.searchParams.get('q')?.trim().slice(0, 100) ?? '';
	if (!q)
		return {
			q,
			kind,
			matchingLists,
			results: [] as SearchResult[],
			failed: false,
			unconfigured: false
		};

	try {
		const { tmdb, books } = await apis();
		if (kind === 'book') {
			if (!books.configured) {
				return {
					q,
					kind,
					matchingLists,
					results: [] as SearchResult[],
					failed: false,
					unconfigured: true
				};
			}
			const [found, listed] = await Promise.all([
				books.search(q),
				listedIdsByKind(locals.db, userId, 'book')
			]);
			const results: SearchResult[] = found.map((b) => ({
				kind: 'book',
				id: b.id,
				name: b.name,
				subtitle: [b.author, b.year].filter(Boolean).join(' · ') || null,
				poster: b.cover,
				rating: b.rating,
				listIds: listed.get(b.id) ?? []
			}));
			return { q, kind, matchingLists, results, failed: false, unconfigured: false };
		}

		const [found, listed] = await Promise.all([
			tmdb.search(q),
			listedIdsByKind(locals.db, userId, kind)
		]);
		const results: SearchResult[] = found
			.filter((r) => r.kind === kind)
			.map((r) => ({
				kind: r.kind,
				id: r.id,
				name: r.name,
				subtitle: r.years,
				poster: r.poster,
				rating: null,
				listIds: listed.get(r.id) ?? []
			}));
		return { q, kind, matchingLists, results, failed: false, unconfigured: false };
	} catch (e) {
		console.error(e);
		return {
			q,
			kind,
			matchingLists,
			results: [] as SearchResult[],
			failed: true,
			unconfigured: false
		};
	}
};

export const actions: Actions = watchlistActions;
