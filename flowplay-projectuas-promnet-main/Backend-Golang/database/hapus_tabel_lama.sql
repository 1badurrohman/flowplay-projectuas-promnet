-- Menghapus tabel lama FlowPlay secara manual (opsional).
-- Backend sudah melakukan ini otomatis saat dijalankan; file ini hanya untuk phpMyAdmin.
-- Tabel aktif (user, materi, soal, progress, achievement, user_achievement) TIDAK disentuh.
USE flowplay_db;
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `user_progresses`;
DROP TABLE IF EXISTS `quiz_attempts`;
DROP TABLE IF EXISTS `topic_contents`;
DROP TABLE IF EXISTS `quiz_questions`;
DROP TABLE IF EXISTS `materis`;
DROP TABLE IF EXISTS `users`;
SET FOREIGN_KEY_CHECKS = 1;
