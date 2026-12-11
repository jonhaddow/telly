import { describe, expect, it } from 'vitest';
import { parseGoodreadsCsv } from './goodreads.ts';

describe('parseGoodreadsCsv', () => {
	it('parses Goodreads export columns, strips Excel ISBN wrappers and maps shelves', () => {
		const csv = [
			'Book Id,Title,Author,ISBN,ISBN13,Exclusive Shelf,Date Read',
			'1,"Piranesi, A Novel",Susanna Clarke,="163557563X",="9781635575637",to-read,',
			'2,Project Hail Mary,Andy Weir,="",="9780593135204",currently-reading,',
			'3,"Tomorrow, and ""Tomorrow""",Gabrielle Zevin,="",="9780593321201",read,2026/11/04'
		].join('\n');

		expect(parseGoodreadsCsv(csv)).toEqual([
			{
				title: 'Piranesi, A Novel',
				author: 'Susanna Clarke',
				isbn: '163557563X',
				isbn13: '9781635575637',
				shelf: 'want',
				dateRead: null
			},
			{
				title: 'Project Hail Mary',
				author: 'Andy Weir',
				isbn: null,
				isbn13: '9780593135204',
				shelf: 'reading',
				dateRead: null
			},
			{
				title: 'Tomorrow, and "Tomorrow"',
				author: 'Gabrielle Zevin',
				isbn: null,
				isbn13: '9780593321201',
				shelf: 'read',
				dateRead: '2026-11-04'
			}
		]);
	});
});
