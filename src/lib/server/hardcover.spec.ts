import { describe, expect, it } from 'vitest';
import { fakeFetch } from './fake-apis.ts';
import { hardcover } from './hardcover.ts';

describe('hardcover', () => {
	const api = hardcover('fake', fakeFetch);

	it('searches books and loads book details with reviews', async () => {
		const results = await api.search('glass');
		expect(results).toHaveLength(1);
		expect([results[0].id, results[0].name, results[0].author]).toEqual([
			5001,
			'The Glass Library',
			'Clara Finch'
		]);

		const detail = await api.book(5001);
		expect(detail?.pages).toBe(312);
		expect(detail?.rating).toBe(4.4);
		expect(detail?.reviews).toHaveLength(2);
		expect(detail?.reviews[0].username).toBe('maren_reads');
	});

	it('finds a book by ISBN-13', async () => {
		const book = await api.byIsbn('978-0000005002');
		expect(book?.name).toBe('Orbit of Salt');
	});
});
