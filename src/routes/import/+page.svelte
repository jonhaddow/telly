<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let targetListId = $state<number | null>(null);
	$effect(() => {
		if (targetListId === null) targetListId = data.selectedListId;
	});
	let status = $state<'idle' | 'running' | 'done' | 'error'>('idle');
	let progress = $state({ done: 0, total: 0, imported: 0, unmatched: [] as string[] });
	let errorMsg = $state<string | null>(null);
	let resultListId = $state<number | null>(null);

	// Lightweight client CSV parser matching server's Goodreads export format so we
	// can stream 15 books per request and stay inside Cloudflare Workers' limits.
	function parseCsv(input: string): string[][] {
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
					} else inQuotes = false;
				} else field += c;
			} else if (c === '"') inQuotes = true;
			else if (c === ',') {
				row.push(field);
				field = '';
			} else if (c === '\r' || c === '\n') {
				if (c === '\r' && text[i + 1] === '\n') i++;
				row.push(field);
				field = '';
				if (row.some((cell) => cell.length > 0)) rows.push(row);
				row = [];
			} else field += c;
		}
		if (field.length > 0 || row.length > 0) {
			row.push(field);
			if (row.some((cell) => cell.length > 0)) rows.push(row);
		}
		return rows;
	}

	const cleanIsbn = (raw?: string) => {
		const s = (raw ?? '').replace(/^="?|"?$/g, '').replace(/[^0-9Xx]/g, '');
		return s.length === 10 || s.length === 13 ? s : null;
	};
	const cleanDate = (raw?: string) => {
		const m = (raw ?? '').trim().match(/^(\d{4})[/-](\d{2})[/-](\d{2})$/);
		return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
	};
	const mapShelf = (raw?: string) => {
		const s = (raw ?? '').trim().toLowerCase();
		return s === 'currently-reading' ? 'reading' : s === 'read' ? 'read' : 'want';
	};

	async function onFile(e: Event) {
		const file = (e.currentTarget as HTMLInputElement).files?.[0];
		if (!file) return;
		errorMsg = null;
		const rows = parseCsv(await file.text());
		if (rows.length < 2) {
			status = 'error';
			errorMsg = 'That file does not look like a Goodreads export CSV.';
			return;
		}
		const header = rows[0].map((h) => h.trim().toLowerCase());
		const col = (name: string) => header.indexOf(name);
		const titleIdx = col('title');
		if (titleIdx === -1) {
			status = 'error';
			errorMsg = 'Missing “Title” column in CSV.';
			return;
		}
		const authorIdx = col('author');
		const isbnIdx = col('isbn');
		const isbn13Idx = col('isbn13');
		const shelfIdx = col('exclusive shelf');
		const dateReadIdx = col('date read');

		const parsed = rows
			.slice(1)
			.map((r) => ({
				title: r[titleIdx]?.trim() ?? '',
				author: authorIdx >= 0 ? r[authorIdx]?.trim() || null : null,
				isbn13: isbn13Idx >= 0 ? cleanIsbn(r[isbn13Idx]) : null,
				isbn: isbnIdx >= 0 ? cleanIsbn(r[isbnIdx]) : null,
				shelf: shelfIdx >= 0 ? mapShelf(r[shelfIdx]) : 'want',
				dateRead: dateReadIdx >= 0 ? cleanDate(r[dateReadIdx]) : null
			}))
			.filter((r) => r.title.length > 0);

		status = 'running';
		progress = { done: 0, total: parsed.length, imported: 0, unmatched: [] };
		let listId = targetListId;

		for (let i = 0; i < parsed.length; i += 15) {
			const chunk = parsed.slice(i, i + 15);
			const res = await fetch('/import/batch', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ listId, rows: chunk })
			});
			if (!res.ok) {
				status = 'error';
				errorMsg = `Import failed (${res.status}).`;
				return;
			}
			const out = (await res.json()) as {
				listId: number;
				imported: number;
				unmatched: string[];
			};
			listId = out.listId;
			resultListId = out.listId;
			progress = {
				done: Math.min(i + chunk.length, parsed.length),
				total: parsed.length,
				imported: progress.imported + out.imported,
				unmatched: [...progress.unmatched, ...out.unmatched]
			};
		}
		status = 'done';
	}
</script>

<svelte:head>
	<title>Import Goodreads · Sofa</title>
</svelte:head>

<main class="page">
	<a class="back" href={targetListId ? `/?listId=${targetListId}` : '/settings'}>Back</a>
	<h1>Import Goodreads</h1>
	<p class="muted">
		Export your library from Goodreads (My Books → Import and export → Export Library) and choose
		the CSV file here. Books are matched via Hardcover into Want to read, Reading and Read.
	</p>

	<section class="card box">
		{#if data.lists.length}
			<label class="field">
				<span class="muted">Target list</span>
				<select bind:value={targetListId}>
					{#each data.lists as l (l.id)}
						<option value={l.id}>{l.name} ({l.shared ? 'Shared' : 'Private'})</option>
					{/each}
				</select>
			</label>
		{:else}
			<p class="muted">A new private <strong>My Books</strong> list will be created for you.</p>
		{/if}

		<label class="upload">
			<span>Choose goodreads_library_export.csv</span>
			<input type="file" accept=".csv,text/csv" onchange={onFile} disabled={status === 'running'} />
		</label>
	</section>

	{#if status === 'running'}
		<p class="note">Importing {progress.done} of {progress.total} books…</p>
	{:else if status === 'error' && errorMsg}
		<p class="error">{errorMsg}</p>
	{:else if status === 'done'}
		<section class="card box">
			<p>
				Imported <strong>{progress.imported}</strong> of {progress.total} books.
			</p>
			{#if progress.unmatched.length}
				<p class="muted">
					Could not match ({progress.unmatched.length}): {progress.unmatched
						.slice(0, 10)
						.join(', ')}
					{progress.unmatched.length > 10 ? '…' : ''}
				</p>
			{/if}
			{#if resultListId}
				<a class="chip on" href="/?listId={resultListId}">Open list</a>
			{/if}
		</section>
	{/if}
</main>

<style>
	.box {
		padding: 18px 16px;
		display: flex;
		flex-direction: column;
		gap: 14px;
		align-items: flex-start;
	}
	.field {
		width: 100%;
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 13px;
		font-weight: 700;
	}
	select {
		width: 100%;
		min-height: 44px;
		padding: 8px 12px;
		border-radius: var(--radius);
		border: 1.5px solid var(--field);
		background: var(--bg);
		color: var(--ink);
		font-size: 15px;
	}
	.upload {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		min-height: 48px;
		border-radius: var(--radius);
		background: var(--accent);
		color: var(--on-accent);
		font-weight: 700;
		cursor: pointer;
	}
	.upload input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}
</style>
