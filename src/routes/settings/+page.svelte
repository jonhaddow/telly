<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { MEDIA_LABELS } from '#lib/titles.ts';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();

	let editingId = $state<number | null>(null);
	let editingName = $state('');
	let renameInput = $state<HTMLInputElement>();

	$effect(() => {
		if (editingId !== null && renameInput) {
			renameInput.focus();
			renameInput.select();
		}
	});

	function startRename(id: number, name: string) {
		editingId = id;
		editingName = name;
	}
</script>

<svelte:head>
	<title>Settings · Sofa</title>
</svelte:head>

<main class="page">
	<h1>Settings</h1>

	<ul class="list">
		<li>
			<a href="/import">Import Goodreads CSV <span class="go" aria-hidden="true">→</span></a>
		</li>
		<li><a href="/services">Your services <span class="go" aria-hidden="true">→</span></a></li>
		<li><a href="/notifications">Notifications <span class="go" aria-hidden="true">→</span></a></li>
	</ul>

	<section class="group">
		<h2>Your lists</h2>
		<ul class="list lists">
			{#each data.lists as l (l.id)}
				<li>
					{#if editingId === l.id}
						<form
							method="POST"
							action="?/renameList"
							class="rename-form"
							use:enhance={({ cancel }) => {
								if (!editingName.trim()) {
									cancel();
									return;
								}
								return async ({ result, update }) => {
									await update({ reset: false });
									if (result.type === 'success') editingId = null;
								};
							}}
						>
							<input type="hidden" name="listId" value={l.id} />
							<input
								type="text"
								name="name"
								bind:this={renameInput}
								bind:value={editingName}
								onkeydown={(e) => {
									if (e.key === 'Escape') editingId = null;
								}}
								required
								maxlength="60"
								aria-label="List name"
							/>
							<button class="act save" disabled={!editingName.trim()}>Save</button>
							<button type="button" class="act" onclick={() => (editingId = null)}>Cancel</button>
						</form>
					{:else}
						<a class="list-link" href="/?listId={l.id}">
							<span>{l.name}</span>
							<span class="muted">{MEDIA_LABELS[l.kind]} · {l.shared ? 'Shared' : 'Private'}</span>
						</a>
						<div class="row-actions">
							<button
								type="button"
								class="act"
								aria-label="Rename {l.name}"
								onclick={() => startRename(l.id, l.name)}
							>
								Rename
							</button>
							{#if data.lists.length > 1}
								<form
									method="POST"
									action="?/deleteList"
									use:enhance={({ cancel }) => {
										if (!confirm(`Delete “${l.name}” and all its items?`)) cancel();
									}}
								>
									<input type="hidden" name="listId" value={l.id} />
									<button class="act del" aria-label="Delete {l.name}">Delete</button>
								</form>
							{/if}
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	</section>

	<section class="group people">
		<h2>Who can sign in</h2>
		<ul class="list">
			{#each data.people as u (u.email)}
				<li>
					<span>{u.name}</span>
					<span class="muted">{u.email}</span>
				</li>
			{/each}
		</ul>
	</section>

	<p class="muted credit">
		Film and TV information from <a href="https://www.themoviedb.org">TMDB</a>. This app uses the
		TMDB API but is not endorsed or certified by TMDB. Where to watch from
		<a href="https://www.justwatch.com">JustWatch</a>. Ratings from
		<a href="https://www.omdbapi.com">OMDb</a>. Book information and reader reviews from
		<a href="https://hardcover.app">Hardcover</a>.
	</p>

	<form method="POST" action="/logout">
		<Button variant="destructive" class="w-full">Sign out ({data.user?.name})</Button>
	</form>
</main>

<style>
	.list li {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
		padding: 14px 16px;
	}
	.list a {
		display: flex;
		justify-content: space-between;
		flex: 1;
		min-width: 0;
		text-decoration: none;
		font-weight: 700;
	}
	.list li:has(> a) {
		padding: 0;
	}
	.list li > a {
		padding: 14px 16px;
	}
	.lists .list-link {
		flex-direction: column;
		gap: 2px;
	}
	.lists .muted {
		font-size: 13px;
		font-weight: 400;
	}
	.row-actions {
		display: flex;
		align-items: center;
		padding-right: 6px;
		flex: none;
	}
	.rename-form {
		display: flex;
		align-items: center;
		gap: 6px;
		flex: 1;
	}
	.rename-form input[type='text'] {
		flex: 1;
		min-width: 0;
		min-height: 38px;
		padding: 6px 10px;
		border-radius: var(--radius);
		border: 1.5px solid var(--field);
		background: var(--bg);
		color: var(--ink);
		font-size: 16px;
	}
	.act:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.act {
		border: 0;
		background: transparent;
		color: var(--muted);
		font-size: 13px;
		font-weight: 700;
		padding: 8px 10px;
		cursor: pointer;
	}
	.act.save {
		color: var(--accent);
	}
	.act.del {
		color: var(--over);
	}
	.group {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.credit {
		font-size: 13px;
		line-height: 1.5;
	}
	.people .muted {
		overflow: hidden;
		text-overflow: ellipsis;
	}
</style>
