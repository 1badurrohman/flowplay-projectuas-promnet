package main

import (
	"net"
	"net/url"
	"strings"

	"flowplay/backend/config"
	"flowplay/backend/database"
	"flowplay/backend/routes"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

// allowedOrigin mengizinkan akses dari localhost dan jaringan lokal (alamat IP privat
// seperti 192.168.x.x), sehingga website bisa dibuka dari HP yang satu Wi-Fi dengan laptop.
// Untuk domain publik, isi CORS_ORIGIN di .env dengan alamat lengkap frontend.
func allowedOrigin(origin string) bool {
	if extra := config.GetEnv("CORS_ORIGIN", ""); extra != "" && strings.TrimRight(extra, "/") == origin {
		return true
	}
	u, err := url.Parse(origin)
	if err != nil || (u.Scheme != "http" && u.Scheme != "https") {
		return false
	}
	host := u.Hostname()
	if host == "localhost" || strings.HasSuffix(host, ".local") {
		return true
	}
	ip := net.ParseIP(host)
	return ip != nil && (ip.IsLoopback() || ip.IsPrivate())
}

func main() {
	config.LoadEnv()
	// InitDB membuat/migrasi 6 tabel sesuai ERD proposal, lalu mengisi data bawaan
	// (materi, kuis subbab, evaluasi, latihan flowchart, achievement) bila tabelnya kosong.
	database.InitDB()

	r := gin.Default()
	r.Use(cors.New(cors.Config{
		AllowOriginFunc:  allowedOrigin,
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		AllowCredentials: true,
	}))
	routes.SetupRouter(r)
	r.Run(":8080")
}
