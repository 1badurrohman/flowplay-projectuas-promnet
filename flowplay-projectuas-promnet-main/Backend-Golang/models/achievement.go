package models

import "time"

// Achievement = tabel "achievement" pada ERD proposal. Setiap badge memiliki nama,
// deskripsi, dan kriteria perolehan (Kriteria + Parameter + Jumlah) yang dievaluasi di backend.
//
// Kriteria yang didukung:
//
//	evaluasi_selesai   evaluasi akhir sudah dikerjakan
//	evaluasi_sempurna  nilai evaluasi akhir = 100
//	bab_selesai        semua subbab pada bab (Parameter) selesai
//	semua_materi       semua subbab selesai
//	kasus_min          minimal Jumlah studi kasus kategori (Parameter) selesai
//	kasus_semua        semua studi kasus kategori (Parameter) selesai
//	peringkat          berada di peringkat Jumlah teratas (XP > 0)
type Achievement struct {
	IDAchievement uint   `json:"id" gorm:"column:id_achievement;primaryKey"`
	Kode          string `json:"kode" gorm:"size:60;uniqueIndex;not null"`
	Nama          string `json:"nama" gorm:"size:100;not null"`
	Deskripsi     string `json:"deskripsi" gorm:"type:text"`
	Kriteria      string `json:"kriteria" gorm:"size:30;not null"`
	Parameter     string `json:"parameter" gorm:"size:60"`
	Jumlah        int    `json:"jumlah" gorm:"not null;default:0"`
	Ikon          string `json:"ikon" gorm:"size:20"`
	Warna         string `json:"warna" gorm:"size:80"`
	Urutan        int    `json:"urutan" gorm:"not null;default:0"`
}

func (Achievement) TableName() string { return "achievement" }

// UserAchievement = tabel penghubung many-to-many User dan Achievement.
// Primary key gabungan (id_user, id_achievement) mencegah badge yang sama tercatat dua kali.
type UserAchievement struct {
	IDUser           uint      `gorm:"column:id_user;primaryKey;autoIncrement:false"`
	IDAchievement    uint      `gorm:"column:id_achievement;primaryKey;autoIncrement:false"`
	TanggalDiperoleh time.Time `gorm:"column:tanggal_diperoleh;not null"`

	// FK ke achievement dibuat eksplisit di database.addForeignKeys.
	User User `gorm:"foreignKey:IDUser;references:ID;constraint:OnDelete:CASCADE"`
}

func (UserAchievement) TableName() string { return "user_achievement" }
