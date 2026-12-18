CREATE TABLE `visits` (
	`id` text PRIMARY KEY NOT NULL,
	`visitor` text NOT NULL,
	`started` integer NOT NULL,
	`seen` integer NOT NULL,
	`source` text NOT NULL,
	`device` text NOT NULL,
	`seconds` integer DEFAULT 0 NOT NULL,
	`load_ms` integer DEFAULT 0 NOT NULL,
	`fcp` integer DEFAULT 0 NOT NULL,
	`lcp` integer DEFAULT 0 NOT NULL,
	`build_ms` integer DEFAULT 0 NOT NULL,
	`files` integer DEFAULT 0 NOT NULL,
	`paste` integer DEFAULT 0 NOT NULL,
	`made` integer DEFAULT 0 NOT NULL,
	`failed` integer DEFAULT 0 NOT NULL,
	`play` integer DEFAULT 0 NOT NULL,
	`end_play` integer DEFAULT 0 NOT NULL,
	`card` integer DEFAULT 0 NOT NULL,
	`png` integer DEFAULT 0 NOT NULL,
	`mp4` integer DEFAULT 0 NOT NULL,
	`zip` integer DEFAULT 0 NOT NULL,
	`export_error` integer DEFAULT 0 NOT NULL,
	`account` integer DEFAULT 0 NOT NULL,
	`copied` integer DEFAULT 0 NOT NULL,
	`theme` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `visit_date` ON `visits` (`started`);--> statement-breakpoint
CREATE INDEX `visit_recent` ON `visits` (`seen`);