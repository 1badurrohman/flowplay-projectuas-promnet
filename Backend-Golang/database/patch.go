package database

import (
	_ "embed"
	"encoding/json"
	"log"
	"strconv"

	"flowplay/backend/models"

	"gorm.io/gorm"
)

// patch_v1.json berisi perbaikan isi materi, kuis subbab, dan studi kasus flowchart untuk
// database yang sudah terlanjur berisi data bawaan lama.
//
// Aturan keamanan: sebuah baris hanya diubah bila isinya MASIH SAMA PERSIS dengan data
// bawaan lama. Baris yang sudah diedit guru/admin lewat dashboard tidak pernah ditimpa,
// dan menjalankan patch berulang kali tidak berefek apa pun (idempotent).
//
//go:embed seed/patch_v1.json
var patchV1JSON []byte

type patchMateriField struct {
	Kode    string   `json:"kode"`
	Field   string   `json:"field"`
	OldText string   `json:"oldText"`
	NewText string   `json:"newText"`
	OldList []string `json:"oldList"`
	NewList []string `json:"newList"`
}

type patchSoalMateri struct {
	Kode          string   `json:"kode"`
	PertanyaanLama string  `json:"pertanyaanLama"`
	Baru          seedSoal `json:"baru"`
}

type patchFlowchart struct {
	PertanyaanLama string        `json:"pertanyaanLama"`
	LangkahLama    []string      `json:"langkahLama"`
	PertanyaanBaru string        `json:"pertanyaanBaru"`
	LangkahBaru    []seedLangkah `json:"langkahBaru"`
}

type patchFile struct {
	Materi     []patchMateriField `json:"materi"`
	SoalMateri []patchSoalMateri  `json:"soalMateri"`
	Flowchart  []patchFlowchart   `json:"flowchart"`
}

func listsEqual(a, b []string) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		if a[i] != b[i] {
			return false
		}
	}
	return true
}

func decodeJSONList(raw string) []string {
	out := []string{}
	_ = json.Unmarshal([]byte(raw), &out)
	return out
}

// PatchKonten menerapkan perbaikan konten bawaan pada database yang sudah ada.
func PatchKonten() error {
	var p patchFile
	if err := json.Unmarshal(patchV1JSON, &p); err != nil {
		return err
	}

	return DB.Transaction(func(tx *gorm.DB) error {
		changed := 0

		// 1. Isi materi (teks dan daftar)
		for _, f := range p.Materi {
			var m models.Materi
			res := tx.Where("kode = ?", f.Kode).Limit(1).Find(&m)
			if res.Error != nil {
				return res.Error
			}
			if res.RowsAffected == 0 {
				continue
			}
			switch f.Field {
			case "isi", "tugas", "contoh":
				current := map[string]string{"isi": m.Isi, "tugas": m.Tugas, "contoh": m.Contoh}[f.Field]
				if current != f.OldText {
					continue
				}
				if err := tx.Model(&m).Update(f.Field, f.NewText).Error; err != nil {
					return err
				}
				changed++
			case "poin", "langkah", "gambar":
				raw := map[string]string{"poin": m.Poin, "langkah": m.Langkah, "gambar": m.Gambar}[f.Field]
				if !listsEqual(decodeJSONList(raw), f.OldList) {
					continue
				}
				if err := tx.Model(&m).Update(f.Field, toJSON(f.NewList)).Error; err != nil {
					return err
				}
				changed++
			}
		}

		// 2. Kuis subbab
		for _, s := range p.SoalMateri {
			var m models.Materi
			res := tx.Select("id_materi").Where("kode = ?", s.Kode).Limit(1).Find(&m)
			if res.Error != nil {
				return res.Error
			}
			if res.RowsAffected == 0 {
				continue
			}
			var rows []models.Soal
			if err := tx.Where("id_materi = ? AND jenis_soal = ?", m.IDMateri, models.SoalPilihanGanda).Find(&rows).Error; err != nil {
				return err
			}
			for i := range rows {
				if rows[i].Pertanyaan != s.PertanyaanLama {
					continue
				}
				err := tx.Model(&rows[i]).Updates(map[string]interface{}{
					"pertanyaan":    s.Baru.Pertanyaan,
					"opsi":          toJSON(s.Baru.Opsi),
					"jawaban_benar": strconv.Itoa(s.Baru.Jawaban),
					"penjelasan":    s.Baru.Penjelasan,
				}).Error
				if err != nil {
					return err
				}
				changed++
			}
		}

		// 3. Studi kasus susun flowchart (dikenali dari judul lama + teks langkah lama)
		for _, f := range p.Flowchart {
			var rows []models.Soal
			if err := tx.Where("jenis_soal = ? AND pertanyaan = ?", models.SoalFlowchart, f.PertanyaanLama).Find(&rows).Error; err != nil {
				return err
			}
			for i := range rows {
				var steps []seedLangkah
				_ = json.Unmarshal([]byte(rows[i].JawabanBenar), &steps)
				texts := make([]string, 0, len(steps))
				for _, st := range steps {
					texts = append(texts, st.Text)
				}
				if !listsEqual(texts, f.LangkahLama) {
					continue
				}
				baru := make([]seedLangkah, len(f.LangkahBaru))
				for k, st := range f.LangkahBaru {
					baru[k] = seedLangkah{ID: randomID(), Text: st.Text, Shape: st.Shape}
				}
				err := tx.Model(&rows[i]).Updates(map[string]interface{}{
					"pertanyaan":    f.PertanyaanBaru,
					"jawaban_benar": toJSON(baru),
				}).Error
				if err != nil {
					return err
				}
				changed++
			}
		}

		if changed > 0 {
			log.Printf("Patch konten: %d bagian materi/soal diperbarui", changed)
		}
		return nil
	})
}
