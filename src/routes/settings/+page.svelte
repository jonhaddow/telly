<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { MEDIA_LABELS } from '#lib/titles.ts';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Settings · Sofa</title>
</svelte:head>

<main class="page">
	<h1>Settings</h1>

	<ul class="list">
		<li><a href="/import">Import Goodreads CSV <span class="go" aria-hidden="true">→</span></a></li>
		<li><a href="/services">Your services <span class="go" aria-hidden="true">→</span></a></li>
		<li><a href="/notifications">Notifications <span class="go" aria-hidden="true">→</span></a></li>
	</ul>

	<section class="group">
		<h2>Your lists</h2>
		<ul class="list lists">
			{#each data.lists as l (l.id)}
				<li>
					<a class="list-link" href="/?listId={l.id}">
						<span>{l.name}</span>
						<span class="muted">{MEDIA_LABELS[l.kind]} · {l.shared ? 'Shared' : 'Private'}</span>
					</a>
					{#if data.lists.length > 1}
						<form
							method="POST"
							action="?/deleteList"
							use:enhance={({ cancel }) => {
								if (!confirm(`Delete “${l.name}” and all its items?`)) cancel();
							}}
						>
							<input type="hidden" name="listId" value={l.id} />
							<button class="del" aria-label="Delete {l.name}">Delete</button>
						</form>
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
		gap: 12px;
		padding: 14px 16px;
	}
	.list a {
		display: flex;
		justify-content: space-between;
		flex: 1;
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
	.del {
		border: 0;
		background: transparent;
		color: var(--over);
		font-size: 13px;
		font-weight: 700;
		padding: 8px 12px;
		cursor: pointer;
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
