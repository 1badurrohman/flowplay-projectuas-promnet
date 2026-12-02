package structs

type RegisterRequest struct {
	FullName string `json:"fullName"`
	Username string `json:"username" binding:"required,min=3,max=40"`
	Email    string `json:"email"` // <-- Diubah (hapus binding required agar tidak error di binder Gin)
	Password string `json:"password" binding:"required,min=8,max=72"`
}

type LoginRequest struct {
	Username string `json:"username" binding:"required"`
	Password string `json:"password" binding:"required"`
}

type UpdateProfileRequest struct {
	FullName *string `json:"fullName"`
	Email    *string `json:"email"`
	Username *string `json:"username"`
	Password string  `json:"password"`
	Bio      *string `json:"bio"`
	Avatar   *string `json:"avatar"`
}

type UserResponse struct {
	ID       uint   `json:"id"`
	FullName string `json:"fullName"`
	Username string `json:"username"`
	Email    string `json:"email"`
	Bio      string `json:"bio"`
	Avatar   string `json:"avatar"`
}
