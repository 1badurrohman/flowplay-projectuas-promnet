package controllers

import (
	"net/http"
	"strings"

	"flowplay/backend/database"
	"flowplay/backend/helpers"
	"flowplay/backend/models"
	"flowplay/backend/structs"

	"github.com/gin-gonic/gin"
)

type resetPasswordRequest struct {
	Username    string `json:"username"`
	Email       string `json:"email"`
	NewPassword string `json:"newPassword"`
}

// ResetPassword mengganti password untuk pengguna yang lupa password.
// Identitas diverifikasi dengan mencocokkan username DAN email yang terdaftar
// pada akun yang sama, sehingga tidak membutuhkan server email (SMTP).
func ResetPassword(c *gin.Context) {
	var req resetPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusUnprocessableEntity, structs.ErrorResponse{Error: "Data reset password tidak valid."})
		return
	}

	username := strings.ToLower(strings.TrimSpace(req.Username))
	email := strings.ToLower(strings.TrimSpace(req.Email))
	if username == "" || email == "" {
		c.JSON(http.StatusUnprocessableEntity, structs.ErrorResponse{Error: "Username dan email wajib diisi."})
		return
	}
	if len(req.NewPassword) < 8 || len(req.NewPassword) > 72 {
		c.JSON(http.StatusUnprocessableEntity, structs.ErrorResponse{Error: "Password baru harus 8–72 karakter."})
		return
	}

	var user models.User
	if err := database.DB.Where("username = ? AND email = ?", username, email).First(&user).Error; err != nil {
		c.JSON(http.StatusNotFound, structs.ErrorResponse{Error: "Username dan email tidak cocok dengan akun mana pun."})
		return
	}

	hashed, err := helpers.HashPassword(req.NewPassword)
	if err != nil {
		c.JSON(http.StatusInternalServerError, structs.ErrorResponse{Error: "Password gagal diproses."})
		return
	}
	// Update hanya kolom password agar kolom lain (XP, avatar, dll.) tidak tersentuh.
	if err := database.DB.Model(&models.User{}).Where("id_user = ?", user.ID).Update("password", hashed).Error; err != nil {
		c.JSON(http.StatusInternalServerError, structs.ErrorResponse{Error: "Password gagal disimpan."})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Password berhasil diganti. Silakan masuk dengan password baru."})
}
