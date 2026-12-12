import { dev } from '$app/env';
import { env } from 'cloudflare:workers';
import { hardcover } from './hardcover.ts';
import { tmdb } from './tmdb.ts';

/**
 * TMDB, OMDb and Hardcover for this request. Local development and the
 * end-to-end tests use made-up stand-ins (fake-apis.ts) when FAKE_APIS is set
 * or the corresponding token isn't in .dev.vars.
 */
export async function apis() {
	const useFakeTmdb = dev && (!!process.env.FAKE_APIS || !env.TMDB_TOKEN);
	const useFakeBooks = dev && (!!process.env.FAKE_APIS || !env.HARDCOVER_TOKEN);
	// Unbound: Workers' fetch throws "Illegal invocation" when called as a method.
	const liveFetch: typeof fetch = (input, init) => fetch(input, init);
	const fake = useFakeTmdb || useFakeBooks ? (await import('./fake-apis.ts')).fakeFetch : null;
	const fetcher = useFakeTmdb && fake ? fake : liveFetch;
	return {
		tmdb: tmdb(useFakeTmdb ? 'fake' : (env.TMDB_TOKEN ?? ''), fetcher),
		omdbKey: useFakeTmdb ? 'fake' : env.OMDB_KEY,
		books: hardcover(
			useFakeBooks ? 'fake' : (env.HARDCOVER_TOKEN ?? ''),
			useFakeBooks && fake ? fake : liveFetch
		),
		fetcher
	};
}
