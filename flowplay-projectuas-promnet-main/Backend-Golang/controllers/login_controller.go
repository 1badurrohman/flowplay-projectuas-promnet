package controllers

import (
	"net/http"
	"strings"

	"flowplay/backend/database"
	"flowplay/backend/helpers"
	"flowplay/backend/models"
	"flowplay/backend/services"
	"flowplay/backend/structs"

	"github.com/gin-gonic/gin"
)

func Login(c *gin.Context) {
	var request structs.LoginRequest
	if err := c.ShouldBindJSON(&request); err != nil {
		c.JSON(http.StatusUnprocessableEntity, structs.ErrorResponse{Error: "Username dan password wajib diisi."})
		return
	}
	var user models.User
	err := database.DB.Where("username = ?", strings.ToLower(strings.TrimSpace(request.Username))).First(&user).Error
	if err != nil || helpers.ComparePassword(user.Password, request.Password) != nil {
		c.JSON(http.StatusUnauthorized, structs.ErrorResponse{Error: "Username atau password salah."})
		return
	}
	token, err := helpers.GenerateToken(user.ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, structs.ErrorResponse{Error: "Gagal membuat sesi."})
		return
	}
	progress, err := services.BuildProgress(database.DB, user.ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, structs.ErrorResponse{Error: "Progres gagal dimuat."})
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"token":    token,
		"role":     user.Role,
		"user":     toUserResponse(user),
		"progress": progress,
	})

}
