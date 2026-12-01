package controllers

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"
	"time"

	"flowplay/backend/database"
	"flowplay/backend/models"
	"flowplay/backend/services"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

var validShapes = map[string]bool{"terminator": true, "process": true, "decision": true, "data": true}
var validTingkat = map[string]bool{"Easy": true, "Medium": true, "Hard": true}

// FlowStep disimpan di kolom jawaban_benar (urutan benar). ID acak (opaque) dipakai klien
// untuk menyusun jawaban sehingga posisi benar tidak bocor lewat ID.
type FlowStep struct {
	ID    string `json:"id"`
	Text  string `json:"text"`
	Shape string `json:"shape"`
}

type FlowStepInput struct {
	Text  string `json:"text"`
	Shape string `json:"shape"`
}

type ChallengeResponse struct {
	ID         string     `json:"id"`
	TopicID    string     `json:"topicId"`
	TopicTitle string     `json:"topicTitle"`
	TopicSub   string     `json:"topicSubtitle"`
	Title      string     `json:"title"`
	Difficulty string     `json:"difficulty"`
	CaseNumber int        `json:"caseNumber"`
	Completed  bool       `json:"completed"`
	Steps      []FlowStep `json:"steps"`
}

func decodeFlowSteps(raw string) []FlowStep {
	steps := []FlowStep{}
	_ = json.Unmarshal([]byte(raw), &steps)
	return steps
}

// shuffleFlowSteps mengacak langkah. Pada tingkat Easy, blok pertama dan terakhir
// (Mulai dan Selesai) tetap terpasang di tempatnya.
func shuffleFlowSteps(src []FlowStep, lockEnds bool) []FlowStep {
	out := append([]FlowStep{}, src...)
	n := len(out)
	if n < 2 {
		return out
	}
	lo, hi := 0, n
	if lockEnds && n > 3 {
		lo, hi = 1, n-1
	}
	r := newRand()
	for attempt := 0; attempt < 10; attempt++ {
		part := out[lo:hi]
		r.Shuffle(len(part), func(i, j int) { part[i], part[j] = part[j], part[i] })
		same := true
		for i := range out {
			if out[i].ID != src[i].ID {
				same = false
				break
			}
		}
		if !same {
			break
		}
	}
	return out
}

func completedSoalSet(userID uint, jenis string) map[uint]bool {
	var rows []models.Progress
	database.DB.Where("id_user = ? AND jenis = ? AND status = ?", userID, jenis, models.StatusSelesai).Find(&rows)
	set := map[uint]bool{}
	for _, r := range rows {
		if r.IDSoal != nil {
			set[*r.IDSoal] = true
		}
	}
	return set
}

// GetChallenges mengirim seluruh studi kasus dengan langkah yang sudah diacak server.
// Untuk kasus yang sudah diselesaikan, langkah dikirim dalam urutan yang benar.
func GetChallenges(c *gin.Context) {
	uid := currentUserID(c)
	var soal []models.Soal
	if err := database.DB.Where("jenis_soal = ?", models.SoalFlowchart).Order("urutan asc, id_soal asc").Find(&soal).Error; err != nil {
		fail(c, http.StatusInternalServerError, "Gagal memuat latihan flowchart.")
		return
	}
	done := completedSoalSet(uid, models.ProgressFlowchart)
	number := map[string]int{}
	out := make([]ChallengeResponse, 0, len(soal))
	for _, s := range soal {
		number[s.Kategori]++
		steps := decodeFlowSteps(s.JawabanBenar)
		isDone := done[s.IDSoal]
		if !isDone {
			steps = shuffleFlowSteps(steps, s.Tingkat == "Easy")
		}
		out = append(out, ChallengeResponse{
			ID: idString(s.IDSoal), TopicID: s.Kategori, TopicTitle: s.KategoriJudul, TopicSub: s.KategoriSubjudul,
			Title: s.Pertanyaan, Difficulty: s.Tingkat, CaseNumber: number[s.Kategori], Completed: isDone, Steps: steps,
		})
	}
	c.JSON(http.StatusOK, gin.H{"challenges": out})
}

// CheckChallenge memeriksa susunan flowchart.
//   - pratinjau=true (hanya Easy): mengembalikan posisi yang sudah benar tanpa mengubah XP.
//   - pratinjau=false: susunan benar -> +20 XP (sekali per kasus); salah -> -10 XP (minimal 0).
func CheckChallenge(c *gin.Context) {
	uid := currentUserID(c)
	id, ok := parseID(c)
	if !ok {
		return
	}
	var req struct {
		Urutan    []string `json:"urutan"`
		Pratinjau bool     `json:"pratinjau"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		fail(c, http.StatusUnprocessableEntity, "Data susunan tidak valid.")
		return
	}
	var soal models.Soal
	if err := database.DB.Where("id_soal = ? AND jenis_soal = ?", id, models.SoalFlowchart).First(&soal).Error; err != nil {
		fail(c, http.StatusNotFound, "Studi kasus tidak ditemukan.")
		return
	}
	steps := decodeFlowSteps(soal.JawabanBenar)
	if len(req.Urutan) != len(steps) {
		fail(c, http.StatusUnprocessableEntity, "Jumlah blok tidak sesuai.")
		return
	}
	valid := map[string]bool{}
	for _, s := range steps {
		valid[s.ID] = true
	}
	seen := map[string]bool{}
	for _, sid := range req.Urutan {
		if !valid[sid] || seen[sid] {
			fail(c, http.StatusUnprocessableEntity, "Susunan blok tidak valid.")
			return
		}
		seen[sid] = true
	}
	positions := make([]bool, len(steps))
	benar := true
	for i, s := range steps {
		positions[i] = req.Urutan[i] == s.ID
		if !positions[i] {
			benar = false
		}
	}
	isEasy := soal.Tingkat == "Easy"

	if req.Pratinjau {
		if !isEasy {
			fail(c, http.StatusBadRequest, "Pratinjau hanya tersedia untuk tingkat Easy.")
			return
		}
		c.JSON(http.StatusOK, gin.H{"correct": benar, "positions": positions})
		return
	}

	xpDelta := 0
	badges := []string{}
	err := database.DB.Transaction(func(tx *gorm.DB) error {
		user, err := services.LockUser(tx, uid)
		if err != nil {
			return err
		}
		var existing models.Progress
		res := tx.Where("id_user = ? AND jenis = ? AND id_soal = ?", uid, models.ProgressFlowchart, soal.IDSoal).Limit(1).Find(&existing)
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected > 0 {
			return nil // sudah selesai: tidak ada perubahan XP
		}
		if benar {
			sid := soal.IDSoal
			row := models.Progress{IDUser: uid, Jenis: models.ProgressFlowchart, IDSoal: &sid, Status: models.StatusSelesai, Score: 100}
			if err := tx.Omit(clause.Associations).Create(&row).Error; err != nil {
				return err
			}
			if xpDelta, err = services.ApplyXP(tx, user, services.XPKasusBenar); err != nil {
				return err
			}
			badges, err = services.EvaluateAchievements(tx, user)
			return err
		}
		xpDelta, err = services.ApplyXP(tx, user, -services.XPKasusSalah)
		return err
	})
	if err != nil {
		fail(c, http.StatusInternalServerError, "Hasil pemeriksaan gagal disimpan.")
		return
	}

	body := gin.H{"correct": benar, "xpDelta": xpDelta, "newBadges": badges}
	if isEasy {
		body["positions"] = positions
	}
	if benar {
		body["solution"] = steps
	}
	respondWithProgress(c, http.StatusOK, body, uid)
}

// ---------------------------------------------------------------------------
// CRUD latihan flowchart (guru/admin)
// ---------------------------------------------------------------------------

type FlowchartAdminResponse struct {
	ID               uint            `json:"id"`
	Kategori         string          `json:"kategori"`
	KategoriJudul    string          `json:"kategoriJudul"`
	KategoriSubjudul string          `json:"kategoriSubjudul"`
	Judul            string          `json:"title"`
	Tingkat          string          `json:"difficulty"`
	Urutan           int             `json:"order"`
	Steps            []FlowStepInput `json:"steps"`
}

type FlowchartInput struct {
	Kategori         string          `json:"kategori"`
	KategoriJudul    string          `json:"kategoriJudul"`
	KategoriSubjudul string          `json:"kategoriSubjudul"`
	Judul            string          `json:"title"`
	Tingkat          string          `json:"difficulty"`
	Steps            []FlowStepInput `json:"steps"`
}

func slugify(s string) string {
	var b strings.Builder
	dash := false
	for _, r := range strings.ToLower(strings.TrimSpace(s)) {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
			dash = false
		} else if !dash && b.Len() > 0 {
			b.WriteRune('-')
			dash = true
		}
	}
	return strings.Trim(b.String(), "-")
}

func GetFlowchartAdmin(c *gin.Context) {
	var soal []models.Soal
	if err := database.DB.Where("jenis_soal = ?", models.SoalFlowchart).Order("urutan asc, id_soal asc").Find(&soal).Error; err != nil {
		fail(c, http.StatusInternalServerError, "Gagal memuat latihan flowchart.")
		return
	}
	out := make([]FlowchartAdminResponse, 0, len(soal))
	for _, s := range soal {
		steps := []FlowStepInput{}
		for _, st := range decodeFlowSteps(s.JawabanBenar) {
			steps = append(steps, FlowStepInput{Text: st.Text, Shape: st.Shape})
		}
		out = append(out, FlowchartAdminResponse{
			ID: s.IDSoal, Kategori: s.Kategori, KategoriJudul: s.KategoriJudul, KategoriSubjudul: s.KategoriSubjudul,
			Judul: s.Pertanyaan, Tingkat: s.Tingkat, Urutan: s.Urutan, Steps: steps,
		})
	}
	c.JSON(http.StatusOK, gin.H{"challenges": out})
}

func validateFlowchartInput(in *FlowchartInput) (string, []FlowStep) {
	in.Judul = strings.TrimSpace(in.Judul)
	in.Kategori = strings.TrimSpace(in.Kategori)
	in.KategoriJudul = strings.TrimSpace(in.KategoriJudul)
	in.KategoriSubjudul = strings.TrimSpace(in.KategoriSubjudul)
	if in.Judul == "" {
		return "Judul studi kasus wajib diisi.", nil
	}
	if !validTingkat[in.Tingkat] {
		return "Tingkat kesulitan harus Easy, Medium, atau Hard.", nil
	}
	if in.Kategori == "" && in.KategoriJudul == "" {
		return "Pilih kategori materi atau isi nama kategori baru.", nil
	}
	if len(in.Steps) < 3 || len(in.Steps) > 20 {
		return "Studi kasus harus memiliki 3 sampai 20 langkah.", nil
	}
	steps := make([]FlowStep, 0, len(in.Steps))
	for _, s := range in.Steps {
		text := strings.TrimSpace(s.Text)
		if text == "" {
			return "Teks setiap langkah wajib diisi.", nil
		}
		if !validShapes[s.Shape] {
			return "Bentuk simbol harus terminator, process, decision, atau data.", nil
		}
		steps = append(steps, FlowStep{ID: newStepID(), Text: text, Shape: s.Shape})
	}
	return "", steps
}

// resolveKategori melengkapi slug dan judul kategori (kategori baru atau yang sudah ada).
func resolveKategori(tx *gorm.DB, in *FlowchartInput) string {
	if in.Kategori == "" {
		in.Kategori = slugify(in.KategoriJudul)
		if in.Kategori == "" {
			in.Kategori = "kategori-" + strconv.FormatInt(time.Now().Unix(), 10)
		}
	}
	var existing models.Soal
	found := tx.Where("jenis_soal = ? AND kategori = ?", models.SoalFlowchart, in.Kategori).Limit(1).Find(&existing).RowsAffected > 0
	if found {
		if in.KategoriJudul == "" {
			in.KategoriJudul = existing.KategoriJudul
		}
		if in.KategoriSubjudul == "" {
			in.KategoriSubjudul = existing.KategoriSubjudul
		}
	}
	if in.KategoriJudul == "" {
		in.KategoriJudul = in.Kategori
	}
	return in.Kategori
}

func syncKategori(tx *gorm.DB, in *FlowchartInput) error {
	if err := tx.Model(&models.Soal{}).Where("jenis_soal = ? AND kategori = ?", models.SoalFlowchart, in.Kategori).
		Updates(map[string]interface{}{"kategori_judul": in.KategoriJudul, "kategori_subjudul": in.KategoriSubjudul}).Error; err != nil {
		return err
	}
	return services.EnsureKategoriAchievements(tx, in.Kategori, in.KategoriJudul)
}

func CreateFlowchart(c *gin.Context) {
	uid := currentUserID(c)
	var in FlowchartInput
	if err := c.ShouldBindJSON(&in); err != nil {
		fail(c, http.StatusBadRequest, "Format data latihan tidak valid.")
		return
	}
	msg, steps := validateFlowchartInput(&in)
	if msg != "" {
		fail(c, http.StatusUnprocessableEntity, msg)
		return
	}
	var created models.Soal
	err := database.DB.Transaction(func(tx *gorm.DB) error {
		resolveKategori(tx, &in)
		var maxOrder int
		tx.Model(&models.Soal{}).Where("jenis_soal = ?", models.SoalFlowchart).Select("COALESCE(MAX(urutan), 0)").Scan(&maxOrder)
		creator := uid
		created = models.Soal{
			IDUser: &creator, JenisSoal: models.SoalFlowchart, Pertanyaan: in.Judul, JawabanBenar: encodeJSON(steps),
			Kategori: in.Kategori, KategoriJudul: in.KategoriJudul, KategoriSubjudul: in.KategoriSubjudul,
			Tingkat: in.Tingkat, Urutan: maxOrder + 1,
		}
		if err := tx.Omit(clause.Associations).Create(&created).Error; err != nil {
			return err
		}
		return syncKategori(tx, &in)
	})
	if err != nil {
		fail(c, http.StatusInternalServerError, "Gagal menyimpan latihan flowchart.")
		return
	}
	c.JSON(http.StatusCreated, gin.H{"message": "Latihan flowchart berhasil dibuat.", "id": created.IDSoal})
}

func UpdateFlowchart(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	var soal models.Soal
	if err := database.DB.Where("id_soal = ? AND jenis_soal = ?", id, models.SoalFlowchart).First(&soal).Error; err != nil {
		fail(c, http.StatusNotFound, "Latihan tidak ditemukan.")
		return
	}
	var in FlowchartInput
	if err := c.ShouldBindJSON(&in); err != nil {
		fail(c, http.StatusBadRequest, "Format data latihan tidak valid.")
		return
	}
	msg, steps := validateFlowchartInput(&in)
	if msg != "" {
		fail(c, http.StatusUnprocessableEntity, msg)
		return
	}
	err := database.DB.Transaction(func(tx *gorm.DB) error {
		resolveKategori(tx, &in)
		if err := tx.Model(&soal).Updates(map[string]interface{}{
			"pertanyaan": in.Judul, "jawaban_benar": encodeJSON(steps), "kategori": in.Kategori,
			"kategori_judul": in.KategoriJudul, "kategori_subjudul": in.KategoriSubjudul, "tingkat": in.Tingkat,
		}).Error; err != nil {
			return err
		}
		return syncKategori(tx, &in)
	})
	if err != nil {
		fail(c, http.StatusInternalServerError, "Gagal memperbarui latihan flowchart.")
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Latihan flowchart berhasil diperbarui."})
}

func DeleteFlowchart(c *gin.Context) {
	id, ok := parseID(c)
	if !ok {
		return
	}
	var soal models.Soal
	if err := database.DB.Where("id_soal = ? AND jenis_soal = ?", id, models.SoalFlowchart).First(&soal).Error; err != nil {
		fail(c, http.StatusNotFound, "Latihan tidak ditemukan.")
		return
	}
	err := database.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("id_soal = ?", id).Delete(&models.Progress{}).Error; err != nil {
			return err
		}
		return tx.Delete(&models.Soal{}, id).Error
	})
	if err != nil {
		fail(c, http.StatusInternalServerError, "Gagal menghapus latihan flowchart.")
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Latihan flowchart berhasil dihapus."})
}
