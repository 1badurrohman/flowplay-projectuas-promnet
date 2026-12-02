package middlewares

import (
	"net/http"
	"strings"

	"flowplay/backend/helpers"
	"flowplay/backend/structs"
	"flowplay/backend/database"
	"flowplay/backend/models"

	"github.com/gin-gonic/gin"
)

func AuthMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		header := c.GetHeader("Authorization")
		if !strings.HasPrefix(header, "Bearer ") {
			c.AbortWithStatusJSON(http.StatusUnauthorized, structs.ErrorResponse{Error: "Sesi tidak ditemukan."})
			return
		}
		userID, err := helpers.ParseToken(strings.TrimPrefix(header, "Bearer "))
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, structs.ErrorResponse{Error: "Sesi tidak valid atau sudah kedaluwarsa."})
			return
		}
		var u models.User
	if err := database.DB.Select("id_user", "role").First(&u, userID).Error; err != nil {
	c.AbortWithStatusJSON(http.StatusUnauthorized, structs.ErrorResponse{Error: "Akun tidak ditemukan."})
	return
	}
	c.Set("userID", userID)
	c.Set("role", u.Role)
		c.Next()
	}
}
