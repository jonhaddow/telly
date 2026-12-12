import { error } from '@sveltejs/kit';
import { today } from '#lib/dates.ts';
import { apis } from '#lib/server/apis.ts';
import { episodeActions } from '#lib/server/episode-actions.ts';
import { watchedEpisodes } from '#lib/server/episodes.ts';
import { defaultListFor, getList } from '#lib/server/lists.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const userId = locals.user!.id;
	const askedId = Number(url.searchParams.get('list')) || null;
	const list = askedId
		? await getList(locals.db, askedId, userId)
		: await defaultListFor(locals.db, userId, 'tv');
	if (!list || list.kind !== 'tv') error(404, 'Not found');

	const { tmdb } = await apis();
	const [show, episodes, watched] = await Promise.all([
		tmdb.title('tv', params.id),
		tmdb.season(params.id, params.season),
		watchedEpisodes(locals.db, list.id, params.id)
	]);
	const season = show?.seasons.find((s) => s.number === params.season);
	if (!show || !season || !episodes) error(404, 'Not found');
	const seen = new Set(watched.filter((w) => w.season === season.number).map((w) => w.episode));
	return {
		listId: list.id,
		show: { id: show.id, name: show.name },
		season,
		today: today(),
		episodes: episodes.map((e) => ({ ...e, watched: seen.has(e.number) }))
	};
};

export const actions: Actions = episodeActions;
