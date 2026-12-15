CREATE TABLE `studio_pricing` (
	`key` text PRIMARY KEY NOT NULL,
	`revision` text NOT NULL,
	`rates` text NOT NULL,
	`owner_id` text NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
