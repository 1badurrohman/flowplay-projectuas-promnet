package controllers

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"flowplay/backend/database"
	"flowplay/backend/helpers"
	"flowplay/backend/models"
	"flowplay/backend/services"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type PoinGroup struct {
	Title string   `json:"title"`
	Items []string `json:"items"`
}

// SoalMateriResponse: untuk siswa hanya id, pertanyaan, dan opsi.
// Answer dan Explain hanya diisi pada endpoint admin.
type SoalMateriResponse struct {
	ID      uint     `json:"id"`
	Q       string   `json:"q"`
	Options []string `json:"options"`
	Answer  *int     `json:"answer,omitempty"`
	Explain string   `json:"explain,omitempty"`
}

type MateriResponse struct {
	DBID         uint                 `json:"dbId"`
	Kode         string               `json:"id"`
	Bab          string               `json:"bab"`
	BabJudul     string               `json:"babTitle"`
	BabDeskripsi string               `json:"babSubtitle"`
	Urutan       int                  `json:"order"`
	Judul        string               `json:"title"`
	Ringkasan    string               `json:"summary"`
	Isi          string               `json:"explanation"`
	Poin         []string             `json:"points"`
	KelompokPoin []PoinGroup          `json:"pointGroups,omitempty"`
	Contoh       string               `json:"example"`
	Tugas        string               `json:"task"`
	Langkah      []string             `json:"steps"`
	Gambar       []string             `json:"images"`
	Soal         []SoalMateriResponse `json:"questions"`
}

type SoalMateriInput struct {
	ID      uint     `json:"id"`
	Q       string   `json:"q"`
	Options []string `json:"options"`
	Answer  int      `json:"answer"`
	Explain string   `json:"explain"`
}

type MateriInput struct {
	Kode         string            `json:"id"`
	Bab          string            `json:"bab"`
	BabJudul     string            `json:"babTitle"`
	BabDeskripsi string            `json:"babSubtitle"`
	Judul        string            `json:"title"`
	Ringkasan    string            `json:"summary"`
	Isi          string            `json:"explanation"`
	Poin         []string          `json:"points"`
	KelompokPoin []PoinGroup       `json:"pointGroups"`
	Contoh       string            `json:"example"`
	Tugas        string            `json:"task"`
	Langkah      []string          `json:"steps"`
	Gambar       []string          `json:"images"`
	Soal         []SoalMateriInput `json:"questions"`
}

// loadMateri membaca materi beserta soal kuis subbab dari database.
// admin=true menyertakan kunci jawaban, penjelasan, dan urutan langkah yang benar;
// admin=false mengacak langkah latihan dan menyembunyikan kunci jawaban.
func loadMateri(db *gorm.DB, admin bool) ([]MateriResponse, error) {
	var materi []models.Materi
	if err := db.Order("bab asc, urutan asc, id_materi asc").Find(&materi).Error; err != nil {
		return nil, err
	}
	var soal []models.Soal
	if err := db.Where("jenis_soal = ? AND id_materi IS NOT NULL", models.SoalPilihanGanda).
		Order("urutan asc, id_soal asc").Find(&soal).Error; err != nil {
		return nil, err
	}
	byMateri := map[uint][]models.Soal{}
	for _, s := range soal {
		if s.IDMateri != nil {
			byMateri[*s.IDMateri] = append(byMateri[*s.IDMateri], s)
		}
	}

	out := make([]MateriResponse, 0, len(materi))
	for _, m := range materi {
		var groups []PoinGroup
		if strings.TrimSpace(m.KelompokPoin) != "" {
			_ = json.Unmarshal([]byte(m.KelompokPoin), &groups)
		}
		steps := decodeStrings(m.Langkah)
		if !admin {
			steps = shuffleStrings(steps)
		}
		item := MateriResponse{
			DBID: m.IDMateri, Kode: m.Kode, Bab: m.Bab, BabJudul: m.BabJudul, BabDeskripsi: m.BabDeskripsi,
			Urutan: m.Urutan, Judul: m.Judul, Ringkasan: m.Ringkasan, Isi: m.Isi,
			Poin: decodeStrings(m.Poin), KelompokPoin: groups, Contoh: m.Contoh, Tugas: m.Tugas,
			Langkah: steps, Gambar: decodeStrings(m.Gambar), Soal: []SoalMateriResponse{},
		}
		for _, s := range byMateri[m.IDMateri] {
			q := SoalMateriResponse{ID: s.IDSoal, Q: s.Pertanyaan, Options: decodeStrings(s.Opsi)}
			if admin {
				answer, _ := strconv.Atoi(s.JawabanBenar)
				q.Answer = &answer
				q.Explain = s.Penjelasan
			}
			item.Soal = append(item.Soal, q)
		}
		out = append(out, item)
	}
	return out, nil
}

// GetMateri: daftar materi untuk siswa (tanpa kunci jawaban).
func GetMateri(c *gin.Context) {
	data, err := loadMateri(database.DB, false)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Gagal mengambil data materi.")
		return
	}
	c.JSON(http.StatusOK, gin.H{"materi": data})
}

// GetMateriAdmin: daftar materi lengkap untuk guru/admin.
func GetMateriAdmin(c *gin.Context) {
	data, err := loadMateri(database.DB, true)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Gagal mengambil data materi.")
		return
	}
	c.JSON(http.StatusOK, gin.H{"materi": data})
}

// ---------------------------------------------------------------------------
// Pemeriksaan jawaban siswa (semua dilakukan di backend)
// ---------------------------------------------------------------------------

// JawabSoalMateri memeriksa satu jawaban kuis subbab.
func JawabSoalMateri(c *gin.Context) {
	materiID, ok := parseID(c)
	if !ok {
		return
	}
	var req struct {
		SoalID  uint `json:"soalId"`
		Jawaban int  `json:"jawaban"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		fail(c, http.StatusUnprocessableEntity, "Data jawaban tidak valid.")
		return
	}
	var soal models.Soal
	err := database.DB.Where("id_soal = ? AND id_materi = ? AND jenis_soal = ?", req.SoalID, materiID, models.SoalPilihanGanda).First(&soal).Error
	if err != nil {
		fail(c, http.StatusNotFound, "Soal tidak ditemukan.")
		return
	}
	benar := soal.JawabanBenar == strconv.Itoa(req.Jawaban)
	body := gin.H{"correct": benar}
	if benar {
		body["explanation"] = soal.Penjelasan
	}
	c.JSON(http.StatusOK, body)
}

// PeriksaLatihanMateri memeriksa urutan drag and drop pada subbab.
func PeriksaLatihanMateri(c *gin.Context) {
	materiID, ok := parseID(c)
	if !ok {
		return
	}
	var req struct {
		Urutan []string `json:"urutan"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		fail(c, http.StatusUnprocessableEntity, "Data urutan tidak valid.")
		return
	}
	var materi models.Materi
	if err := database.DB.Select("id_materi", "langkah").First(&materi, materiID).Error; err != nil {
		fail(c, http.StatusNotFound, "Materi tidak ditemukan.")
		return
	}
	c.JSON(http.StatusOK, gin.H{"correct": sameStrings(req.Urutan, decodeStrings(materi.Langkah))})
}

// SelesaikanMateri memvalidasi seluruh kuis dan latihan subbab, lalu mencatat progres
// dan memberi XP satu kali per subbab.
func SelesaikanMateri(c *gin.Context) {
	uid := currentUserID(c)
	materiID, ok := parseID(c)
	if !ok {
		return
	}
	var req struct {
		Jawaban map[string]int `json:"jawaban"`
		Urutan  []string       `json:"urutan"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		fail(c, http.StatusUnprocessableEntity, "Data penyelesaian tidak valid.")
		return
	}

	var materi models.Materi
	if err := database.DB.First(&materi, materiID).Error; err != nil {
		fail(c, http.StatusNotFound, "Materi tidak ditemukan.")
		return
	}

	// Subbab berikutnya baru terbuka setelah subbab sebelumnya pada bab yang sama selesai.
	var prev models.Materi
	prevErr := database.DB.Where("bab = ? AND urutan < ?", materi.Bab, materi.Urutan).Order("urutan desc").Limit(1).Take(&prev).Error
	if prevErr == nil {
		var done int64
		database.DB.Model(&models.Progress{}).
			Where("id_user = ? AND jenis = ? AND id_materi = ? AND status = ?", uid, models.ProgressMateri, prev.IDMateri, models.StatusSelesai).
			Count(&done)
		if done == 0 {
			fail(c, http.StatusForbidden, "Selesaikan subbab sebelumnya terlebih dahulu.")
			return
		}
	}

	var soal []models.Soal
	if err := database.DB.Where("id_materi = ? AND jenis_soal = ?", materiID, models.SoalPilihanGanda).Find(&soal).Error; err != nil {
		fail(c, http.StatusInternalServerError, "Soal gagal dimuat.")
		return
	}
	for _, s := range soal {
		v, answered := req.Jawaban[idString(s.IDSoal)]
		if !answered || strconv.Itoa(v) != s.JawabanBenar {
			fail(c, http.StatusUnprocessableEntity, "Masih ada jawaban kuis yang belum benar.")
			return
		}
	}
	if !sameStrings(req.Urutan, decodeStrings(materi.Langkah)) {
		fail(c, http.StatusUnprocessableEntity, "Urutan latihan drag and drop belum tepat.")
		return
	}

	xpGain := 0
	badges := []string{}
	err := database.DB.Transaction(func(tx *gorm.DB) error {
		user, err := services.LockUser(tx, uid)
		if err != nil {
			return err
		}
		var existing models.Progress
		res := tx.Where("id_user = ? AND jenis = ? AND id_materi = ?", uid, models.ProgressMateri, materi.IDMateri).Limit(1).Find(&existing)
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			mid := materi.IDMateri
			row := models.Progress{IDUser: uid, Jenis: models.ProgressMateri, IDMateri: &mid, Status: models.StatusSelesai, Score: 100}
			if err := tx.Omit(clause.Associations).Create(&row).Error; err != nil {
				return err
			}
			if xpGain, err = services.ApplyXP(tx, user, services.XPMateri); err != nil {
				return err
			}
		}
		badges, err = services.EvaluateAchievements(tx, user)
		return err
	})
	if err != nil {
		fail(c, http.StatusInternalServerError, "Progres subbab gagal disimpan.")
		return
	}
	respondWithProgress(c, http.StatusOK, gin.H{"xpGain": xpGain, "newBadges": badges}, uid)
}

// ---------------------------------------------------------------------------
// CRUD materi (guru/admin)
// ---------------------------------------------------------------------------

func cleanStrings(in []string) []string {
	out := []string{}
	for _, s := range in {
		if strings.TrimSpace(s) != "" {
			out = append(out, strings.TrimSpace(s))
		}
	}
	return out
}

func validateMateriInput(in *MateriInput) string {
	in.Kode = strings.TrimSpace(in.Kode)
	in.Bab = strings.TrimSpace(in.Bab)
	in.Judul = strings.TrimSpace(in.Judul)
	if in.Kode == "" || len(in.Kode) > 10 || strings.ContainsAny(in.Kode, " /\\") {
		return "Kode subbab wajib diisi (maksimal 10 karakter, tanpa spasi), contoh 1.1."
	}
	if in.Bab == "" {
		return "Bab wajib diisi."
	}
	if in.Judul == "" {
		return "Judul subbab wajib diisi."
	}
	if in.Poin == nil {
		in.Poin = []string{}
	}
	in.Langkah = cleanStrings(in.Langkah)
	if len(in.Langkah) < 2 {
		return "Latihan drag and drop minimal berisi 2 langkah."
	}
	if in.Gambar == nil {
		in.Gambar = []string{}
	}
	if len(in.Soal) == 0 {
		return "Kuis subbab minimal berisi 1 pertanyaan."
	}
	for i := range in.Soal {
		q := &in.Soal[i]
		q.Q = strings.TrimSpace(q.Q)
		q.Options = cleanStrings(q.Options)
		if q.Q == "" || len(q.Options) < 2 {
			return "Setiap pertanyaan kuis wajib memiliki teks dan minimal 2 pilihan jawaban."
		}
		if q.Answer < 0 || q.Answer >= len(q.Options) {
			return "Kunci jawaban kuis tidak valid."
		}
	}
	return ""
}

func syncSoalMateri(tx *gorm.DB, materiID, userID uint, items []SoalMateriInput) error {
	var existing []models.Soal
	if err := tx.Where("id_materi = ? AND jenis_soal = ?", materiID, models.SoalPilihanGanda).Find(&existing).Error; err != nil {
		return err
	}
	keep := map[uint]bool{}
	for i, it := range items {
		opsi := encodeJSON(it.Options)
		jawaban := strconv.Itoa(it.Answer)
		var target *models.Soal
		if it.ID != 0 {
			for k := range existing {
				if existing[k].IDSoal == it.ID {
					target = &existing[k]
				}
			}
		}
		if target != nil {
			keep[target.IDSoal] = true
			err := tx.Model(target).Updates(map[string]interface{}{
				"pertanyaan": it.Q, "opsi": opsi, "jawaban_benar": jawaban,
				"penjelasan": it.Explain, "urutan": i + 1,
			}).Error
			if err != nil {
				return err
			}
			continue
		}
		mid, uid := materiID, userID
		row := models.Soal{
			IDMateri: &mid, IDUser: &uid, JenisSoal: models.SoalPilihanGanda,
			Pertanyaan: it.Q, Opsi: opsi, JawabanBenar: jawaban, Penjelasan: it.Explain, Urutan: i + 1,
		}
		if err := tx.Omit(clause.Associations).Create(&row).Error; err != nil {
			return err
		}
	}
	for _, e := range existing {
		if !keep[e.IDSoal] {
			if err := tx.Delete(&models.Soal{}, e.IDSoal).Error; err != nil {
				return err
			}
		}
	}
	return nil
}

func materiColumns(in *MateriInput) map[string]interface{} {
	return map[string]interface{}{
		"kode": in.Kode, "bab": in.Bab, "bab_judul": strings.TrimSpace(in.BabJudul),
		"bab_deskripsi": strings.TrimSpace(in.BabDeskripsi), "judul": in.Judul,
		"ringkasan": in.Ringkasan, "isi": in.Isi, "poin": encodeJSON(in.Poin),
		"kelompok_poin": encodeJSON(in.KelompokPoin), "contoh": in.Contoh, "tugas": in.Tugas,
		"langkah": encodeJSON(in.Langkah), "gambar": encodeJSON(in.Gambar),
	}
}

func CreateMateri(c *gin.Context) {
	uid := currentUserID(c)
	var in MateriInput
	if err := c.ShouldBindJSON(&in); err != nil {
		fail(c, http.StatusBadRequest, "Format data materi tidak valid.")
		return
	}
	if msg := validateMateriInput(&in); msg != "" {
		fail(c, http.StatusUnprocessableEntity, msg)
		return
	}

	var created models.Materi
	err := database.DB.Transaction(func(tx *gorm.DB) error {
		var maxOrder int
		tx.Model(&models.Materi{}).Where("bab = ?", in.Bab).Select("COALESCE(MAX(urutan), 0)").Scan(&maxOrder)
		var babExists int64
		tx.Model(&models.Materi{}).Where("bab = ?", in.Bab).Count(&babExists)

		creator := uid
		created = models.Materi{
			IDUser: &creator, Kode: in.Kode, Bab: in.Bab, BabJudul: strings.TrimSpace(in.BabJudul),
			BabDeskripsi: strings.TrimSpace(in.BabDeskripsi), Urutan: maxOrder + 1, Judul: in.Judul,
			Ringkasan: in.Ringkasan, Isi: in.Isi, Poin: encodeJSON(in.Poin),
			KelompokPoin: encodeJSON(in.KelompokPoin), Contoh: in.Contoh, Tugas: in.Tugas,
			Langkah: encodeJSON(in.Langkah), Gambar: encodeJSON(in.Gambar),
		}
		if err := tx.Omit(clause.Associations).Create(&created).Error; err != nil {
			return err
		}
		if err := syncSoalMateri(tx, created.IDMateri, uid, in.Soal); err != nil {
			return err
		}
		if babExists == 0 {
			title := strings.TrimSpace(in.BabJudul)
			if title == "" {
				title = "Bab " + in.Bab
			}
			return services.EnsureBabAchievement(tx, in.Bab, title)
		}
		return nil
	})
	if err != nil {
		if helpers.IsDuplicateEntry(err) {
			fail(c, http.StatusConflict, "Kode subbab sudah digunakan.")
			return
		}
		fail(c, http.StatusInternalServerError, "Gagal menyimpan materi.")
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "Materi berhasil dibuat.", "id": created.IDMateri})
}

func UpdateMateri(c *gin.Context) {
	uid := currentUserID(c)
	id, ok := parseID(c)
	if !ok {
		return
	}
	var materi models.Materi
	if err := database.DB.First(&materi, id).Error; err != nil {
		fail(c, http.StatusNotFound, "Materi tidak ditemukan.")
		return
	}
	var in MateriInput
	if err := c.ShouldBindJSON(&in); err != nil {
		fail(c, http.StatusBadRequest, "Format data materi tidak valid.")
		return
	}
	if msg := validateMateriInput(&in); msg != "" {
		fail(c, http.StatusUnprocessableEntity, msg)
		return
	}
	// Bab tidak dipindah lewat edit biasa agar urutan dan progres tetap konsisten.
	in.Bab = materi.Bab

	err := database.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&materi).Updates(materiColumns(&in)).Error; err != nil {
			return err
		}
		// Judul/deskripsi bab dibagikan oleh semua subbab pada bab yang sama.
		if err := tx.Model(&models.Materi{}).Where("bab = ?", materi.Bab).Updates(map[string]interface{}{
			"bab_judul": strings.TrimSpace(in.BabJudul), "bab_deskripsi": strings.TrimSpace(in.BabDeskripsi),
		}).Error; err != nil {
			return err
		}
		return syncSoalMateri(tx, materi.IDMateri, uid, in.Soal)
	})
	if err != nil {
		if helpers.IsDuplicateEntry(err) {
			fail(c, http.StatusConflict, "Kode subbab sudah digunakan.")
			return
		}
		fail(c, http.StatusInternalServerError, "Gagal memperbarui materi.")
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Materi berhasil diperbarui."})
}

func DeleteMateri(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	var materi models.Materi
	if err := database.DB.First(&materi, id).Error; err != nil {
		fail(c, http.StatusNotFound, "Materi tidak ditemukan.")
		return
	}
	err := database.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("id_materi = ?", id).Delete(&models.Progress{}).Error; err != nil {
			return err
		}
		if err := tx.Where("id_materi = ?", id).Delete(&models.Soal{}).Error; err != nil {
			return err
		}
		return tx.Delete(&models.Materi{}, id).Error
	})
	if err != nil {
		fail(c, http.StatusInternalServerError, "Gagal menghapus materi.")
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Materi berhasil dihapus."})
}
