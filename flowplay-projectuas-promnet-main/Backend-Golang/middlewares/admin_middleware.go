package middlewares

import (
	"net/http"
	"github.com/gin-gonic/gin"
)

func AdminOnly() gin.HandlerFunc {
	return func(c *gin.Context) {
		// Ambil role dari context (yang sudah diset oleh AuthMiddleware)
		role, exists := c.Get("role") 
		
		if !exists || (role != "guru" && role != "admin") {
			c.JSON(http.StatusForbidden, gin.H{"error": "Akses ditolak. Hanya untuk Guru/Admin."})
			c.Abort()
			return
		}
		c.Next()
	}
}