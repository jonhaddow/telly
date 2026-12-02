import type { SubmitFunction } from '$app/forms';

/**
 * For `use:enhance`: stay on this page (with its search words) after a form
 * posts to one of its actions, reloading its data. SvelteKit 3 otherwise
 * navigates to the action's address, which drops the query.
 */
export const stay: SubmitFunction =
	() =>
	({ update }) =>
		update({ navigate: false });

/**
 * `stay`, showing the change on the tap: `set` gets the new state straight away,
 * and undefined once the reload has it (or the server said no, which puts it back).
 * A second tap while one is on its way (`get` isn't undefined) does nothing.
 */
export function stayShowing<T>(
	get: () => T | undefined,
	set: (state: T | undefined) => void,
	next: () => T
): SubmitFunction {
	return ({ cancel }) => {
		if (get() !== undefined) return cancel();
		set(next());
		return async ({ update }) => {
			try {
				await update({ navigate: false });
			} finally {
				set(undefined);
			}
		};
	};
}
