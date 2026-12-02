package controllers

import (
	"net/http"
	"net/mail"
	"strings"

	"golang.org/x/crypto/bcrypt"

	"flowplay/backend/database"
	"flowplay/backend/models"
	"flowplay/backend/services"
	"flowplay/backend/structs"

	"github.com/gin-gonic/gin"
)

// GetMe untuk mengambil data profil user yang sedang login
func GetMe(c *gin.Context) {
	userId, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, structs.ErrorResponse{Error: "Unauthorized"})
		return
	}

	var user models.User
	if err := database.DB.First(&user, userId).Error; err != nil {
		c.JSON(http.StatusNotFound, structs.ErrorResponse{Error: "User tidak ditemukan."})
		return
	}
	progress, err := services.BuildProgress(database.DB, user.ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, structs.ErrorResponse{Error: "Progres gagal dimuat."})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"user":     toUserResponse(user),
		"role":     user.Role,
		"progress": progress,
	})
}

// UpdateProfile untuk memperbarui profil user
func UpdateProfile(c *gin.Context) {
	userID, _ := c.Get("userID")
	var req structs.UpdateProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusUnprocessableEntity, structs.ErrorResponse{Error: "Data profil tidak valid."})
		return
	}

	var user models.User
	if err := database.DB.First(&user, userID).Error; err != nil {
		c.JSON(http.StatusNotFound, structs.ErrorResponse{Error: "User tidak ditemukan."})
		return
	}

	if req.FullName != nil {
		value := strings.TrimSpace(*req.FullName)
		if value == "" || len(value) > 120 {
			c.JSON(http.StatusUnprocessableEntity, structs.ErrorResponse{Error: "Nama wajib diisi (maksimal 120 karakter)."})
			return
		}
		user.FullName = value
	}
	if req.Email != nil {
		value := strings.ToLower(strings.TrimSpace(*req.Email))
		if _, err := mail.ParseAddress(value); err != nil || !strings.Contains(value, ".") {
			c.JSON(http.StatusUnprocessableEntity, structs.ErrorResponse{Error: "Format email tidak valid."})
			return
		}
		var count int64
		database.DB.Model(&models.User{}).Where("email = ? AND id <> ?", value, user.ID).Count(&count)
		if count > 0 {
			c.JSON(http.StatusConflict, structs.ErrorResponse{Error: "Email sudah digunakan akun lain."})
			return
		}
		user.Email = value
	}
	if req.Username != nil {
		value := strings.ToLower(strings.TrimSpace(*req.Username))
		if len(value) < 3 || len(value) > 40 {
			c.JSON(http.StatusUnprocessableEntity, structs.ErrorResponse{Error: "Username harus 3–40 karakter."})
			return
		}
		var count int64
		database.DB.Model(&models.User{}).Where("username = ? AND id <> ?", value, user.ID).Count(&count)
		if count > 0 {
			c.JSON(http.StatusConflict, structs.ErrorResponse{Error: "Username sudah digunakan akun lain."})
			return
		}
		user.Username = value
	}
	if req.Password != "" {
		if len(req.Password) < 8 || len(req.Password) > 72 {
			c.JSON(http.StatusUnprocessableEntity, structs.ErrorResponse{Error: "Password baru harus 8–72 karakter."})
			return
		}
		hashed, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
		if err != nil {
			c.JSON(http.StatusInternalServerError, structs.ErrorResponse{Error: "Password gagal diperbarui."})
			return
		}
		user.Password = string(hashed)
	}
	if req.Bio != nil {
		if len(*req.Bio) > 500 {
			c.JSON(http.StatusUnprocessableEntity, structs.ErrorResponse{Error: "Bio maksimal 500 karakter."})
			return
		}
		user.Bio = strings.TrimSpace(*req.Bio)
	}
	if req.Avatar != nil {
		if len(*req.Avatar) > 5_500_000 {
			c.JSON(http.StatusRequestEntityTooLarge, structs.ErrorResponse{Error: "Ukuran foto terlalu besar. Pilih foto di bawah 4 MB."})
			return
		}
		user.Avatar = *req.Avatar
	}

	if err := database.DB.Save(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, structs.ErrorResponse{Error: "Profil gagal disimpan."})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Profil berhasil diperbarui.", "user": toUserResponse(user)})
}

// Helper untuk format respons User
func toUserResponse(user models.User) structs.UserResponse {
	return structs.UserResponse{
		ID:       user.ID,
		FullName: user.FullName,
		Username: user.Username,
		Email:    user.Email,
		Bio:      user.Bio,
		Avatar:   user.Avatar,
	}
}
