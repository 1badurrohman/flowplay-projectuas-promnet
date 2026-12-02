package structs

// BadgeResponse adalah satu badge beserta status perolehannya untuk pengguna tertentu.
type BadgeResponse struct {
	Key      string `json:"key"`
	Title    string `json:"title"`
	Desc     string `json:"desc"`
	Icon     string `json:"icon"`
	Color    string `json:"color"`
	Active   bool   `json:"active"`
	EarnedAt string `json:"earnedAt,omitempty"`
}

// ProgressResponse dihitung sepenuhnya oleh backend dari tabel user dan progress.
type ProgressResponse struct {
	XP                    int             `json:"xp"`
	Level                 int             `json:"level"`
	LevelName             string          `json:"levelName"`
	Score                 int             `json:"score"`
	CompletedLessons      int             `json:"completedLessons"`
	HasChallengeDone      bool            `json:"hasChallengeDone"`
	HasQuizDone           bool            `json:"hasQuizDone"`
	CompletedTopicIDs     []string        `json:"completedTopicIds"`
	CompletedChallengeIDs []string        `json:"completedChallengeIds"`
	Badges                []BadgeResponse `json:"badges"`
}

// RankResponse hanya memuat data publik untuk papan peringkat (tanpa email).
type RankResponse struct {
	ID       uint   `json:"id"`
	FullName string `json:"fullName"`
	Username string `json:"username"`
	Avatar   string `json:"avatar"`
	XP       int    `json:"xp"`
	Level    int    `json:"level"`
}
