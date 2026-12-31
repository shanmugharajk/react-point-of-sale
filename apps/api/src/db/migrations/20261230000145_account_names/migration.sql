ALTER TABLE `audit_log` ADD `user_name` text;--> statement-breakpoint
-- Nobody could be renamed before this, so today's name is the name at the time.
DROP TRIGGER `audit_log_no_update`;--> statement-breakpoint
UPDATE `audit_log` SET `user_name` = (SELECT `name` FROM `user` WHERE `user`.`id` = `audit_log`.`user_id`);--> statement-breakpoint
CREATE TRIGGER `audit_log_no_update` BEFORE UPDATE ON `audit_log`
BEGIN
	SELECT RAISE(ABORT, 'Audit log entries cannot be changed');
END;
--> statement-breakpoint
ALTER TABLE `session` DROP COLUMN `impersonated_by`;--> statement-breakpoint
ALTER TABLE `user` DROP COLUMN `banned`;--> statement-breakpoint
ALTER TABLE `user` DROP COLUMN `ban_reason`;--> statement-breakpoint
ALTER TABLE `user` DROP COLUMN `ban_expires`;
