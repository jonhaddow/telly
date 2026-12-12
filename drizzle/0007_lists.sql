CREATE TABLE `list_episode_watch` (
	`list_id` integer NOT NULL,
	`show_id` integer NOT NULL,
	`season` integer NOT NULL,
	`episode` integer NOT NULL,
	`watched_by` integer,
	`watched_at` text NOT NULL,
	PRIMARY KEY(`list_id`, `show_id`, `season`, `episode`),
	FOREIGN KEY (`list_id`) REFERENCES `media_list`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`watched_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `list_item` (
	`list_id` integer NOT NULL,
	`item_id` integer NOT NULL,
	`name` text NOT NULL,
	`subtitle` text,
	`poster` text,
	`watchable_on` text DEFAULT '[]' NOT NULL,
	`to_rent` integer DEFAULT false NOT NULL,
	`genres` text DEFAULT '[]' NOT NULL,
	`added_by` integer,
	`added_at` text NOT NULL,
	`started_at` text,
	`next_season` integer,
	`next_episode` integer,
	`next_name` text,
	`next_air_date` text,
	`next_still` text,
	`watched_at` text,
	`seen_at` text,
	`checked_at` text,
	`latest_aired` text,
	PRIMARY KEY(`list_id`, `item_id`),
	FOREIGN KEY (`list_id`) REFERENCES `media_list`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`added_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `list_item_added_idx` ON `list_item` (`list_id`,`added_at`);--> statement-breakpoint
CREATE TABLE `media_list` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`owner_id` integer,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `media_list_owner_idx` ON `media_list` (`owner_id`,`sort_order`);--> statement-breakpoint
INSERT INTO `media_list` (`id`, `name`, `kind`, `owner_id`, `sort_order`, `created_at`) VALUES
	(1, 'Together · TV', 'tv', NULL, 0, '2026-01-01T00:00:00.000Z'),
	(2, 'Together · Films', 'movie', NULL, 1, '2026-01-01T00:00:00.000Z');--> statement-breakpoint
INSERT INTO `list_item` (
	`list_id`, `item_id`, `name`, `subtitle`, `poster`, `watchable_on`, `to_rent`, `genres`,
	`added_by`, `added_at`, `next_season`, `next_episode`, `next_name`, `next_air_date`,
	`next_still`, `watched_at`, `seen_at`, `checked_at`, `latest_aired`
)
SELECT
	CASE WHEN `kind` = 'tv' THEN 1 ELSE 2 END,
	`tmdb_id`, `name`, `years`, `poster`, `watchable_on`, `to_rent`, `genres`,
	`added_by`, `added_at`, `next_season`, `next_episode`, `next_name`, `next_air_date`,
	`next_still`, `watched_at`, `seen_at`, `checked_at`, `latest_aired`
FROM `watchlist`;--> statement-breakpoint
INSERT INTO `list_episode_watch` (`list_id`, `show_id`, `season`, `episode`, `watched_by`, `watched_at`)
SELECT 1, `show_id`, `season`, `episode`, `watched_by`, `watched_at`
FROM `episode_watch`;
