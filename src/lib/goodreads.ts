// Parser for Goodreads' library export CSV (goodreads_library_export.csv).
// Extracts title, author, ISBNs, shelf (want / reading / read) and date read.

export type GoodreadsShelf = 'want' | 'reading' | 'read';

export type GoodreadsRow = {
	title: string;
	author: string | null;
	isbn13: string | null;
	isbn: string | null;
	shelf: GoodreadsShelf;
	/** ISO date YYYY-MM-DD when finished, if present. */
	dateRead: string | null;
};

/** RFC 4180 CSV parser (handles quoted fields, escaped quotes, and embedded newlines). */
export function parseCsv(input: string): string[][] {
	const text = input.replace(/^\uFEFF/, '');
	const rows: string[][] = [];
	let row: string[] = [];
	let field = '';
	let inQuotes = false;

	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (inQuotes) {
			if (c === '"') {
				if (text[i + 1] === '"') {
					field += '"';
					i++;
				} else {
					inQuotes = false;
				}
			} else {
				field += c;
			}
		} else if (c === '"') {
			inQuotes = true;
		} else if (c === ',') {
			row.push(field);
			field = '';
		} else if (c === '\r' || c === '\n') {
			if (c === '\r' && text[i + 1] === '\n') i++;
			row.push(field);
			field = '';
			if (row.some((cell) => cell.length > 0)) rows.push(row);
			row = [];
		} else {
			field += c;
		}
	}
	if (field.length > 0 || row.length > 0) {
		row.push(field);
		if (row.some((cell) => cell.length > 0)) rows.push(row);
	}
	return rows;
}

/** Strips Goodreads' `="978..."` Excel wrapper and keeps only ISBN digits/X. */
const cleanIsbn = (raw: string | undefined): string | null => {
	if (!raw) return null;
	const cleaned = raw.replace(/^="?|"?$/g, '').replace(/[^0-9Xx]/g, '');
	return cleaned.length === 10 || cleaned.length === 13 ? cleaned : null;
};

/** Parses Goodreads' `YYYY/MM/DD` or `YYYY-MM-DD` date into `YYYY-MM-DD`. */
const cleanDate = (raw: string | undefined): string | null => {
	if (!raw) return null;
	const m = raw.trim().match(/^(\d{4})[/-](\d{2})[/-](\d{2})$/);
	return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
};

const mapShelf = (raw: string | undefined): GoodreadsShelf => {
	const s = (raw ?? '').trim().toLowerCase();
	if (s === 'currently-reading') return 'reading';
	if (s === 'read') return 'read';
	return 'want';
};

export function parseGoodreadsCsv(csv: string): GoodreadsRow[] {
	const rows = parseCsv(csv);
	if (rows.length < 2) return [];
	const header = rows[0].map((h) => h.trim().toLowerCase());
	const col = (name: string) => header.indexOf(name);
	const titleIdx = col('title');
	if (titleIdx === -1) return [];
	const authorIdx = col('author');
	const isbnIdx = col('isbn');
	const isbn13Idx = col('isbn13');
	const shelfIdx = col('exclusive shelf');
	const dateReadIdx = col('date read');

	const out: GoodreadsRow[] = [];
	for (let i = 1; i < rows.length; i++) {
		const r = rows[i];
		const title = r[titleIdx]?.trim();
		if (!title) continue;
		out.push({
			title,
			author: authorIdx >= 0 ? r[authorIdx]?.trim() || null : null,
			isbn13: isbn13Idx >= 0 ? cleanIsbn(r[isbn13Idx]) : null,
			isbn: isbnIdx >= 0 ? cleanIsbn(r[isbnIdx]) : null,
			shelf: shelfIdx >= 0 ? mapShelf(r[shelfIdx]) : 'want',
			dateRead: dateReadIdx >= 0 ? cleanDate(r[dateReadIdx]) : null
		});
	}
	return out;
}
