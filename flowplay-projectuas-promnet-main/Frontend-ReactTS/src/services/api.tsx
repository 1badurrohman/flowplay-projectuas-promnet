import axios from "axios";
import type { Topic } from "../components/MateriContent";

// ---------------------------------------------------------------------------
// Tipe data. Semua nilai XP, level, badge, dan hasil pemeriksaan berasal dari backend.
// ---------------------------------------------------------------------------
export type BadgeItem = {
  key: string; title: string; desc: string; icon: string; color: string; active: boolean; earnedAt?: string;
};

export type UserProgress = {
  xp: number;
  level: number;
  levelName: string;
  score: number;
  completedLessons: number;
  hasChallengeDone: boolean;
  hasQuizDone: boolean;
  completedTopicIds: string[];
  completedChallengeIds: string[];
  badges: BadgeItem[];
};

export type UserProfile = {
  id: number;
  fullName: string;
  username: string;
  email: string;
  bio: string;
  avatar: string;
};

export type RankItem = { id: number; fullName: string; username: string; avatar: string; xp: number; level: number };

export type FlowShape = "terminator" | "process" | "decision" | "data";
export type Difficulty = "Easy" | "Medium" | "Hard";
export type FlowStep = { id: string; text: string; shape: FlowShape };

export type Challenge = {
  id: string;
  topicId: string;
  topicTitle: string;
  topicSubtitle: string;
  title: string;
  difficulty: Difficulty;
  caseNumber: number;
  completed: boolean;
  steps: FlowStep[];
};

export type ChallengeCheckResult = {
  correct: boolean;
  positions?: boolean[];
  xpDelta?: number;
  solution?: FlowStep[];
  newBadges?: string[];
  progress?: UserProgress;
};

export type EvaluasiQuestion = { id: number; q: string; options: string[] };
export type EvaluasiReview = { id: number; q: string; options: string[]; correct: number; explanation: string };
export type EvaluasiAttempt = { score: number; completed: boolean; answers: Record<string, number>; review: EvaluasiReview[] };
export type EvaluasiSubmitResult = { attempt: EvaluasiAttempt; xpGain: number; newBadges: string[]; progress: UserProgress };

export type FlowchartAdminItem = {
  id: number;
  kategori: string;
  kategoriJudul: string;
  kategoriSubjudul: string;
  title: string;
  difficulty: Difficulty;
  order: number;
  steps: { text: string; shape: FlowShape }[];
};
export type FlowchartInput = Omit<FlowchartAdminItem, "id" | "order">;

export type QuizQuestionItem = {
  id: number;
  q: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correct: number;
  explanation: string;
};

type AuthResponse = { token: string; role: "siswa" | "guru" | "admin"; user: UserProfile; progress: UserProgress };

// Alamat API mengikuti host yang dipakai membuka website. Dibuka lewat http://192.168.1.5:5173
// (misalnya dari HP), API otomatis ke http://192.168.1.5:8080/api. VITE_API_URL yang menunjuk
// ke localhost diabaikan jika halaman dibuka dari perangkat lain, karena di HP "localhost"
// berarti HP itu sendiri.
const FALLBACK_API = `${window.location.protocol}//${window.location.hostname}:8080/api`;
const configuredApi = (import.meta.env.VITE_API_URL || "").trim();
const pointsToLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(configuredApi);
const openedFromLocalhost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
const API_URL = (configuredApi && !(pointsToLocalhost && !openedFromLocalhost) ? configuredApi : FALLBACK_API).replace(/\/$/, "");
const TOKEN_KEY = "flowplay_token";

const Api = axios.create({ baseURL: API_URL });
Api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Server tidak dapat memproses permintaan.");
  return body as T;
}

const post = <T,>(path: string, body: unknown) => request<T>(path, { method: "POST", body: JSON.stringify(body) });
const put = <T,>(path: string, body: unknown) => request<T>(path, { method: "PUT", body: JSON.stringify(body) });
const del = <T,>(path: string) => request<T>(path, { method: "DELETE" });

export const flowPlayApi = {
  register(fullName: string, email: string, username: string, password: string, role = "siswa", kodeGuru = "") {
    return post<{ message: string }>("/auth/register", { fullName, email, username, password, role, kodeGuru });
  },
  resetPassword(username: string, email: string, newPassword: string) {
    return post<{ message: string }>("/auth/reset-password", { username, email, newPassword });
  },
  async login(username: string, password: string) {
    const result = await post<AuthResponse>("/auth/login", { username, password });
    localStorage.setItem(TOKEN_KEY, result.token);
    localStorage.setItem("flowplay_user", JSON.stringify(result.user));
    return result;
  },
  getMe() {
    return request<{ user: UserProfile; role: AuthResponse["role"]; progress: UserProgress }>("/me");
  },
  updateProfile(profile: Partial<UserProfile> & { password?: string }) {
    return request<{ message: string; user: UserProfile }>("/profile", { method: "PATCH", body: JSON.stringify(profile) });
  },
  updateUsername(username: string) {
    return request<{ user: UserProfile }>("/profile", { method: "PATCH", body: JSON.stringify({ username }) });
  },
  async getLeaderboard() {
    const result = await request<{ leaderboard: RankItem[] }>("/leaderboard");
    return result.leaderboard;
  },
  hasSession() {
    return Boolean(localStorage.getItem(TOKEN_KEY));
  },

  // --- Latihan susun flowchart (diperiksa backend) ---
  async getChallenges() {
    const result = await request<{ challenges: Challenge[] }>("/challenges");
    return result.challenges;
  },
  checkChallenge(id: string, order: string[], preview = false) {
    return post<ChallengeCheckResult>(`/challenges/${id}/check`, { urutan: order, pratinjau: preview });
  },

  // --- Evaluasi akhir (dinilai backend) ---
  getEvaluasi() {
    return request<{ questions: EvaluasiQuestion[]; attempt: EvaluasiAttempt | null }>("/evaluasi");
  },
  submitEvaluasi(answers: Record<string, number>) {
    return post<EvaluasiSubmitResult>("/evaluasi", { answers });
  },
};

export default Api;

// --- Materi: isi, kuis subbab, dan latihan drag and drop ---
export const materiApi = {
  async getAll(): Promise<Topic[]> {
    return (await request<{ materi: Topic[] }>("/materi")).materi;
  },
  async getAllAdmin(): Promise<Topic[]> {
    return (await request<{ materi: Topic[] }>("/admin/materi")).materi;
  },
  checkAnswer(dbId: number, questionId: number, answer: number) {
    return post<{ correct: boolean; explanation?: string }>(`/materi/${dbId}/jawab`, { soalId: questionId, jawaban: answer });
  },
  async checkActivity(dbId: number, order: string[]) {
    return (await post<{ correct: boolean }>(`/materi/${dbId}/latihan`, { urutan: order })).correct;
  },
  complete(dbId: number, answers: Record<string, number>, order: string[]) {
    return post<{ xpGain: number; newBadges: string[]; progress: UserProgress }>(`/materi/${dbId}/selesai`, { jawaban: answers, urutan: order });
  },
  create(topic: Partial<Topic>) { return post<{ id: number }>("/admin/materi", topic); },
  update(dbId: number, topic: Partial<Topic>) { return put<{ message: string }>(`/admin/materi/${dbId}`, topic); },
  remove(dbId: number) { return del<{ message: string }>(`/admin/materi/${dbId}`); },
};

// --- Latihan flowchart (admin) ---
export const flowchartApi = {
  async getAll(): Promise<FlowchartAdminItem[]> {
    return (await request<{ challenges: FlowchartAdminItem[] }>("/admin/flowchart")).challenges;
  },
  create(data: FlowchartInput) { return post<{ id: number }>("/admin/flowchart", data); },
  update(id: number, data: FlowchartInput) { return put<{ message: string }>(`/admin/flowchart/${id}`, data); },
  remove(id: number) { return del<{ message: string }>(`/admin/flowchart/${id}`); },
};

// --- Evaluasi akhir (admin) ---
export const quizApi = {
  async getAll(): Promise<QuizQuestionItem[]> {
    return (await request<{ questions: QuizQuestionItem[] }>("/admin/evaluasi")).questions || [];
  },
  create(data: Omit<QuizQuestionItem, "id">) { return post<{ id: number }>("/admin/evaluasi", data); },
  update(id: number, data: Omit<QuizQuestionItem, "id">) { return put<{ message: string }>(`/admin/evaluasi/${id}`, data); },
  remove(id: number) { return del<{ message: string }>(`/admin/evaluasi/${id}`); },
};
