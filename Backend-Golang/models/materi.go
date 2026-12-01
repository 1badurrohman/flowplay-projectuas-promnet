package models

import "time"

// Materi = satu subbab pembelajaran (mis. 1.1 Pengenalan Algoritma).
// Kolom Poin, KelompokPoin, Langkah, dan Gambar menyimpan JSON dalam bentuk teks.
// Langkah berisi urutan YANG BENAR untuk latihan drag and drop pada subbab tersebut.
type Materi struct {
	IDMateri     uint      `json:"id" gorm:"column:id_materi;primaryKey"`
	IDUser       *uint     `json:"-" gorm:"column:id_user;index"` // guru/admin pembuat
	Kode         string    `json:"kode" gorm:"size:10;uniqueIndex;not null"`
	Bab          string    `json:"bab" gorm:"size:10;not null;index"`
	BabJudul     string    `json:"babJudul" gorm:"size:150"`
	BabDeskripsi string    `json:"babDeskripsi" gorm:"type:text"`
	Urutan       int       `json:"urutan" gorm:"not null;default:0"`
	Judul        string    `json:"judul" gorm:"size:200;not null"`
	Ringkasan    string    `json:"ringkasan" gorm:"type:text"`
	Isi          string    `json:"isi" gorm:"type:text"`
	Poin         string    `json:"-" gorm:"type:longtext"`
	KelompokPoin string    `json:"-" gorm:"type:longtext"`
	Contoh       string    `json:"contoh" gorm:"type:text"`
	Tugas        string    `json:"tugas" gorm:"type:text"`
	Langkah      string    `json:"-" gorm:"type:longtext"`
	Gambar       string    `json:"-" gorm:"type:longtext"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`

	Pembuat *User `json:"-" gorm:"foreignKey:IDUser;references:ID;constraint:OnDelete:SET NULL"`
}

func (Materi) TableName() string { return "materi" }
