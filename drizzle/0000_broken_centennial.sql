CREATE TABLE `project_inquiries` (
	`id` text PRIMARY KEY NOT NULL,
	`received_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`organization` text NOT NULL,
	`interests` text NOT NULL,
	`notes` text NOT NULL
);
