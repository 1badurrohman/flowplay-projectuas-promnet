package models

import "time"

const (
	ProgressMateri    = "materi"
	ProgressFlowchart = "flowchart"
	ProgressEvaluasi  = "evaluasi"

	StatusBelum   = "belum_dimulai"
	StatusSelesai = "selesai"
)

// Progress = tabel "progress" pada ERD proposal (id_progress, id_user, id_materi, status, score).
// Satu baris mewakili satu aktivitas yang sudah dikerjakan pengguna:
//   - jenis "materi"    : id_materi terisi (subbab selesai)
//   - jenis "flowchart" : id_soal terisi (studi kasus susun flowchart benar)
//   - jenis "evaluasi"  : evaluasi akhir; Jawaban menyimpan JSON {id_soal: indeks_jawaban}
type Progress struct {
	IDProgress uint      `json:"id" gorm:"column:id_progress;primaryKey"`
	IDUser     uint      `json:"-" gorm:"column:id_user;not null;uniqueIndex:ux_progress_aktivitas,priority:1"`
	Jenis      string    `json:"jenis" gorm:"size:15;not null;uniqueIndex:ux_progress_aktivitas,priority:2"`
	IDMateri   *uint     `json:"-" gorm:"column:id_materi;uniqueIndex:ux_progress_aktivitas,priority:3"`
	IDSoal     *uint     `json:"-" gorm:"column:id_soal;uniqueIndex:ux_progress_aktivitas,priority:4"`
	Status     string    `json:"status" gorm:"size:20;not null;default:belum_dimulai"`
	Score      int       `json:"score" gorm:"not null;default:0"`
	Jawaban    string    `json:"-" gorm:"type:longtext"`
	CreatedAt  time.Time `json:"createdAt"`
	UpdatedAt  time.Time `json:"updatedAt"`

	// FK ke materi dan soal dibuat eksplisit di database.addForeignKeys.
	User User `json:"-" gorm:"foreignKey:IDUser;references:ID;constraint:OnDelete:CASCADE"`
}

func (Progress) TableName() string { return "progress" }
