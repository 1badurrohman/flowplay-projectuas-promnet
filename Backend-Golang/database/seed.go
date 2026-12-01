package database

import (
	"crypto/rand"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"log"
	"strconv"

	"flowplay/backend/models"
	"flowplay/backend/services"

	"gorm.io/gorm"
)

// File seed berisi isi bawaan aplikasi (materi, kuis subbab, evaluasi, latihan flowchart).
// Seed hanya dijalankan ketika tabel yang bersangkutan masih kosong, sehingga perubahan
// yang dilakukan guru/admin lewat dashboard tidak pernah tertimpa.
//
//go:embed seed/materi.json
var seedMateriJSON []byte

//go:embed seed/flowchart.json
var seedFlowchartJSON []byte

//go:embed seed/evaluasi.json
var seedEvaluasiJSON []byte

type seedSoal struct {
	Pertanyaan string   `json:"pertanyaan"`
	Opsi       []string `json:"opsi"`
	Jawaban    int      `json:"jawaban"`
	Penjelasan string   `json:"penjelasan"`
}

type seedKelompok struct {
	Title string   `json:"title"`
	Items []string `json:"items"`
}

type seedMateri struct {
	Kode         string         `json:"kode"`
	Bab          string         `json:"bab"`
	BabJudul     string         `json:"babJudul"`
	BabDeskripsi string         `json:"babDeskripsi"`
	Urutan       int            `json:"urutan"`
	Judul        string         `json:"judul"`
	Ringkasan    string         `json:"ringkasan"`
	Isi          string         `json:"isi"`
	Poin         []string       `json:"poin"`
	KelompokPoin []seedKelompok `json:"kelompokPoin"`
	Contoh       string         `json:"contoh"`
	Tugas        string         `json:"tugas"`
	Langkah      []string       `json:"langkah"`
	Gambar       []string       `json:"gambar"`
	Soal         []seedSoal     `json:"soal"`
}

type seedLangkah struct {
	ID    string `json:"id"`
	Text  string `json:"text"`
	Shape string `json:"shape"`
}

type seedFlowchart struct {
	Kategori         string        `json:"kategori"`
	KategoriJudul    string        `json:"kategoriJudul"`
	KategoriSubjudul string        `json:"kategoriSubjudul"`
	Judul            string        `json:"judul"`
	Tingkat          string        `json:"tingkat"`
	Langkah          []seedLangkah `json:"langkah"`
}

func toJSON(v interface{}) string {
	b, err := json.Marshal(v)
	if err != nil {
		return "[]"
	}
	return string(b)
}

func randomID() string {
	b := make([]byte, 6)
	if _, err := rand.Read(b); err != nil {
		return strconv.Itoa(len(b))
	}
	return hex.EncodeToString(b)
}

func SeedAll() error {
	if err := seedMateriData(); err != nil {
		return err
	}
	if err := seedFlowchartData(); err != nil {
		return err
	}
	if err := seedEvaluasiData(); err != nil {
		return err
	}
	if err := seedAchievementData(); err != nil {
		return err
	}
	// Perbaikan konten untuk database lama (tidak menimpa hasil edit guru/admin).
	return PatchKonten()
}

func seedMateriData() error {
	var count int64
	if err := DB.Model(&models.Materi{}).Count(&count).Error; err != nil || count > 0 {
		return err
	}
	var items []seedMateri
	if err := json.Unmarshal(seedMateriJSON, &items); err != nil {
		return err
	}
	return DB.Transaction(func(tx *gorm.DB) error {
		for _, it := range items {
			m := models.Materi{
				Kode: it.Kode, Bab: it.Bab, BabJudul: it.BabJudul, BabDeskripsi: it.BabDeskripsi,
				Urutan: it.Urutan, Judul: it.Judul, Ringkasan: it.Ringkasan, Isi: it.Isi,
				Poin: toJSON(it.Poin), KelompokPoin: toJSON(it.KelompokPoin),
				Contoh: it.Contoh, Tugas: it.Tugas, Langkah: toJSON(it.Langkah), Gambar: toJSON(it.Gambar),
			}
			if err := tx.Create(&m).Error; err != nil {
				return err
			}
			for i, s := range it.Soal {
				id := m.IDMateri
				row := models.Soal{
					IDMateri: &id, JenisSoal: models.SoalPilihanGanda, Pertanyaan: s.Pertanyaan,
					Opsi: toJSON(s.Opsi), JawabanBenar: strconv.Itoa(s.Jawaban),
					Penjelasan: s.Penjelasan, Urutan: i + 1,
				}
				if err := tx.Create(&row).Error; err != nil {
					return err
				}
			}
		}
		log.Println("Seed: materi dan kuis subbab dimasukkan")
		return nil
	})
}

func seedFlowchartData() error {
	var count int64
	if err := DB.Model(&models.Soal{}).Where("jenis_soal = ?", models.SoalFlowchart).Count(&count).Error; err != nil || count > 0 {
		return err
	}
	var items []seedFlowchart
	if err := json.Unmarshal(seedFlowchartJSON, &items); err != nil {
		return err
	}
	return DB.Transaction(func(tx *gorm.DB) error {
		for i, it := range items {
			for k := range it.Langkah {
				it.Langkah[k].ID = randomID()
			}
			row := models.Soal{
				JenisSoal: models.SoalFlowchart, Pertanyaan: it.Judul, JawabanBenar: toJSON(it.Langkah),
				Kategori: it.Kategori, KategoriJudul: it.KategoriJudul, KategoriSubjudul: it.KategoriSubjudul,
				Tingkat: it.Tingkat, Urutan: i + 1,
			}
			if err := tx.Create(&row).Error; err != nil {
				return err
			}
		}
		log.Println("Seed: latihan susun flowchart dimasukkan")
		return nil
	})
}

func seedEvaluasiData() error {
	var count int64
	if err := DB.Model(&models.Soal{}).Where("jenis_soal = ? AND id_materi IS NULL", models.SoalPilihanGanda).Count(&count).Error; err != nil || count > 0 {
		return err
	}
	var items []seedSoal
	if err := json.Unmarshal(seedEvaluasiJSON, &items); err != nil {
		return err
	}
	return DB.Transaction(func(tx *gorm.DB) error {
		for i, s := range items {
			row := models.Soal{
				JenisSoal: models.SoalPilihanGanda, Pertanyaan: s.Pertanyaan, Opsi: toJSON(s.Opsi),
				JawabanBenar: strconv.Itoa(s.Jawaban), Penjelasan: s.Penjelasan, Urutan: i + 1,
			}
			if err := tx.Create(&row).Error; err != nil {
				return err
			}
		}
		log.Println("Seed: soal evaluasi akhir dimasukkan")
		return nil
	})
}

func seedAchievementData() error {
	var count int64
	if err := DB.Model(&models.Achievement{}).Count(&count).Error; err != nil || count > 0 {
		return err
	}
	return DB.Transaction(func(tx *gorm.DB) error {
		base := []models.Achievement{
			{Kode: "quiz-master", Nama: "Quiz Master", Deskripsi: "Menyelesaikan evaluasi akhir.", Kriteria: "evaluasi_selesai", Ikon: "star", Warna: "bg-amber-100 text-amber-600"},
			{Kode: "perfect-score", Nama: "Perfect Score", Deskripsi: "Meraih nilai sempurna 100 pada evaluasi akhir.", Kriteria: "evaluasi_sempurna", Ikon: "trophy", Warna: "bg-sky-100 text-sky-600"},
			{Kode: "bab-01", Nama: "Ahli Algoritma", Deskripsi: "Menyelesaikan seluruh subbab pada Bab 1: Algoritma.", Kriteria: "bab_selesai", Parameter: "01", Ikon: "book", Warna: "bg-violet-100 text-violet-600"},
			{Kode: "bab-02", Nama: "Ahli Flowchart", Deskripsi: "Menyelesaikan seluruh subbab pada Bab 2: Flowchart.", Kriteria: "bab_selesai", Parameter: "02", Ikon: "flow", Warna: "bg-indigo-100 text-indigo-600"},
			{Kode: "master-logika", Nama: "Master Logika", Deskripsi: "Menyelesaikan semua subbab materi.", Kriteria: "semua_materi", Ikon: "medal", Warna: "bg-emerald-100 text-emerald-600"},
			{Kode: "top-ten", Nama: "Top Ten Leaderboard", Deskripsi: "Masuk 10 besar peringkat berdasarkan total XP.", Kriteria: "peringkat", Jumlah: 10, Ikon: "target", Warna: "bg-purple-100 text-purple-600"},
		}
		for i := range base {
			base[i].Urutan = i + 1
			if err := tx.Create(&base[i]).Error; err != nil {
				return err
			}
		}
		// Badge per kategori latihan flowchart mengikuti kategori yang ada di tabel soal.
		var kategori []models.Soal
		if err := tx.Select("kategori", "kategori_judul").
			Where("jenis_soal = ?", models.SoalFlowchart).
			Group("kategori, kategori_judul").Order("MIN(urutan) asc").Find(&kategori).Error; err != nil {
			return err
		}
		for _, k := range kategori {
			if err := services.EnsureKategoriAchievements(tx, k.Kategori, k.KategoriJudul); err != nil {
				return err
			}
		}
		log.Println("Seed: achievement dimasukkan")
		return nil
	})
}
