package controllers

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"flowplay/backend/database"
	"flowplay/backend/models"
	"flowplay/backend/services"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type EvaluasiSoalResponse struct {
	ID      uint     `json:"id"`
	Q       string   `json:"q"`
	Options []string `json:"options"`
}

type EvaluasiReview struct {
	ID          uint     `json:"id"`
	Q           string   `json:"q"`
	Options     []string `json:"options"`
	Correct     int      `json:"correct"`
	Explanation string   `json:"explanation"`
}

type EvaluasiAttempt struct {
	Score     int            `json:"score"`
	Completed bool           `json:"completed"`
	Answers   map[string]int `json:"answers"`
	Review    []EvaluasiReview `json:"review"`
}

func loadEvaluasiSoal(db *gorm.DB) ([]models.Soal, error) {
	var soal []models.Soal
	err := db.Where("jenis_soal = ? AND id_materi IS NULL", models.SoalPilihanGanda).
		Order("urutan asc, id_soal asc").Find(&soal).Error
	return soal, err
}

func buildAttempt(soal []models.Soal, answers map[string]int, score int) EvaluasiAttempt {
	review := make([]EvaluasiReview, 0, len(soal))
	for _, s := range soal {
		correct, _ := strconv.Atoi(s.JawabanBenar)
		review = append(review, EvaluasiReview{
			ID: s.IDSoal, Q: s.Pertanyaan, Options: decodeStrings(s.Opsi), Correct: correct, Explanation: s.Penjelasan,
		})
	}
	return EvaluasiAttempt{Score: score, Completed: true, Answers: answers, Review: review}
}

// GetEvaluasi mengirim soal evaluasi tanpa kunci jawaban. Jika evaluasi sudah dikerjakan,
// hasil beserta pembahasan lengkap ikut dikirim.
func GetEvaluasi(c *gin.Context) {
	uid := currentUserID(c)
	soal, err := loadEvaluasiSoal(database.DB)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Gagal memuat soal evaluasi.")
		return
	}
	questions := make([]EvaluasiSoalResponse, 0, len(soal))
	for _, s := range soal {
		questions = append(questions, EvaluasiSoalResponse{ID: s.IDSoal, Q: s.Pertanyaan, Options: decodeStrings(s.Opsi)})
	}

	body := gin.H{"questions": questions, "attempt": nil}
	var progress models.Progress
	res := database.DB.Where("id_user = ? AND jenis = ?", uid, models.ProgressEvaluasi).Limit(1).Find(&progress)
	if res.Error == nil && res.RowsAffected > 0 {
		answers := map[string]int{}
		_ = json.Unmarshal([]byte(progress.Jawaban), &answers)
		body["attempt"] = buildAttempt(soal, answers, progress.Score)
	}
	c.JSON(http.StatusOK, body)
}

// SubmitEvaluasi menilai jawaban di backend. Evaluasi hanya bisa dikerjakan satu kali per akun.
func SubmitEvaluasi(c *gin.Context) {
	uid := currentUserID(c)
	var req struct {
		Answers map[string]int `json:"answers"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		fail(c, http.StatusUnprocessableEntity, "Data jawaban tidak valid.")
		return
	}
	soal, err := loadEvaluasiSoal(database.DB)
	if err != nil || len(soal) == 0 {
		fail(c, http.StatusUnprocessableEntity, "Belum ada soal evaluasi.")
		return
	}
	correct := 0
	answers := map[string]int{}
	for _, s := range soal {
		key := idString(s.IDSoal)
		v, ok := req.Answers[key]
		if !ok || v < 0 || v >= len(decodeStrings(s.Opsi)) {
			fail(c, http.StatusUnprocessableEntity, "Jawab seluruh soal terlebih dahulu.")
			return
		}
		answers[key] = v
		if strconv.Itoa(v) == s.JawabanBenar {
			correct++
		}
	}
	score := roundScore(correct, len(soal))

	alreadyDone := false
	xpGain := 0
	badges := []string{}
	err = database.DB.Transaction(func(tx *gorm.DB) error {
		user, err := services.LockUser(tx, uid)
		if err != nil {
			return err
		}
		var existing models.Progress
		res := tx.Where("id_user = ? AND jenis = ?", uid, models.ProgressEvaluasi).Limit(1).Find(&existing)
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected > 0 {
			alreadyDone = true
			return nil
		}
		row := models.Progress{
			IDUser: uid, Jenis: models.ProgressEvaluasi, Status: models.StatusSelesai,
			Score: score, Jawaban: encodeJSON(answers),
		}
		if err := tx.Omit(clause.Associations).Create(&row).Error; err != nil {
			return err
		}
		if xpGain, err = services.ApplyXP(tx, user, services.XPEvaluasi); err != nil {
			return err
		}
		badges, err = services.EvaluateAchievements(tx, user)
		return err
	})
	if err != nil {
		fail(c, http.StatusInternalServerError, "Hasil evaluasi gagal disimpan.")
		return
	}

	if alreadyDone {
		var previous models.Progress
		database.DB.Where("id_user = ? AND jenis = ?", uid, models.ProgressEvaluasi).Limit(1).Find(&previous)
		prevAnswers := map[string]int{}
		_ = json.Unmarshal([]byte(previous.Jawaban), &prevAnswers)
		c.JSON(http.StatusConflict, gin.H{
			"error":   "Evaluasi sudah pernah diselesaikan. Jawaban sebelumnya ditampilkan.",
			"attempt": buildAttempt(soal, prevAnswers, previous.Score),
		})
		return
	}
	respondWithProgress(c, http.StatusCreated, gin.H{
		"attempt": buildAttempt(soal, answers, score), "xpGain": xpGain, "newBadges": badges,
	}, uid)
}

// ---------------------------------------------------------------------------
// CRUD soal evaluasi (guru/admin)
// ---------------------------------------------------------------------------

type EvaluasiAdminItem struct {
	ID          uint   `json:"id"`
	Q           string `json:"q"`
	OptionA     string `json:"optionA"`
	OptionB     string `json:"optionB"`
	OptionC     string `json:"optionC"`
	OptionD     string `json:"optionD"`
	Correct     int    `json:"correct"`
	Explanation string `json:"explanation"`
}

type evaluasiInput struct {
	Q           string `json:"q"`
	OptionA     string `json:"optionA"`
	OptionB     string `json:"optionB"`
	OptionC     string `json:"optionC"`
	OptionD     string `json:"optionD"`
	Correct     int    `json:"correct"`
	Explanation string `json:"explanation"`
}

func (in *evaluasiInput) validate() string {
	in.Q = strings.TrimSpace(in.Q)
	in.OptionA = strings.TrimSpace(in.OptionA)
	in.OptionB = strings.TrimSpace(in.OptionB)
	in.OptionC = strings.TrimSpace(in.OptionC)
	in.OptionD = strings.TrimSpace(in.OptionD)
	in.Explanation = strings.TrimSpace(in.Explanation)
	if in.Q == "" || in.OptionA == "" || in.OptionB == "" || in.OptionC == "" || in.OptionD == "" {
		return "Pertanyaan dan keempat pilihan jawaban (A-D) wajib diisi."
	}
	if in.Correct < 0 || in.Correct > 3 {
		return "Kunci jawaban harus dipilih antara A, B, C, atau D."
	}
	return ""
}

func (in *evaluasiInput) options() string {
	return encodeJSON([]string{in.OptionA, in.OptionB, in.OptionC, in.OptionD})
}

func GetEvaluasiAdmin(c *gin.Context) {
	soal, err := loadEvaluasiSoal(database.DB)
	if err != nil {
		fail(c, http.StatusInternalServerError, "Gagal mengambil data soal evaluasi.")
		return
	}
	out := make([]EvaluasiAdminItem, 0, len(soal))
	for _, s := range soal {
		opts := decodeStrings(s.Opsi)
		for len(opts) < 4 {
			opts = append(opts, "")
		}
		correct, _ := strconv.Atoi(s.JawabanBenar)
		out = append(out, EvaluasiAdminItem{
			ID: s.IDSoal, Q: s.Pertanyaan, OptionA: opts[0], OptionB: opts[1], OptionC: opts[2], OptionD: opts[3],
			Correct: correct, Explanation: s.Penjelasan,
		})
	}
	c.JSON(http.StatusOK, gin.H{"questions": out})
}

func CreateEvaluasi(c *gin.Context) {
	uid := currentUserID(c)
	var in evaluasiInput
	if err := c.ShouldBindJSON(&in); err != nil {
		fail(c, http.StatusBadRequest, "Format data soal tidak valid.")
		return
	}
	if msg := in.validate(); msg != "" {
		fail(c, http.StatusBadRequest, msg)
		return
	}
	var maxOrder int
	database.DB.Model(&models.Soal{}).Where("jenis_soal = ? AND id_materi IS NULL", models.SoalPilihanGanda).
		Select("COALESCE(MAX(urutan), 0)").Scan(&maxOrder)
	creator := uid
	row := models.Soal{
		IDUser: &creator, JenisSoal: models.SoalPilihanGanda, Pertanyaan: in.Q, Opsi: in.options(),
		JawabanBenar: strconv.Itoa(in.Correct), Penjelasan: in.Explanation, Urutan: maxOrder + 1,
	}
	if err := database.DB.Omit(clause.Associations).Create(&row).Error; err != nil {
		fail(c, http.StatusInternalServerError, "Gagal menyimpan soal.")
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "Soal berhasil ditambahkan.", "id": row.IDSoal})
}

func UpdateEvaluasi(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	var soal models.Soal
	if err := database.DB.Where("id_soal = ? AND jenis_soal = ? AND id_materi IS NULL", id, models.SoalPilihanGanda).First(&soal).Error; err != nil {
		fail(c, http.StatusNotFound, "Soal tidak ditemukan.")
		return
	}
	var in evaluasiInput
	if err := c.ShouldBindJSON(&in); err != nil {
		fail(c, http.StatusBadRequest, "Format data soal tidak valid.")
		return
	}
	if msg := in.validate(); msg != "" {
		fail(c, http.StatusBadRequest, msg)
		return
	}
	err := database.DB.Model(&soal).Updates(map[string]interface{}{
		"pertanyaan": in.Q, "opsi": in.options(), "jawaban_benar": strconv.Itoa(in.Correct), "penjelasan": in.Explanation,
	}).Error
	if err != nil {
		fail(c, http.StatusInternalServerError, "Gagal memperbarui soal.")
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Soal berhasil diperbarui."})
}

func DeleteEvaluasi(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	res := database.DB.Where("id_soal = ? AND jenis_soal = ? AND id_materi IS NULL", id, models.SoalPilihanGanda).Delete(&models.Soal{})
	if res.Error != nil {
		fail(c, http.StatusInternalServerError, "Gagal menghapus soal.")
		return
	}
	if res.RowsAffected == 0 {
		fail(c, http.StatusNotFound, "Soal tidak ditemukan.")
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Soal berhasil dihapus."})
}
