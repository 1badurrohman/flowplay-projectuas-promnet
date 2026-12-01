package services

import (
	"strconv"
	"time"

	"flowplay/backend/models"
	"flowplay/backend/structs"

	"gorm.io/gorm"
)

// BuildProgress menyusun ringkasan progres pengguna dari tabel user, progress,
// achievement, dan user_achievement. Frontend hanya menampilkan hasil ini.
func BuildProgress(db *gorm.DB, userID uint) (structs.ProgressResponse, error) {
	var user models.User
	if err := db.First(&user, userID).Error; err != nil {
		return structs.ProgressResponse{}, err
	}

	var rows []models.Progress
	if err := db.Where("id_user = ? AND status = ?", userID, models.StatusSelesai).Find(&rows).Error; err != nil {
		return structs.ProgressResponse{}, err
	}

	materiIDs := []uint{}
	challengeIDs := []string{}
	resp := structs.ProgressResponse{
		CompletedTopicIDs:     []string{},
		CompletedChallengeIDs: []string{},
	}
	for _, r := range rows {
		switch r.Jenis {
		case models.ProgressMateri:
			if r.IDMateri != nil {
				materiIDs = append(materiIDs, *r.IDMateri)
			}
		case models.ProgressFlowchart:
			if r.IDSoal != nil {
				challengeIDs = append(challengeIDs, strconv.FormatUint(uint64(*r.IDSoal), 10))
			}
		case models.ProgressEvaluasi:
			resp.HasQuizDone = true
			resp.Score = r.Score
		}
	}

	if len(materiIDs) > 0 {
		var materi []models.Materi
		if err := db.Select("id_materi", "kode").Where("id_materi IN ?", materiIDs).Order("bab asc, urutan asc").Find(&materi).Error; err != nil {
			return structs.ProgressResponse{}, err
		}
		for _, m := range materi {
			resp.CompletedTopicIDs = append(resp.CompletedTopicIDs, m.Kode)
		}
	}
	resp.CompletedChallengeIDs = challengeIDs
	resp.HasChallengeDone = len(challengeIDs) > 0
	resp.CompletedLessons = len(resp.CompletedTopicIDs)

	lvl := LevelForXP(user.XP)
	resp.XP = user.XP
	resp.Level = lvl.Level
	resp.LevelName = lvl.Name

	var achievements []models.Achievement
	if err := db.Order("urutan asc, id_achievement asc").Find(&achievements).Error; err != nil {
		return structs.ProgressResponse{}, err
	}
	var earned []models.UserAchievement
	if err := db.Where("id_user = ?", userID).Find(&earned).Error; err != nil {
		return structs.ProgressResponse{}, err
	}
	earnedAt := map[uint]time.Time{}
	for _, e := range earned {
		earnedAt[e.IDAchievement] = e.TanggalDiperoleh
	}

	resp.Badges = make([]structs.BadgeResponse, 0, len(achievements))
	for _, a := range achievements {
		badge := structs.BadgeResponse{Key: a.Kode, Title: a.Nama, Desc: a.Deskripsi, Icon: a.Ikon, Color: a.Warna}
		if t, ok := earnedAt[a.IDAchievement]; ok {
			badge.Active = true
			badge.EarnedAt = t.Format(time.RFC3339)
		}
		resp.Badges = append(resp.Badges, badge)
	}
	return resp, nil
}
