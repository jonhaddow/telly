import type { Provider } from '../titles.ts';
import type { DB } from './db/index.ts';
import { service } from './db/schema.ts';

/** The household's services, most popular first (as TMDB had them when chosen). */
export function services(db: DB): Promise<Provider[]> {
	return db
		.select({ id: service.providerId, name: service.name, logo: service.logo })
		.from(service)
		.orderBy(service.sortOrder);
}

/** Replaces the household's services; give them most popular first. */
export async function setServices(db: DB, chosen: Provider[]) {
	const rows = chosen.map((p, i) => ({
		providerId: p.id,
		name: p.name,
		logo: p.logo,
		sortOrder: i
	}));
	await db.batch([db.delete(service), ...(rows.length ? [db.insert(service).values(rows)] : [])]);
}
