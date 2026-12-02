package routes

import (
	"flowplay/backend/controllers"
	"flowplay/backend/middlewares"

	"github.com/gin-gonic/gin"
)

func SetupRouter(r *gin.Engine) {
	api := r.Group("/api")
	{
		// --- Auth (publik) ---
		auth := api.Group("/auth")
		{
			auth.POST("/register", controllers.Register)
			auth.POST("/login", controllers.Login)
			auth.POST("/reset-password", controllers.ResetPassword)
		}

		// --- Butuh login (siswa, guru, admin) ---
		authenticated := api.Group("")
		authenticated.Use(middlewares.AuthMiddleware())
		{
			authenticated.GET("/me", controllers.GetMe)
			authenticated.PATCH("/profile", controllers.UpdateProfile)
			authenticated.GET("/leaderboard", controllers.Leaderboard)

			// Materi: isi, kuis subbab, dan latihan drag and drop. Pemeriksaan jawaban di backend.
			authenticated.GET("/materi", controllers.GetMateri)
			authenticated.POST("/materi/:id/jawab", controllers.JawabSoalMateri)
			authenticated.POST("/materi/:id/latihan", controllers.PeriksaLatihanMateri)
			authenticated.POST("/materi/:id/selesai", controllers.SelesaikanMateri)

			// Latihan susun flowchart.
			authenticated.GET("/challenges", controllers.GetChallenges)
			authenticated.POST("/challenges/:id/check", controllers.CheckChallenge)

			// Evaluasi akhir (sekali per akun).
			authenticated.GET("/evaluasi", controllers.GetEvaluasi)
			authenticated.POST("/evaluasi", controllers.SubmitEvaluasi)
		}

		// --- Guru / Admin ---
		admin := api.Group("/admin")
		admin.Use(middlewares.AuthMiddleware(), middlewares.AdminOnly())
		{
			admin.GET("/materi", controllers.GetMateriAdmin)
			admin.POST("/materi", controllers.CreateMateri)
			admin.PUT("/materi/:id", controllers.UpdateMateri)
			admin.DELETE("/materi/:id", controllers.DeleteMateri)

			admin.GET("/flowchart", controllers.GetFlowchartAdmin)
			admin.POST("/flowchart", controllers.CreateFlowchart)
			admin.PUT("/flowchart/:id", controllers.UpdateFlowchart)
			admin.DELETE("/flowchart/:id", controllers.DeleteFlowchart)

			admin.GET("/evaluasi", controllers.GetEvaluasiAdmin)
			admin.POST("/evaluasi", controllers.CreateEvaluasi)
			admin.PUT("/evaluasi/:id", controllers.UpdateEvaluasi)
			admin.DELETE("/evaluasi/:id", controllers.DeleteEvaluasi)
		}
	}
}
