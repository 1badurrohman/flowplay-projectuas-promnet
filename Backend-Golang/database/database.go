package database

import (
	"fmt"
	"log"

	"flowplay/backend/config"
	"flowplay/backend/models"

	"gorm.io/driver/mysql"
	"gorm.io/gorm"
)

var DB *gorm.DB

func InitDB() {
	dsn := fmt.Sprintf(
		"%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local",
		config.GetEnv("DB_USER", "root"),
		config.GetEnv("DB_PASSWORD", ""),
		config.GetEnv("DB_HOST", "localhost"),
		config.GetEnv("DB_PORT", "3306"),
		config.GetEnv("DB_NAME", "flowplay_db"),
	)
	var err error
	DB, err = gorm.Open(mysql.Open(dsn), &gorm.Config{})
	if err != nil {
		log.Fatal("Failed to connect to MySQL:", err)
	}

	// Enam tabel sesuai ERD proposal: user, materi, soal, progress, achievement, user_achievement.
	if err = DB.AutoMigrate(
		&models.User{},
		&models.Materi{},
		&models.Soal{},
		&models.Progress{},
		&models.Achievement{},
		&models.UserAchievement{},
	); err != nil {
		log.Fatal("Failed to migrate database:", err)
	}
	if err = addForeignKeys(); err != nil {
		log.Fatal("Failed to create foreign keys:", err)
	}
	if err = dropLegacyTables(); err != nil {
		log.Println("Peringatan: tabel lama belum bisa dihapus:", err)
	}
	log.Println("MySQL connected and migrated")

	if err = SeedAll(); err != nil {
		log.Fatal("Failed to seed database:", err)
	}
}

// Tabel dari versi lama aplikasi. Semuanya sudah digantikan oleh 6 tabel pada ERD proposal
// (user, materi, soal, progress, achievement, user_achievement), jadi aman dihapus.
// Urutan: tabel anak dulu, tabel induk (users) terakhir.
var legacyTables = []string{"user_progresses", "quiz_attempts", "topic_contents", "quiz_questions", "materis", "users"}

// dropLegacyTables menghapus tabel lama yang masih tersisa di database. Hanya tabel pada
// daftar legacyTables yang disentuh; ke-6 tabel aktif tidak pernah dihapus. Jika tidak ada
// tabel lama, fungsi ini tidak melakukan apa-apa.
func dropLegacyTables() error {
	found := []string{}
	for _, t := range legacyTables {
		if DB.Migrator().HasTable(t) {
			found = append(found, t)
		}
	}
	if len(found) == 0 {
		return nil
	}
	err := DB.Connection(func(tx *gorm.DB) error {
		if err := tx.Exec("SET FOREIGN_KEY_CHECKS = 0").Error; err != nil {
			return err
		}
		for _, t := range found {
			if err := tx.Exec("DROP TABLE IF EXISTS `" + t + "`").Error; err != nil {
				return err
			}
		}
		return tx.Exec("SET FOREIGN_KEY_CHECKS = 1").Error
	})
	if err == nil {
		log.Printf("Tabel lama dihapus: %v", found)
	}
	return err
}

// addForeignKeys membuat foreign key yang tidak bisa disimpulkan GORM secara andal
// (nama kolom FK sama dengan nama PK yang dirujuk). Aman dijalankan berulang kali.
func addForeignKeys() error {
	fks := []struct{ table, name, ddl string }{
		{"soal", "fk_soal_materi", "ALTER TABLE `soal` ADD CONSTRAINT `fk_soal_materi` FOREIGN KEY (`id_materi`) REFERENCES `materi`(`id_materi`) ON DELETE CASCADE"},
		{"progress", "fk_progress_materi", "ALTER TABLE `progress` ADD CONSTRAINT `fk_progress_materi` FOREIGN KEY (`id_materi`) REFERENCES `materi`(`id_materi`) ON DELETE CASCADE"},
		{"progress", "fk_progress_soal", "ALTER TABLE `progress` ADD CONSTRAINT `fk_progress_soal` FOREIGN KEY (`id_soal`) REFERENCES `soal`(`id_soal`) ON DELETE CASCADE"},
		{"user_achievement", "fk_user_achievement_achievement", "ALTER TABLE `user_achievement` ADD CONSTRAINT `fk_user_achievement_achievement` FOREIGN KEY (`id_achievement`) REFERENCES `achievement`(`id_achievement`) ON DELETE CASCADE"},
	}
	for _, fk := range fks {
		var count int64
		err := DB.Raw(
			"SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = ? AND CONSTRAINT_NAME = ? AND CONSTRAINT_TYPE = 'FOREIGN KEY'",
			fk.table, fk.name,
		).Scan(&count).Error
		if err != nil {
			return err
		}
		if count == 0 {
			if err := DB.Exec(fk.ddl).Error; err != nil {
				return err
			}
		}
	}
	return nil
}
