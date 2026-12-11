import { describe, expect, it } from 'vitest';
import { user } from './db/schema.ts';
import { fakeFetch } from './fake-apis.ts';
import { testDb } from './test-db.ts';
import { tmdb } from './tmdb.ts';
import { services, setServices } from './watchlist.ts';

const api = tmdb('token', fakeFetch);

describe('services', () => {
	it('replaces the chosen services, keeping their order', async () => {
		const db = await testDb();
		await db.insert(user).values({ email: 'a@example.com', name: 'A' });
		const all = await api.services();
		await setServices(db, [all[2], all[0]]);
		expect((await services(db)).map((s) => s.name)).toEqual(['BBC iPlayer', 'Netflix']);
		await setServices(db, []);
		expect(await services(db)).toEqual([]);
	});
});
