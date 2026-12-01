package models

import "time"

// User = tabel "user" pada ERD proposal (id_user, nama, username, password, level, xp).
// Kolom email, role, bio, dan avatar adalah tambahan untuk fitur profil dan peran guru.
type User struct {
	ID        uint      `json:"id" gorm:"column:id_user;primaryKey"`
	FullName  string    `json:"fullName" gorm:"column:nama;size:120;not null"`
	Username  string    `json:"username" gorm:"size:40;uniqueIndex;not null"`
	Email     string    `json:"email" gorm:"size:100;uniqueIndex;not null"`
	Role      string    `json:"role" gorm:"size:20;not null;default:siswa"`
	Bio       string    `json:"bio" gorm:"size:500"`
	Avatar    string    `json:"avatar" gorm:"type:longtext"`
	Password  string    `json:"-" gorm:"not null"` // disimpan dalam bentuk hash bcrypt
	Level     int       `json:"level" gorm:"not null;default:1"`
	XP        int       `json:"xp" gorm:"column:xp;not null;default:0"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

func (User) TableName() string { return "user" }
