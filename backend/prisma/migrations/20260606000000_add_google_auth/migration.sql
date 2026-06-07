ALTER TABLE `users`
    MODIFY `password_hash` VARCHAR(255) NULL,
    ADD COLUMN `google_id` VARCHAR(255) NULL;

CREATE UNIQUE INDEX `users_google_id_key` ON `users`(`google_id`);
