CREATE TABLE `__new_audit_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`user_id` text,
	`module` text NOT NULL,
	`action` text NOT NULL,
	`details` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT `fk_audit_log_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`)
);
--> statement-breakpoint
INSERT INTO `__new_audit_log`(`id`, `user_id`, `module`, `action`, `details`, `created_at`)
SELECT
	`audit_log`.`id`,
	`actor_id`,
	`record_type`,
	`action`,
	CASE
		WHEN `new_values` IS NULL THEN json_object('id', `record_id`, 'name', `user`.`name`)
		ELSE json_object('id', `record_id`, 'name', `user`.`name`, 'new', json(`new_values`))
	END,
	`audit_log`.`created_at`
FROM `audit_log` LEFT JOIN `user` ON `user`.`id` = `record_id`
ORDER BY `audit_log`.`id`;
--> statement-breakpoint
DROP TABLE `audit_log`;
--> statement-breakpoint
ALTER TABLE `__new_audit_log` RENAME TO `audit_log`;
--> statement-breakpoint
CREATE TRIGGER `audit_log_no_update` BEFORE UPDATE ON `audit_log`
BEGIN
	SELECT RAISE(ABORT, 'Audit log entries cannot be changed');
END;
--> statement-breakpoint
CREATE TRIGGER `audit_log_no_delete` BEFORE DELETE ON `audit_log`
BEGIN
	SELECT RAISE(ABORT, 'Audit log entries cannot be deleted');
END;
