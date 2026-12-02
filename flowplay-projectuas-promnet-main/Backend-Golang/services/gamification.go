package services

import (
	"time"

	"flowplay/backend/models"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// Aturan XP (semua dihitung di backend).
const (
	XPMateri     = 50 // selesai satu subbab (sekali per subbab)
	XPKasusBenar = 20 // susun flowchart benar (sekali per studi kasus)
	XPKasusSalah = 10 // setiap pemeriksaan salah mengurangi XP (tidak di bawah 0)
	XPEvaluasi   = 50 // evaluasi akhir selesai (sekali per akun)
)

type LevelDef struct {
	Level int
	Name  string
	Min   int
	Max   int
}

var Levels = []LevelDef{
	{1, "Beginner", 0, 200},
	{2, "Intermediate", 201, 400},
	{3, "Advanced", 401, 600},
	{4, "Expert", 601, 800},
	{5, "Master", 801, 1000},
}

// LevelForXP menentukan level berdasarkan total XP.
func LevelForXP(xp int) LevelDef {
	if xp < 0 {
		xp = 0
	}
	for _, l := range Levels {
		if xp <= l.Max {
			return l
		}
	}
	return Levels[len(Levels)-1]
}

// LockUser mengunci baris user selama transaksi supaya perubahan XP tidak saling menimpa.
func LockUser(tx *gorm.DB, userID uint) (*models.User, error) {
	var user models.User
	if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&user, userID).Error; err != nil {
		return nil, err
	}
	return &user, nil
}

// ApplyXP menambah/mengurangi XP (tidak turun di bawah 0) dan memperbarui level.
// Nilai yang dikembalikan adalah perubahan XP yang benar-benar terjadi.
func ApplyXP(tx *gorm.DB, user *models.User, delta int) (int, error) {
	before := user.XP
	after := before + delta
	if after < 0 {
		after = 0
	}
	user.XP = after
	user.Level = LevelForXP(after).Level
	err := tx.Model(user).Updates(map[string]interface{}{"xp": user.XP, "level": user.Level}).Error
	if err != nil {
		return 0, err
	}
	return after - before, nil
}

type stats struct {
	xp            int
	rankAbove     int64
	materiTotal   int
	materiDone    int
	babTotal      map[string]int
	babDone       map[string]int
	flowTotal     map[string]int
	flowDone      map[string]int
	evaluasiDone  bool
	evaluasiScore int
}

func loadStats(tx *gorm.DB, user *models.User) (*stats, error) {
	st := &stats{
		xp:       user.XP,
		babTotal: map[string]int{}, babDone: map[string]int{},
		flowTotal: map[string]int{}, flowDone: map[string]int{},
	}

	var progress []models.Progress
	if err := tx.Where("id_user = ? AND status = ?", user.ID, models.StatusSelesai).Find(&progress).Error; err != nil {
		return nil, err
	}
	doneMateri := map[uint]bool{}
	doneSoal := map[uint]bool{}
	for _, p := range progress {
		switch p.Jenis {
		case models.ProgressMateri:
			if p.IDMateri != nil {
				doneMateri[*p.IDMateri] = true
			}
		case models.ProgressFlowchart:
			if p.IDSoal != nil {
				doneSoal[*p.IDSoal] = true
			}
		case models.ProgressEvaluasi:
			st.evaluasiDone = true
			st.evaluasiScore = p.Score
		}
	}

	var materi []models.Materi
	if err := tx.Select("id_materi", "bab").Find(&materi).Error; err != nil {
		return nil, err
	}
	for _, m := range materi {
		st.materiTotal++
		st.babTotal[m.Bab]++
		if doneMateri[m.IDMateri] {
			st.materiDone++
			st.babDone[m.Bab]++
		}
	}

	var flows []models.Soal
	if err := tx.Select("id_soal", "kategori").Where("jenis_soal = ?", models.SoalFlowchart).Find(&flows).Error; err != nil {
		return nil, err
	}
	for _, f := range flows {
		st.flowTotal[f.Kategori]++
		if doneSoal[f.IDSoal] {
			st.flowDone[f.Kategori]++
		}
	}

	if err := tx.Model(&models.User{}).Where("xp > ?", user.XP).Count(&st.rankAbove).Error; err != nil {
		return nil, err
	}
	return st, nil
}

func (s *stats) satisfies(a models.Achievement) bool {
	switch a.Kriteria {
	case "evaluasi_selesai":
		return s.evaluasiDone
	case "evaluasi_sempurna":
		return s.evaluasiDone && s.evaluasiScore == 100
	case "bab_selesai":
		total := s.babTotal[a.Parameter]
		return total > 0 && s.babDone[a.Parameter] == total
	case "semua_materi":
		return s.materiTotal > 0 && s.materiDone == s.materiTotal
	case "kasus_min":
		return a.Jumlah > 0 && s.flowDone[a.Parameter] >= a.Jumlah
	case "kasus_semua":
		total := s.flowTotal[a.Parameter]
		return total > 0 && s.flowDone[a.Parameter] == total
	case "peringkat":
		return s.xp > 0 && a.Jumlah > 0 && s.rankAbove < int64(a.Jumlah)
	}
	return false
}

// EvaluateAchievements memeriksa seluruh kriteria badge dan mencatat badge baru ke
// tabel user_achievement. Mengembalikan nama badge yang baru diperoleh.
func EvaluateAchievements(tx *gorm.DB, user *models.User) ([]string, error) {
	var achievements []models.Achievement
	if err := tx.Order("urutan asc, id_achievement asc").Find(&achievements).Error; err != nil {
		return nil, err
	}
	var earned []models.UserAchievement
	if err := tx.Where("id_user = ?", user.ID).Find(&earned).Error; err != nil {
		return nil, err
	}
	have := map[uint]bool{}
	for _, e := range earned {
		have[e.IDAchievement] = true
	}

	st, err := loadStats(tx, user)
	if err != nil {
		return nil, err
	}

	newly := []string{}
	for _, a := range achievements {
		if have[a.IDAchievement] || !st.satisfies(a) {
			continue
		}
		row := models.UserAchievement{IDUser: user.ID, IDAchievement: a.IDAchievement, TanggalDiperoleh: time.Now()}
		if err := tx.Omit(clause.Associations).Create(&row).Error; err != nil {
			return nil, err
		}
		newly = append(newly, a.Nama)
	}
	return newly, nil
}

func nextAchievementOrder(tx *gorm.DB) int {
	var maxOrder int
	tx.Model(&models.Achievement{}).Select("COALESCE(MAX(urutan), 0)").Scan(&maxOrder)
	return maxOrder + 1
}

func ensureAchievement(tx *gorm.DB, a models.Achievement) error {
	var count int64
	if err := tx.Model(&models.Achievement{}).Where("kode = ?", a.Kode).Count(&count).Error; err != nil {
		return err
	}
	if count > 0 {
		return nil
	}
	a.Urutan = nextAchievementOrder(tx)
	return tx.Create(&a).Error
}

// EnsureKategoriAchievements membuat badge "Penjelajah" dan "Master" untuk kategori
// latihan flowchart (dipakai saat seed dan saat guru membuat kategori baru).
func EnsureKategoriAchievements(tx *gorm.DB, kategori, judul string) error {
	if err := ensureAchievement(tx, models.Achievement{
		Kode: "explorer-" + kategori, Nama: "Penjelajah " + judul,
		Deskripsi: "Selesaikan minimal satu studi kasus " + judul + ".",
		Kriteria:  "kasus_min", Parameter: kategori, Jumlah: 1,
		Ikon: "flow", Warna: "bg-violet-100 text-violet-600",
	}); err != nil {
		return err
	}
	return ensureAchievement(tx, models.Achievement{
		Kode: "master-" + kategori, Nama: judul + " Master",
		Deskripsi: "Selesaikan seluruh studi kasus " + judul + ".",
		Kriteria:  "kasus_semua", Parameter: kategori,
		Ikon: "medal", Warna: "bg-emerald-100 text-emerald-600",
	})
}

// EnsureBabAchievement membuat badge penyelesaian untuk sebuah bab materi.
func EnsureBabAchievement(tx *gorm.DB, bab, judul string) error {
	return ensureAchievement(tx, models.Achievement{
		Kode: "bab-" + bab, Nama: "Ahli " + judul,
		Deskripsi: "Menyelesaikan seluruh subbab pada Bab " + bab + ": " + judul + ".",
		Kriteria:  "bab_selesai", Parameter: bab,
		Ikon: "book", Warna: "bg-violet-100 text-violet-600",
	})
}
