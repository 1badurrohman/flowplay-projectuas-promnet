package controllers

import (
	"net/http"

	"flowplay/backend/database"
	"flowplay/backend/models"
	"flowplay/backend/structs"

	"github.com/gin-gonic/gin"
)

// Leaderboard menampilkan peringkat siswa berdasarkan total XP.
// Hanya data publik yang dikirim (tanpa email dan bio).
func Leaderboard(c *gin.Context) {
	var users []models.User
	if err := database.DB.Where("role = ?", "siswa").Order("xp desc, id_user asc").Limit(100).Find(&users).Error; err != nil {
		fail(c, http.StatusInternalServerError, "Gagal memuat leaderboard.")
		return
	}
	out := make([]structs.RankResponse, 0, len(users))
	for _, u := range users {
		out = append(out, structs.RankResponse{
			ID: u.ID, FullName: u.FullName, Username: u.Username, Avatar: u.Avatar, XP: u.XP, Level: u.Level,
		})
	}
	c.JSON(http.StatusOK, gin.H{"leaderboard": out})
}
