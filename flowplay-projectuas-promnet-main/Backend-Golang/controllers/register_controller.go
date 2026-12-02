package controllers

import (
	"net/http"
	"net/mail"
	"os"
	"strings"

	"flowplay/backend/database"
	"flowplay/backend/helpers"
	"flowplay/backend/models"
	"flowplay/backend/structs"

	"github.com/gin-gonic/gin"
	"golang.org/x/crypto/bcrypt"
)

type RegisterRequest struct {
	FullName string `json:"fullName"`
	Email    string `json:"email"`
	Username string `json:"username"`
	Password string `json:"password"`
	Role     string `json:"role"`
	KodeGuru string `json:"kodeGuru"`
}

func Register(c *gin.Context) {
	var req RegisterRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusUnprocessableEntity, structs.ErrorResponse{
			Error: "Gagal membaca JSON: " + err.Error(),
		})
		return
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))
	username := strings.ToLower(strings.TrimSpace(req.Username))
	fullName := strings.TrimSpace(req.FullName)

	if username == "" {
		c.JSON(http.StatusUnprocessableEntity, structs.ErrorResponse{Error: "Username wajib diisi."})
		return
	}
	if email == "" {
		c.JSON(http.StatusUnprocessableEntity, structs.ErrorResponse{Error: "Email kosong atau tidak terbaca dari frontend."})
		return
	}
	if req.Password == "" || len(req.Password) < 8 {
		c.JSON(http.StatusUnprocessableEntity, structs.ErrorResponse{Error: "Password minimal 8 karakter."})
		return
	}

	// Validasi Format Email
	if _, err := mail.ParseAddress(email); err != nil || !strings.Contains(email, ".") {
		c.JSON(http.StatusUnprocessableEntity, structs.ErrorResponse{
			Error: "Format email tidak valid.",
		})
		return
	}

	// Cek duplikasi database
	var existingUser models.User
	if err := database.DB.Where("email = ? OR username = ?", email, username).First(&existingUser).Error; err == nil {
		c.JSON(http.StatusConflict, structs.ErrorResponse{Error: "Email atau username sudah terdaftar."})
		return
	}

	role := "siswa"
	if strings.ToLower(req.Role) == "guru" {
	guruCode := os.Getenv("GURU_CODE")
	if guruCode == "" {
		guruCode = "GURUFLOWPLAY123"
	}
	if req.KodeGuru != guruCode {
		c.JSON(http.StatusForbidden, structs.ErrorResponse{Error: "Kode rahasia guru salah."})
		return
	}
	role = "guru"
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, structs.ErrorResponse{Error: "Gagal memproses password."})
		return
	}

	user := models.User{
	FullName: fullName,
	Username: username,
	Email:    email,
	Password: string(hashedPassword),
	Role:     role,
	}

	if err := database.DB.Create(&user).Error; err != nil {
		if helpers.IsDuplicateEntry(err) {
			c.JSON(http.StatusConflict, structs.ErrorResponse{Error: "Email atau username sudah terdaftar."})
			return
		}
		c.JSON(http.StatusInternalServerError, structs.ErrorResponse{Error: "Gagal mendaftarkan akun."})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "Pendaftaran berhasil!",
	})
}
