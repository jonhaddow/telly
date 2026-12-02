<!-- A page still loading, after a tap: grey shapes where its heading and posters will be. -->
<main class="page" aria-busy="true" aria-label="Loading">
	<span class="bone heading"></span>
	<div class="grid">
		{#each { length: 9 }, i (i)}<span class="bone poster"></span>{/each}
	</div>
</main>

<style>
	.heading {
		width: 45%;
		height: 34px;
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12px;
	}
	.poster {
		aspect-ratio: 2 / 3;
		border-radius: var(--radius);
	}
	@media (min-width: 960px) {
		.grid {
			grid-template-columns: repeat(5, minmax(0, 1fr));
		}
	}
</style>
