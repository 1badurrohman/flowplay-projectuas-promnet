package controllers

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"math"
	mrand "math/rand"
	"net/http"
	"strconv"
	"strings"
	"time"

	"flowplay/backend/database"
	"flowplay/backend/services"
	"flowplay/backend/structs"

	"github.com/gin-gonic/gin"
)

func currentUserID(c *gin.Context) uint {
	v, _ := c.Get("userID")
	id, _ := v.(uint)
	return id
}

func parseID(c *gin.Context) (uint, bool) {
	id, err := strconv.ParseUint(c.Param("id"), 10, 64)
	if err != nil || id == 0 {
		c.JSON(http.StatusBadRequest, structs.ErrorResponse{Error: "ID tidak valid."})
		return 0, false
	}
	return uint(id), true
}

func decodeStrings(raw string) []string {
	out := []string{}
	if strings.TrimSpace(raw) != "" {
		_ = json.Unmarshal([]byte(raw), &out)
	}
	if out == nil {
		out = []string{}
	}
	return out
}

func encodeJSON(v interface{}) string {
	b, err := json.Marshal(v)
	if err != nil {
		return "[]"
	}
	return string(b)
}

func idString(id uint) string { return strconv.FormatUint(uint64(id), 10) }

func newStepID() string {
	b := make([]byte, 6)
	if _, err := rand.Read(b); err != nil {
		return strconv.FormatInt(time.Now().UnixNano(), 36)
	}
	return hex.EncodeToString(b)
}

func newRand() *mrand.Rand { return mrand.New(mrand.NewSource(time.Now().UnixNano())) }

func sameStrings(a, b []string) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		if a[i] != b[i] {
			return false
		}
	}
	return true
}

// shuffleStrings mengacak daftar string dan memastikan hasilnya berbeda dari aslinya.
func shuffleStrings(src []string) []string {
	out := append([]string{}, src...)
	if len(out) < 2 {
		return out
	}
	r := newRand()
	for attempt := 0; attempt < 10; attempt++ {
		r.Shuffle(len(out), func(i, j int) { out[i], out[j] = out[j], out[i] })
		if !sameStrings(out, src) {
			break
		}
	}
	return out
}

func roundScore(correct, total int) int {
	if total == 0 {
		return 0
	}
	return int(math.Round(float64(correct) * 100 / float64(total)))
}

// respondWithProgress mengirim respons sukses beserta progres terbaru dari database.
func respondWithProgress(c *gin.Context, status int, body gin.H, userID uint) {
	progress, err := services.BuildProgress(database.DB, userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, structs.ErrorResponse{Error: "Progres gagal dimuat."})
		return
	}
	body["progress"] = progress
	c.JSON(status, body)
}

func fail(c *gin.Context, status int, message string) {
	c.JSON(status, structs.ErrorResponse{Error: message})
}
