package models

import "time"

const (
	SoalPilihanGanda = "pilihan_ganda"
	SoalFlowchart    = "flowchart"
)

// Soal = tabel "soal" pada ERD proposal. Satu tabel menampung tiga kelompok soal:
//  1. kuis pemahaman subbab  -> jenis_soal = pilihan_ganda, id_materi terisi
//  2. evaluasi akhir         -> jenis_soal = pilihan_ganda, id_materi NULL
//  3. latihan susun flowchart -> jenis_soal = flowchart
//
// JawabanBenar:
//   - pilihan_ganda : indeks opsi yang benar ("0".."3")
//   - flowchart     : JSON [{"id","text","shape"}] dalam URUTAN YANG BENAR
//
// Kunci jawaban tidak pernah dikirim ke siswa; seluruh pemeriksaan dilakukan di backend.
type Soal struct {
	IDSoal       uint      `json:"id" gorm:"column:id_soal;primaryKey"`
	IDMateri     *uint     `json:"-" gorm:"column:id_materi;index"`
	IDUser       *uint     `json:"-" gorm:"column:id_user;index"` // guru/admin pembuat
	JenisSoal    string    `json:"jenisSoal" gorm:"column:jenis_soal;size:20;not null;index"`
	Pertanyaan   string    `json:"pertanyaan" gorm:"type:text;not null"`
	Opsi         string    `json:"-" gorm:"type:text"` // JSON []string (pilihan ganda)
	JawabanBenar string    `json:"-" gorm:"column:jawaban_benar;type:longtext;not null"`
	Penjelasan   string    `json:"penjelasan" gorm:"type:text"`
	Kategori     string    `json:"kategori" gorm:"size:60;index"` // khusus flowchart
	KategoriJudul    string `json:"kategoriJudul" gorm:"column:kategori_judul;size:120"`
	KategoriSubjudul string `json:"kategoriSubjudul" gorm:"column:kategori_subjudul;size:255"`
	Tingkat      string    `json:"tingkat" gorm:"size:10"` // Easy | Medium | Hard (flowchart)
	Urutan       int       `json:"urutan" gorm:"not null;default:0"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`

	// FK soal.id_materi -> materi.id_materi dibuat eksplisit di database.addForeignKeys
	// (relasi GORM ambigu karena nama kolom FK sama dengan PK yang dirujuk).
	Pembuat *User `json:"-" gorm:"foreignKey:IDUser;references:ID;constraint:OnDelete:SET NULL"`
}

func (Soal) TableName() string { return "soal" }
