import { MateriCatalog, MateriReader, buildChapters, type Chapter, type Topic } from "./components/MateriContent";
import { AdminKuis } from "./components/AdminKuis";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  flowPlayApi, materiApi,
  type Challenge as ChallengeData, type ChallengeCheckResult, type Difficulty, type EvaluasiAttempt,
  type EvaluasiQuestion, type FlowShape, type UserProgress,
} from "./services/api";

const NAMA_KELAS = "Pendidikan Ilmu Komputer 3B";

// --- TIPE DATA ---
type Screen =
  | "register" | "login" | "dashboard" | "admin-dashboard" | "admin-kuis"
  | "materi" | "materi-detail" | "latihan-hub" | "challenge" | "quiz"
  | "score" | "leaderboard" | "progress" | "profile" | "forgot-password";

type UserRole = "siswa" | "guru" | "admin";

type IconName =
  | "arrow" | "award" | "book" | "check" | "chevron" | "clock" | "close"
  | "home" | "lock" | "medal" | "play" | "profile" | "spark" | "star"
  | "target" | "trophy" | "game" | "flow";


// --- KOMPONEN DASAR (ICON, LOGO, BUTTON, FIELD) ---
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    arrow: <><path d="m15 18-6-6 6-6" /></>,
    award: <><circle cx="12" cy="8" r="5" /><path d="m8.5 12-1 9 4.5-2.5 4.5 2.5-1-9" /></>,
    book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    medal: <><circle cx="12" cy="15" r="6" /><path d="M8 3h8l-2 7h-4L8 3Z" /><path d="m12 12 1 2 2 .5-1.5 1.5.5 2-2-1-2 1 .5-2L9 14.5l2-.5 1-2Z" /></>,
    play: <path d="m9 7 8 5-8 5V7Z" />,
    profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    spark: <><path d="m12 3 1.4 4.6L18 9l-4.6 1.4L12 15l-1.4-4.6L6 9l4.6-1.4L12 3Z" /><path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z" /></>,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z" />,
    target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
    trophy: <><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 13v5M8 21h8M9 18h6" /></>,
    game: <><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M6 12h4m-2-2v4M15 11h.01M18 13h.01" /></>,
    flow: <><rect x="3" y="3" width="6" height="6" rx="1" /><rect x="15" y="15" width="6" height="6" rx="1" /><path d="M6 9v3a3 3 0 0 0 3 3h3" /></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="grid size-10 rotate-3 place-items-center rounded-xl bg-purple-500 text-white shadow-md"><Icon name="play" size={22} /></div>
      <div className="font-display text-2xl font-extrabold tracking-tight text-stone-900">Flow<span className="text-purple-500">Play</span></div>
    </div>
  );
}

function Button({ children, onClick, variant = "primary", className = "", type = "button", disabled = false }: { children: ReactNode; onClick?: () => void; variant?: "primary" | "dark" | "light" | "outline" | "ghost"; className?: string; type?: "button" | "submit"; disabled?: boolean }) {
  const styles = {
    primary: "bg-purple-500 text-white shadow-lg shadow-purple-500/25 hover:bg-purple-600",
    dark: "bg-stone-900 text-white shadow-md hover:bg-stone-800",
    light: "bg-white text-stone-900 hover:bg-stone-100",
    outline: "border border-stone-200 bg-white text-stone-900 hover:border-purple-500 hover:text-purple-500",
    ghost: "bg-transparent text-stone-500 hover:bg-stone-100 hover:text-stone-900",
  };
  return <button type={type} disabled={disabled} onClick={onClick} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-6 font-bold transition-all active:translate-y-0.5 ${disabled ? "opacity-50 cursor-not-allowed bg-stone-200 text-stone-400" : styles[variant]} ${className}`}>{children}</button>;
}

function Field({ label, placeholder, type = "text", value, onChange, icon }: { label: string; placeholder: string; type?: string; value?: string; onChange?: (value: string) => void; icon?: IconName }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-stone-800">{label}</span>
      <div className="relative flex items-center">
        {icon && <span className="absolute left-4 text-stone-400"><Icon name={icon} size={18} /></span>}
        <input required type={type} value={value} onChange={(event) => onChange?.(event.target.value)} placeholder={placeholder} className={`h-13 w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 text-sm text-stone-900 outline-none transition focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-500/10 ${icon ? "pl-11" : ""}`} />
      </div>
    </label>
  );
}

function NotificationToast({ badges, onClose }: { badges: string[]; onClose: () => void }) {
  useEffect(() => {
    if (badges.length === 0) return;
    const timer = window.setTimeout(onClose, 7000);
    return () => window.clearTimeout(timer);
  }, [badges.length]);
  if (badges.length === 0) return null;
  return (
    <div role="status" className="fixed bottom-24 right-4 z-50 w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-stone-900 p-4 text-white shadow-2xl md:bottom-6 md:right-6">
      <div className="flex items-start justify-between gap-3">
        <div className="text-xs font-extrabold tracking-wide text-purple-400">{badges.length > 1 ? `Dapat ${badges.length} badge baru!` : "BADGE BARU DIDAPATKAN!"}</div>
        <button onClick={onClose} aria-label="Tutup" className="text-white/50 hover:text-white"><Icon name="close" size={18} /></button>
      </div>
      <ul className="mt-3 space-y-2">
        {badges.map((name) => (
          <li key={name} className="flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-purple-500 text-white"><Icon name="award" size={22} /></div>
            <div className="font-display text-base font-extrabold text-white">{name}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AuthLayout({ children, screen, setScreen }: { children: ReactNode; screen: Screen; setScreen: (s: Screen) => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-br from-purple-50/60 via-amber-50/30 to-stone-100 p-4 md:p-8">
      <div className="mx-auto grid w-full max-w-7xl overflow-hidden rounded-[2.5rem] bg-white shadow-2xl border border-stone-100 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="relative flex flex-col justify-between p-8 md:p-14 bg-gradient-to-b from-transparent via-purple-50/20 to-stone-50/50">
          <Logo />
          <div className="my-auto py-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-purple-100/80 px-4 py-1.5 text-xs font-extrabold text-purple-600 mb-6 shadow-sm"><Icon name="spark" size={15} /> Let's Learn And Play Together!</div>
            <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight text-stone-900 md:text-5xl lg:text-6xl"> Belajar Algoritma dan Flowchart dari Nol</h1>
            <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-white p-4 shadow-sm border border-stone-100 flex flex-col items-center text-center"><div className="grid size-10 place-items-center rounded-xl bg-orange-100 text-orange-600 mb-2"><Icon name="book" size={20} /></div><span className="text-xs font-bold text-stone-800">Materi Bertahap</span></div>
              <div className="rounded-2xl bg-white p-4 shadow-sm border border-stone-100 flex flex-col items-center text-center"><div className="grid size-10 place-items-center rounded-xl bg-amber-100 text-amber-600 mb-2"><Icon name="flow" size={20} /></div><span className="text-xs font-bold text-stone-800">Latihan Flowchart</span></div>
              <div className="rounded-2xl bg-white p-4 shadow-sm border border-stone-100 flex flex-col items-center text-center"><div className="grid size-10 place-items-center rounded-xl bg-orange-100 text-orange-600 mb-2"><Icon name="game" size={20} /></div><span className="text-xs font-bold text-stone-800">Badge & Level</span></div>
              <div className="rounded-2xl bg-white p-4 shadow-sm border border-stone-100 flex flex-col items-center text-center"><div className="grid size-10 place-items-center rounded-xl bg-amber-100 text-amber-600 mb-2"><Icon name="spark" size={20} /></div><span className="text-xs font-bold text-stone-800">Poin XP</span></div>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs font-bold text-stone-400 pt-6 border-t border-stone-100"><span>Belajar</span> • <span>Berlatih</span> • <span className="text-orange-500">Naik Level</span></div>
        </section>
        <section className="flex items-center justify-center p-8 md:p-14 bg-white border-t lg:border-t-0 lg:border-l border-stone-100">
          <div className="w-full max-w-md">
            {children}
            <div className="mt-8 text-center text-sm text-stone-500">
              {screen === "forgot-password" ? "Sudah ingat password?" : screen === "register" ? "Sudah punya akun?" : "Belum punya akun?"}
              <button className="ml-1 font-extrabold text-orange-500 hover:underline" onClick={() => setScreen(screen === "register" || screen === "forgot-password" ? "login" : "register")}>{screen === "forgot-password" ? "Kembali ke login" : screen === "register" ? "Masuk di sini" : "Daftar sekarang"}</button>
            </div>
          </div>
        </section>
      </div>
      <div className="mx-auto w-full max-w-7xl overflow-hidden rounded-[2rem] border border-stone-200/80 shadow-sm">
      </div>
    </main>
  );
}

// --- HALAMAN AUTH (REGISTER & LOGIN) ---
function Register({ setScreen, userName, setUserName, onRegister }: { setScreen: (s: Screen) => void; userName: string; setUserName: (name: string) => void; onRegister: (fullName: string, email: string, username: string, password: string, role: UserRole, kodeGuru: string) => Promise<void> }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [role, setRole] = useState<UserRole>("siswa");
  const [kodeGuru, setKodeGuru] = useState("");

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim() || !fullName.trim() || !email.trim() || !password) { alert("Semua kolom harus diisi!"); return; }

    setSubmitting(true);
    try {
      await onRegister(fullName.trim(), email.trim(), userName.trim(), password, role, kodeGuru);
      alert("Pendaftaran berhasil! Silakan masuk."); setScreen("login");
    } catch (error) { alert(error instanceof Error ? error.message : "Pendaftaran gagal."); } finally { setSubmitting(false); }
  };

  return (
    <AuthLayout screen="register" setScreen={setScreen}>
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2"><div className="grid size-12 place-items-center rounded-2xl bg-orange-100 text-orange-600"><Icon name="profile" size={24} /></div><h2 className="font-display text-2xl font-extrabold tracking-tight text-stone-900 md:text-3xl">Buat akun dulu</h2></div>
        <p className="text-sm leading-relaxed text-stone-500">Dengan akun ini, progres belajar dan badge kamu tidak hilang.</p>
      </div>
      <form className="space-y-4" onSubmit={handleRegister}>
        <Field label="Nama lengkap" placeholder="Masukkan nama lengkap" value={fullName} onChange={setFullName} icon="profile" />
        <Field label="Email" placeholder="Masukkan alamat email" type="email" value={email} onChange={setEmail} icon="profile" />
        <Field label="Username" placeholder="Pilih username unik" value={userName} onChange={setUserName} icon="profile" />
        <Field label="Password" placeholder="Minimal 8 karakter" type="password" value={password} onChange={setPassword} icon="lock" />
        <div>
          <span className="mb-2 block text-sm font-bold text-stone-800">Daftar Sebagai</span>
          <div className="flex gap-3">
            <button type="button" onClick={() => setRole("siswa")} className={`flex-1 rounded-xl border p-3 text-sm font-bold transition ${role === "siswa" ? "border-orange-500 bg-orange-50 text-orange-700 ring-2 ring-orange-500/20" : "border-stone-200 bg-white text-stone-600"}`}>Siswa</button>
            <button type="button" onClick={() => setRole("guru")} className={`flex-1 rounded-xl border p-3 text-sm font-bold transition ${role === "guru" ? "border-violet-500 bg-violet-50 text-violet-700 ring-2 ring-violet-500/20" : "border-stone-200 bg-white text-stone-600"}`}>Guru / Admin</button>
          </div>
        </div>
        {role === "guru" && (<div className="animate-fade-in"><Field label="Kode Rahasia Guru" placeholder="Masukkan kode khusus guru" value={kodeGuru} onChange={setKodeGuru} icon="lock" /><p className="mt-1 text-xs text-violet-600">*Hanya untuk guru yang memiliki izin.</p></div>)}
        <Button type="submit" disabled={submitting} className="mt-4 w-full">{submitting ? "Mendaftarkan..." : "Daftar Sekarang"} {!submitting && <Icon name="chevron" />}</Button>
      </form>
    </AuthLayout>
  );
}

function Login({ setScreen, userName, setUserName, onLogin }: { setScreen: (s: Screen) => void; userName: string; setUserName: (name: string) => void; onLogin: (username: string, password: string) => Promise<void>; }) {
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setSubmitting(true);
    try { await onLogin(userName, password); } catch (error) { alert(error instanceof Error ? error.message : "Login gagal."); } finally { setSubmitting(false); }
  };
  return (
    <AuthLayout screen="login" setScreen={setScreen}>
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2"><div className="grid size-12 place-items-center rounded-2xl bg-orange-100 text-orange-600"><Icon name="profile" size={24} /></div><h2 className="font-display text-2xl font-extrabold tracking-tight text-stone-900 md:text-3xl">Masuk ke akunmu</h2></div>
      </div>
      <form className="space-y-5" onSubmit={handleLogin}>
        <Field label="Username" placeholder="Masukkan username" value={userName} onChange={setUserName} icon="profile" />
        <div><Field label="Password" placeholder="Masukkan password" type="password" value={password} onChange={setPassword} icon="lock" /><button type="button" onClick={() => setScreen("forgot-password")} className="mt-2 block w-full text-right text-xs font-bold text-orange-500 hover:underline">Lupa password?</button></div>
        <Button type="submit" disabled={submitting} className="w-full">{submitting ? "Menghubungkan..." : "Masuk ke FlowPlay"} {!submitting && <Icon name="chevron" />}</Button>
      </form>
    </AuthLayout>
  );
}

function ForgotPassword({ setScreen, userName, setUserName, onReset }: { setScreen: (s: Screen) => void; userName: string; setUserName: (name: string) => void; onReset: (username: string, email: string, newPassword: string) => Promise<string>; }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setMessage(null);
    if (password.length < 8) { setMessage({ kind: "error", text: "Password baru minimal 8 karakter." }); return; }
    if (password !== confirmPassword) { setMessage({ kind: "error", text: "Konfirmasi password tidak sama dengan password baru." }); return; }
    setSubmitting(true);
    try {
      const text = await onReset(userName.trim(), email.trim(), password);
      setMessage({ kind: "success", text }); setPassword(""); setConfirmPassword("");
    } catch (error) { setMessage({ kind: "error", text: error instanceof Error ? error.message : "Reset password gagal." }); } finally { setSubmitting(false); }
  };

  const success = message?.kind === "success";
  return (
    <AuthLayout screen="forgot-password" setScreen={setScreen}>
      <div className="mb-8">
        <div className="mb-2 flex items-center gap-3"><div className="grid size-12 place-items-center rounded-2xl bg-orange-100 text-orange-600"><Icon name="lock" size={24} /></div><h2 className="font-display text-2xl font-extrabold tracking-tight text-stone-900 md:text-3xl">Lupa password?</h2></div>
        <p className="text-sm leading-relaxed text-stone-500">Masukkan username dan email yang kamu pakai saat mendaftar, lalu buat password baru.</p>
      </div>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <Field label="Username" placeholder="Masukkan username" value={userName} onChange={setUserName} icon="profile" />
        <Field label="Email terdaftar" placeholder="Masukkan email akun" type="email" value={email} onChange={setEmail} icon="profile" />
        <Field label="Password baru" placeholder="Minimal 8 karakter" type="password" value={password} onChange={setPassword} icon="lock" />
        <Field label="Ulangi password baru" placeholder="Ketik ulang password baru" type="password" value={confirmPassword} onChange={setConfirmPassword} icon="lock" />
        {message && <div className={`rounded-2xl p-3 text-sm font-semibold ${success ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"}`}>{message.text}</div>}
        {success
          ? <Button className="w-full" onClick={() => setScreen("login")}>Masuk ke FlowPlay <Icon name="chevron" /></Button>
          : <Button type="submit" disabled={submitting} className="w-full">{submitting ? "Memproses..." : "Ganti password"} {!submitting && <Icon name="check" />}</Button>}
      </form>
    </AuthLayout>
  );
}

// --- NAVIGASI & LAYOUT UTAMA (APPSHELL) ---
const navItems: { label: string; screen: Screen; icon: IconName }[] = [
  { label: "Beranda", screen: "dashboard", icon: "home" },
  { label: "Materi", screen: "materi", icon: "book" },
  { label: "Latihan", screen: "latihan-hub", icon: "spark" },
  { label: "Peringkat", screen: "leaderboard", icon: "trophy" },
  { label: "Progres", screen: "progress", icon: "target" },
  { label: "Profil", screen: "profile", icon: "profile" },
];

function getInitials(name: string) { return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "FP"; }

function AppShell({ children, active, setScreen, userName, onLogout, userRole = "siswa" }: { children: React.ReactNode; active: Screen; setScreen: (s: Screen) => void; userName: string; onLogout?: () => void; userRole?: UserRole; }) {
  const filteredNavItems = userRole === "siswa" ? navItems : [{ label: "Dashboard Admin", screen: "admin-dashboard" as Screen, icon: "home" as IconName }];
  return (
    <div className="flex min-h-screen flex-col bg-stone-50">
      <header className="sticky top-0 z-20 border-b border-stone-200/70 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex">
            {filteredNavItems.map((item) => (<button key={item.label} onClick={() => setScreen(item.screen)} className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${active === item.screen ? "bg-orange-50 text-orange-600 shadow-sm" : "text-stone-500 hover:text-stone-900"}`}><Icon name={item.icon} size={18} /> {item.label}</button>))}
          </nav>
          <div className="flex items-center gap-3">
            <button aria-label="Buka profil" onClick={() => setScreen("profile")} className="grid size-10 place-items-center rounded-full bg-orange-500 text-xs font-extrabold text-white shadow-sm">{getInitials(userName)}</button>{onLogout && (<button type="button" onClick={onLogout} className="rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Logout</button>)}
          </div>
        </div>
      </header>
        <div className="flex-1 pb-28 lg:pb-0">{children}</div>
      <nav className="fixed bottom-3 left-1/2 z-30 flex w-[calc(100%-1.5rem)] -translate-x-1/2 items-center justify-around rounded-2xl border border-stone-200 bg-white/95 p-2 shadow-xl backdrop-blur lg:hidden">
        {filteredNavItems.map((item) => (<button key={item.label} onClick={() => setScreen(item.screen)} className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-1 py-1.5 text-[10px] font-bold ${active === item.screen ? "bg-orange-50 text-orange-600" : "text-stone-400"}`}><Icon name={item.icon} size={19} />{item.label}</button>))}
      </nav>
    </div>
  );
}

// --- HALAMAN ADMIN ---
function AdminDashboard({ setScreen, userName, userRole }: { setScreen: (s: Screen) => void; userName: string; userRole: UserRole }) {
  return (
    <AppShell active="admin-dashboard" setScreen={setScreen} userName={userName} userRole={userRole}>
      <main className="mx-auto max-w-7xl px-5 pb-28 pt-8 lg:px-8">
        <div className="mb-8"><h1 className="font-display text-3xl font-extrabold text-stone-900">Panel Guru / Admin</h1><p className="mt-2 text-stone-500">Selamat datang, {userName}. Kelola materi dan kuis di sini.</p></div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-3xl bg-white p-6 shadow-sm border border-stone-200">
            <div className="grid size-12 place-items-center rounded-2xl bg-violet-100 text-violet-600 mb-4"><Icon name="book" size={24} /></div>
            <h2 className="font-display text-xl font-extrabold text-stone-900">Kelola Materi</h2>
            <p className="mt-2 text-sm text-stone-500 mb-4">Tambah, ubah, atau hapus materi dan kuis tiap subbab.</p>
            <Button variant="outline" className="w-full" onClick={() => setScreen("materi")}>Buka Menu</Button>
          </div>
          <div className="rounded-3xl bg-white p-6 shadow-sm border border-stone-200">
            <div className="grid size-12 place-items-center rounded-2xl bg-orange-100 text-orange-600 mb-4"><Icon name="spark" size={24} /></div>
            <h2 className="font-display text-xl font-extrabold text-stone-900">Kelola Kuis</h2>
            <p className="mt-2 text-sm text-stone-500 mb-4">Atur latihan susun flowchart dan soal evaluasi akhir.</p>
            <Button variant="outline" className="w-full" onClick={() => setScreen("admin-kuis")}>Buka Menu</Button>
          </div>
        </div>
      </main>
    </AppShell>
  );
}

function ProgressBar({ value, dark = false }: { value: number; dark?: boolean }) {
  return <div className={`h-2.5 overflow-hidden rounded-full ${dark ? "bg-white/20" : "bg-stone-200"}`}><div className="h-full rounded-full bg-orange-500" style={{ width: `${value}%` }} /></div>;
}

function Dashboard({ setScreen, userName, xp, completedLessons, totalLessons, userRole }: { setScreen: (s: Screen) => void; userName: string; xp: number; completedLessons: number; totalLessons: number; userRole: UserRole }) {
  const percent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const lvl = getLevelInfo(xp);
  const todayFormatted = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).toUpperCase();
  return (
    <AppShell active="dashboard" setScreen={setScreen} userName={userName} userRole={userRole}>
      <main className="mx-auto max-w-7xl px-5 pb-28 pt-8 lg:px-8 lg:pt-11">
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div><div className="text-sm font-bold text-orange-500">{todayFormatted}</div><div className="mt-2 font-display text-3xl font-extrabold tracking-tight text-stone-900 md:text-4xl">Halo, {userName}!</div><p className="mt-2 text-stone-500">Mau lanjut belajar apa hari ini?</p><div className="mt-3 inline-flex items-center gap-2 rounded-full bg-purple-100/80 px-4 py-1.5 text-xs font-extrabold text-purple-600 shadow-sm"><Icon name="spark" size={15} /> Let's Learn And Play Together!</div></div>
          <div className="flex gap-3">
            <div className="min-w-0 flex-1 rounded-2xl bg-white px-4 py-3 shadow-sm border border-stone-100 sm:min-w-48 sm:flex-none"><div className="text-xs font-bold text-stone-400">LEVEL</div><div className="mt-1 flex items-center gap-2 font-extrabold text-stone-900"><span className="grid size-6 place-items-center rounded-lg bg-orange-100 text-orange-600 text-xs">{lvl.level}</span> {lvl.name}</div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-orange-500" style={{ width: `${lvl.percent}%` }} /></div><div className="mt-1 text-[10px] font-bold text-stone-400">{lvl.next ? `${lvl.xpToNext} XP lagi ke ${lvl.next.name}` : "Level tertinggi tercapai!"}</div></div>
            <div className="shrink-0 rounded-2xl bg-white px-4 py-3 shadow-sm border border-stone-100"><div className="text-xs font-bold text-stone-400">TOTAL XP</div><div className="mt-1 flex items-center gap-2 font-extrabold text-stone-900"><Icon name="spark" size={17} /><span className="text-orange-500">{xp}</span> XP</div></div>
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-[1.55fr_0.8fr]">
          <section className="relative overflow-hidden rounded-[2rem] bg-stone-900 p-7 text-white shadow-xl sm:p-9">
            <div className="relative max-w-lg">
              <span className="inline-flex rounded-full bg-orange-500 px-3 py-1 text-xs font-extrabold text-white">MATERI</span>
              <div className="mt-5 font-display text-3xl font-extrabold leading-tight">Baca Materi</div>
              <p className="mt-3 text-sm leading-relaxed text-stone-400">Penjelasan konsep, contoh, dan gambar flowchart di tiap subbab.</p>
              <div className="mt-7 max-w-sm"><div className="mb-2 flex justify-between text-xs font-bold"><span>Progres Materi</span><span>{percent}%</span></div><ProgressBar value={percent} dark /></div>
              <Button variant="light" className="mt-7" onClick={() => setScreen("materi")}><Icon name="book" size={18} /> Baca Materi</Button>
            </div>
          </section>
          <section className="rounded-[2rem] bg-orange-500 p-7 text-white shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between"><div className="grid size-12 place-items-center rounded-2xl bg-white/15"><Icon name="trophy" size={26} /></div><span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">XP & badge</span></div>
              <div className="mt-8 font-display text-2xl font-extrabold">Pusat Latihan</div>
              <p className="mt-2 text-sm leading-relaxed text-white/90">Latihan menyusun flowchart, lalu kerjakan evaluasi akhir.</p>
            </div>
            <Button variant="light" className="mt-6 w-full" onClick={() => setScreen("latihan-hub")}>Mulai Latihan <Icon name="chevron" /></Button>
          </section>
        </div>
      </main>
    </AppShell>
  );
}

// --- DATA FLOWCHART & KUIS ---
const CASE_XP_CORRECT = 20;
const CASE_XP_WRONG = 10;

const LEVELS = [
  { level: 1, name: "Beginner", min: 0, max: 200 },
  { level: 2, name: "Intermediate", min: 201, max: 400 },
  { level: 3, name: "Advanced", min: 401, max: 600 },
  { level: 4, name: "Expert", min: 601, max: 800 },
  { level: 5, name: "Master", min: 801, max: 1000 },
];

function getLevelInfo(xp: number) {
  const safeXp = Math.max(0, xp);
  const current = LEVELS.find((item) => safeXp <= item.max) ?? LEVELS[LEVELS.length - 1];
  const next = LEVELS.find((item) => item.level === current.level + 1) ?? null;
  const floor = current.min === 0 ? 0 : current.min - 1;
  const percent = Math.min(100, Math.round(((safeXp - floor) / (current.max - floor)) * 100));
  return { ...current, next, percent, xpToNext: next ? Math.max(0, next.min - safeXp) : 0 };
}


const SHAPE_INFO: Record<FlowShape, { name: string; meaning: string }> = {
  terminator: { name: "Terminator", meaning: "Awal / akhir alur" },
  process: { name: "Process", meaning: "Proses / perhitungan" },
  decision: { name: "Decision", meaning: "Pemeriksaan kondisi" },
  data: { name: "Input/Output", meaning: "Masukan / keluaran" },
};

const DIFFICULTY_INFO: Record<Difficulty, {
  stars: number; label: string; chip: string; panel: string; lockEnds: boolean; showSymbolName: boolean; showPlacementHint: boolean; rules: string[];
}> = {
  Easy: {
    stars: 1, label: "Easy", chip: "bg-emerald-100 text-emerald-700", panel: "border-emerald-200 bg-emerald-50/70",
    lockEnds: true, showSymbolName: true, showPlacementHint: true,
    rules: ["5–6 blok langkah", "Blok Mulai & Selesai sudah terpasang", "Blok yang sudah di posisi benar ditandai hijau", "Nama simbol & legenda ditampilkan"],
  },
  Medium: {
    stars: 2, label: "Medium", chip: "bg-amber-100 text-amber-700", panel: "border-amber-200 bg-amber-50/70",
    lockEnds: false, showSymbolName: true, showPlacementHint: false,
    rules: ["7–9 blok langkah", "Semua blok diacak, termasuk Mulai & Selesai", "Tidak ada penanda posisi benar", "Nama simbol & legenda tetap ditampilkan"],
  },
  Hard: {
    stars: 3, label: "Hard", chip: "bg-rose-100 text-rose-700", panel: "border-rose-200 bg-rose-50/70",
    lockEnds: false, showSymbolName: false, showPlacementHint: false,
    rules: ["10–12 blok langkah", "Ada percabangan Ya/Tidak bertingkat dan perulangan", "Semua blok diacak total", "Nama simbol & legenda disembunyikan"],
  },
};

// --- BADGE (dihitung dan disimpan di backend: tabel achievement + user_achievement) ---
type Badge = { key: string; icon: IconName; title: string; desc: string; color: string; active: boolean };

// --- KATEGORI LATIHAN FLOWCHART (dibentuk dari data database) ---
type FlowTopic = { id: string; title: string; subtitle: string; color: string; cases: ChallengeData[] };
const TOPIC_COLORS = ["from-violet-500 to-indigo-500", "from-sky-500 to-cyan-500", "from-emerald-500 to-teal-500", "from-amber-500 to-orange-500", "from-pink-500 to-rose-500"];

function groupChallenges(challenges: ChallengeData[]): FlowTopic[] {
  const topics: FlowTopic[] = [];
  challenges.forEach((item) => {
    let topic = topics.find((t) => t.id === item.topicId);
    if (!topic) {
      topic = { id: item.topicId, title: item.topicTitle, subtitle: item.topicSubtitle, color: TOPIC_COLORS[topics.length % TOPIC_COLORS.length], cases: [] };
      topics.push(topic);
    }
    topic.cases.push(item);
  });
  return topics;
}

function LatihanHub({ setScreen, userName, challenges, completedCaseIds, quizCompleted, quizCount, userRole }: { setScreen: (s: Screen) => void; userName: string; challenges: ChallengeData[]; completedCaseIds: string[]; quizCompleted: boolean; quizCount: number; userRole: UserRole; }) {
  const flowchartChallenges = challenges;
  const flowchartTopics = useMemo(() => groupChallenges(challenges), [challenges]);
  const topicCards = flowchartTopics.map((topic) => {
    const cases = flowchartChallenges.filter((item) => item.topicId === topic.id);
    const done = cases.filter((item) => completedCaseIds.includes(item.id)).length;
    return { ...topic, done, total: cases.length };
  });
  return (
    <AppShell active="latihan-hub" setScreen={setScreen} userName={userName} userRole={userRole}>
      <main className="mx-auto max-w-6xl px-5 pb-28 pt-8 lg:px-8">
        <div className="rounded-[2rem] bg-gradient-to-r from-violet-700 via-indigo-600 to-sky-500 p-7 text-white shadow-lg sm:p-9">
          <div className="text-xs font-extrabold tracking-[.2em] text-violet-100">LATIHAN</div>
          <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">Pusat Latihan</h1>
          <div className="mt-6 flex flex-wrap gap-3 text-sm font-bold"><span className="rounded-full bg-white/15 px-4 py-2">{completedCaseIds.length}/{flowchartChallenges.length} studi kasus selesai</span><span className="rounded-full bg-white/15 px-4 py-2">{quizCompleted ? "Evaluasi selesai" : "Evaluasi belum dikerjakan"}</span></div>
        </div>
        <section className="mt-8">
          <div className="mb-4 flex items-end justify-between gap-3"><div><h2 className="font-display text-2xl font-extrabold text-stone-900">Susun Flowchart</h2></div></div>
          {topicCards.length === 0 && <div className="rounded-3xl border border-dashed border-violet-200 bg-white p-8 text-center text-sm font-semibold text-stone-500">Belum ada latihan susun flowchart. Guru/Admin dapat menambahkannya lewat menu Kelola Kuis.</div>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {topicCards.map((topic) => (
              <button key={topic.id} onClick={() => { localStorage.setItem("flowplay_selected_topic", topic.id); setScreen("challenge"); }} className="group rounded-3xl border border-stone-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-violet-300 hover:shadow-lg">
                <div className={`grid size-12 place-items-center rounded-2xl bg-gradient-to-br ${topic.color} text-white`}><Icon name="flow" size={24} /></div>
                <div className="mt-4 flex items-center justify-between"><h3 className="font-display text-lg font-extrabold text-stone-900">{topic.title}</h3><span className="text-xs font-bold text-violet-600">{topic.done}/{topic.total}</span></div>
                <p className="mt-1 min-h-10 text-sm text-stone-500">{topic.subtitle}</p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-violet-500" style={{ width: `${topic.total ? topic.done / topic.total * 100 : 0}%` }} /></div>
                <div className="mt-4 text-xs font-extrabold text-violet-700">{topic.total} studi kasus <span className="float-right">Buka latihan →</span></div>
              </button>
            ))}
          </div>
        </section>
        <section className="mt-8 rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div><div className="text-xs font-extrabold tracking-widest text-amber-700">{quizCount} SOAL PILIHAN GANDA</div><h2 className="mt-2 font-display text-2xl font-extrabold text-stone-900">Evaluasi Akhir</h2><p className="mt-1 text-sm text-stone-600">{quizCompleted ? "Sudah selesai. Kamu dapat membuka kembali hasil dan pembahasan jawaban." : "Kerjakan seluruh soal satu kali dan dapatkan 50 XP, lalu periksa jawaban dan pembahasannya."}</p></div>
            <Button onClick={() => setScreen("quiz")}>{quizCompleted ? "Lihat hasil evaluasi" : "Mulai evaluasi"} <Icon name="chevron" /></Button>
          </div>
        </section>
      </main>
    </AppShell>
  );
}

function makeShuffle(count: number, lockEnds: boolean): number[] {
  const indexes = Array.from({ length: count }, (_, i) => i);
  let result = indexes;
  do {
    const movable = lockEnds ? indexes.slice(1, count - 1) : [...indexes];
    for (let i = movable.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [movable[i], movable[j]] = [movable[j], movable[i]]; }
    result = lockEnds ? [0, ...movable, count - 1] : movable;
  } while (result.every((value, index) => value === index));
  return result;
}

function symbolColors(state: "default" | "selected" | "correct" | "done" | "locked") {
  if (state === "selected") return { fill: "#ede9fe", stroke: "#7c3aed" };
  if (state === "correct" || state === "done") return { fill: "#d1fae5", stroke: "#10b981" };
  if (state === "locked") return { fill: "#e2e8f0", stroke: "#94a3b8" };
  return { fill: "#dbeafe", stroke: "#64748b" };
}

function FlowSymbol({ shape, text, state, disabled, showName, onClick }: { shape: FlowShape; text: string; state: "default" | "selected" | "correct" | "done" | "locked"; disabled: boolean; showName: boolean; onClick: () => void }) {
  const { fill, stroke } = symbolColors(state);
  const size = shape === "terminator" ? "max-w-[16rem] min-h-14" : shape === "process" ? "max-w-sm min-h-14" : shape === "data" ? "max-w-md min-h-14" : "max-w-md min-h-[8rem]";
  const padding = shape === "decision" ? "px-[20%] py-5 sm:px-[24%]" : shape === "data" ? "px-[12%] py-3" : "px-4 py-3";
  const points = shape === "decision" ? "50,2 98,50 50,98 2,50" : "7,2 99,2 93,98 1,98";
  const boxed = shape === "terminator" || shape === "process";
  return (
    <button type="button" disabled={disabled} onClick={onClick} aria-label={showName ? `${SHAPE_INFO[shape].name}: ${text}` : text}
      className={`relative flex w-full items-center justify-center text-center text-[13px] font-bold leading-snug text-slate-800 transition ${size} ${padding} ${disabled ? "cursor-default" : "cursor-pointer hover:brightness-95"} ${shape === "terminator" ? "rounded-full border-2" : shape === "process" ? "rounded-md border-2" : ""}`}
      style={boxed ? { backgroundColor: fill, borderColor: stroke, boxShadow: state === "selected" ? "0 0 0 4px rgba(124,58,237,.18)" : undefined } : undefined}>
      {!boxed && <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points={points} fill={fill} stroke={stroke} strokeWidth={state === "selected" ? 3.5 : 2.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>}
      <span className="relative">{text}</span>
    </button>
  );
}

function MiniSymbol({ shape }: { shape: FlowShape }) {
  const common = { fill: "#dbeafe", stroke: "#64748b", strokeWidth: 2 };
  return (
    <svg width="44" height="28" viewBox="0 0 44 28" aria-hidden="true" className="shrink-0">
      {shape === "terminator" && <rect x="2" y="5" width="40" height="18" rx="9" {...common} />}
      {shape === "process" && <rect x="2" y="5" width="40" height="18" rx="2" {...common} />}
      {shape === "decision" && <polygon points="22,1 42,14 22,27 2,14" {...common} />}
      {shape === "data" && <polygon points="10,5 42,5 34,23 2,23" {...common} />}
    </svg>
  );
}

function FlowArrow() {
  return (
    <div className="grid grid-cols-[2rem_1fr] sm:grid-cols-[2rem_1fr_6rem] gap-2" aria-hidden="true">
      <div />
      <div className="flex flex-col items-center"><div className="h-4 w-0.5 bg-slate-400" /><svg width="10" height="7" viewBox="0 0 10 7"><polygon points="0,0 10,0 5,7" fill="#94a3b8" /></svg></div>
      <div className="hidden sm:block" />
    </div>
  );
}

function Challenge({ setScreen, challenges, completedCaseIds, xp, onCheck }: { setScreen: (s: Screen) => void; challenges: ChallengeData[]; completedCaseIds: string[]; xp: number; onCheck: (id: string, order: string[], preview: boolean) => Promise<ChallengeCheckResult>; }) {
  if (challenges.length === 0) {
    return (
      <main className="grid min-h-screen place-items-center bg-stone-50 p-6">
        <div className="max-w-md rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
          <h2 className="font-display text-xl font-extrabold text-stone-900">Belum ada latihan flowchart</h2>
          <p className="mt-2 text-sm text-stone-500">Guru / Admin belum menambahkan studi kasus susun flowchart.</p>
          <Button className="mt-6" onClick={() => setScreen("latihan-hub")}>Kembali ke pusat latihan</Button>
        </div>
      </main>
    );
  }
  return <ChallengeView setScreen={setScreen} challenges={challenges} completedCaseIds={completedCaseIds} xp={xp} onCheck={onCheck} />;
}

function ChallengeView({ setScreen, challenges, completedCaseIds, xp, onCheck }: { setScreen: (s: Screen) => void; challenges: ChallengeData[]; completedCaseIds: string[]; xp: number; onCheck: (id: string, order: string[], preview: boolean) => Promise<ChallengeCheckResult>; }) {
  const flowchartChallenges = challenges;
  const flowchartTopics = useMemo(() => groupChallenges(challenges), [challenges]);
  const savedTopic = localStorage.getItem("flowplay_selected_topic");
  const initialTopic = flowchartTopics.some((topic) => topic.id === savedTopic) ? savedTopic! : flowchartTopics[0].id;
  const [activeTopic, setActiveTopic] = useState(initialTopic);
  const cases = flowchartChallenges.filter((item) => item.topicId === activeTopic);
  const [activeCaseId, setActiveCaseId] = useState(() => {
    const firstOpen = flowchartChallenges.filter((item) => item.topicId === initialTopic).find((item) => !completedCaseIds.includes(item.id));
    return (firstOpen ?? flowchartChallenges.find((item) => item.topicId === initialTopic)!).id;
  });
  const currentChallenge = flowchartChallenges.find((item) => item.id === activeCaseId) || flowchartChallenges[0];
  const info = DIFFICULTY_INFO[currentChallenge.difficulty];
  const isCompleted = completedCaseIds.includes(currentChallenge.id) || currentChallenge.completed;
  // Server sudah mengacak langkah (blok awal = urutan dari server); jawaban benar tidak pernah dikirim ke klien.
  const [blocks, setBlocks] = useState<number[]>(() => currentChallenge.steps.map((_, i) => i));
  const [hints, setHints] = useState<boolean[] | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const lastPosition = blocks.length - 1;
  const isLockedPosition = (position: number) => info.lockEnds && (position === 0 || position === lastPosition);

  // Tingkat Easy menampilkan penanda posisi benar: posisi dihitung server (mode pratinjau, tanpa mengubah XP).
  const refreshHints = (order: number[]) => {
    if (!info.showPlacementHint || isCompleted) return;
    onCheck(currentChallenge.id, order.map((b) => currentChallenge.steps[b].id), true)
      .then((result) => setHints(result.positions ?? null)).catch(() => setHints(null));
  };
  useEffect(() => {
    const order = currentChallenge.steps.map((_, i) => i);
    setBlocks(order); setSelected(null); setHints(null);
    if (DIFFICULTY_INFO[currentChallenge.difficulty].showPlacementHint && !isCompleted) {
      onCheck(currentChallenge.id, currentChallenge.steps.map((st) => st.id), true).then((result) => setHints(result.positions ?? null)).catch(() => setHints(null));
    }
  }, [currentChallenge.id, currentChallenge.steps]);

  const openCase = (id: string) => {
    const next = flowchartChallenges.find((item) => item.id === id); if (!next) return;
    setActiveCaseId(id);
    setBlocks(next.steps.map((_, i) => i));
    setSelected(null); setFeedback(null);
  };
  const choose = (position: number) => {
    if (isCompleted || isLockedPosition(position)) return;
    if (selected === null) { setSelected(position); return; }
    if (selected === position) { setSelected(null); return; }
    const next = [...blocks]; [next[selected], next[position]] = [next[position], next[selected]]; setBlocks(next); setSelected(null); refreshHints(next);
  };
  const handleSubmit = async () => {
    try {
      const result = await onCheck(currentChallenge.id, blocks.map((b) => currentChallenge.steps[b].id), false);
      const delta = result.xpDelta ?? 0;
      if (result.correct) { setFeedback({ kind: "success", text: `Benar! Studi kasus ini selesai, kamu dapat +${delta} XP.` }); return; }
      setFeedback({ kind: "error", text: delta < 0 ? `Belum pas. XP kamu berkurang ${Math.abs(delta)}. Coba cek lagi urutannya.` : "Belum pas. XP kamu sudah 0, jadi tidak berkurang lagi. Coba cek lagi urutannya." });
    } catch (error) {
      setFeedback({ kind: "error", text: error instanceof Error ? error.message : "Susunan belum bisa diperiksa. Coba lagi ya." });
    }
  };

  return (
    <main className="flex min-h-screen flex-col bg-gradient-to-b from-violet-50 to-stone-50">
      <div className="flex-1 pb-12">
        <header className="border-b border-stone-200 bg-white"><div className="mx-auto flex min-h-20 max-w-6xl items-center justify-between gap-3 px-5 py-3"><button onClick={() => setScreen("latihan-hub")} className="flex items-center gap-2 font-bold text-stone-500"><Icon name="close" /> Pusat latihan</button><div className="text-center"><div className="text-xs font-extrabold text-violet-600">LATIHAN FLOWCHART</div><div className="font-display font-extrabold text-stone-900">{flowchartTopics.length} Materi · {flowchartChallenges.length} Studi Kasus</div></div><div className="flex flex-col items-end gap-1"><span className="rounded-xl bg-violet-50 px-3 py-1.5 text-xs font-extrabold text-violet-700">{xp} XP</span><span className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-extrabold text-emerald-700">{completedCaseIds.length}/15 selesai</span></div></div></header>
        <main className="mx-auto max-w-5xl px-5 pt-7">
          <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-1 rounded-2xl border border-violet-100 bg-white px-4 py-3 text-xs font-extrabold"><span className="text-emerald-700">✓ Susunan benar: +{CASE_XP_CORRECT} XP</span><span className="text-rose-600">✗ Susunan salah: −{CASE_XP_WRONG} XP</span><span className="text-stone-400">XP tidak turun di bawah 0</span></div>
          <div className="grid gap-3 sm:grid-cols-5">{flowchartTopics.map((topic) => { const done = flowchartChallenges.filter((item) => item.topicId === topic.id && completedCaseIds.includes(item.id)).length; return <button key={topic.id} onClick={() => { setActiveTopic(topic.id); localStorage.setItem("flowplay_selected_topic", topic.id); const first = flowchartChallenges.find((item) => item.topicId === topic.id)!; openCase(first.id); }} className={`rounded-2xl border p-3 text-left transition ${activeTopic === topic.id ? "border-violet-400 bg-violet-100 shadow-sm" : "border-stone-200 bg-white"}`}><div className="text-sm font-extrabold text-stone-900">{topic.title}</div><div className="mt-1 text-xs text-stone-500">{done}/{topic.cases.length} selesai</div></button>; })}</div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">{cases.map((item) => { const itemInfo = DIFFICULTY_INFO[item.difficulty]; return <button key={item.id} onClick={() => openCase(item.id)} className={`rounded-2xl border p-4 text-left ${activeCaseId === item.id ? "border-violet-400 bg-white ring-2 ring-violet-100" : "border-stone-200 bg-white"}`}><div className="flex items-center justify-between"><div className="text-xs font-bold text-violet-600">STUDI KASUS {item.caseNumber}</div><div className="text-xs tracking-widest text-amber-500" aria-label={`${itemInfo.stars} dari 3 bintang`}>{"★".repeat(itemInfo.stars)}<span className="text-stone-300">{"★".repeat(3 - itemInfo.stars)}</span></div></div><div className="mt-1 font-extrabold text-stone-900">{item.title}</div><div className="mt-2 flex items-center gap-2"><span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-extrabold ${itemInfo.chip}`}>{itemInfo.label}</span><span className="text-[11px] font-bold text-stone-400">{item.steps.length} langkah</span></div><div className="mt-2 text-xs font-bold">{completedCaseIds.includes(item.id) ? "✓ Selesai" : "Belum selesai"}</div></button>; })}</div>
          <section className="mt-6 rounded-[2rem] border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-xs font-extrabold tracking-widest text-violet-600">{currentChallenge.topicTitle.toUpperCase()} · STUDI KASUS {currentChallenge.caseNumber}</div><h1 className="mt-2 font-display text-2xl font-extrabold text-stone-900">{currentChallenge.title}</h1><p className="mt-2 text-sm text-stone-500">Klik dua blok untuk saling menukar posisinya sampai alurnya benar dari atas ke bawah. Untuk percabangan, letakkan cabang Ya lebih dulu, baru Tidak.</p><span className={`mt-3 inline-flex rounded-full px-3 py-1.5 text-xs font-extrabold ${info.chip}`}>Tingkat kesulitan: {info.label} · {currentChallenge.steps.length} langkah</span></div>{isCompleted && <span className="rounded-full bg-emerald-100 px-3 py-2 text-xs font-extrabold text-emerald-700">✓ Tuntas</span>}</div>
            <div className="mt-6 rounded-3xl bg-stone-50 p-4 sm:p-6">
              {info.showSymbolName && <div className="mb-5 flex flex-wrap gap-x-5 gap-y-2 rounded-2xl border border-slate-200 bg-white p-3">{(Object.keys(SHAPE_INFO) as FlowShape[]).map((shape) => <div key={shape} className="flex items-center gap-2"><MiniSymbol shape={shape} /><div className="leading-tight"><div className="text-[11px] font-extrabold text-slate-700">{SHAPE_INFO[shape].name}</div><div className="text-[10px] text-slate-400">{SHAPE_INFO[shape].meaning}</div></div></div>)}</div>}
              <div className="flex flex-col">
                {blocks.map((stepIndex, position) => {
                  const step = currentChallenge.steps[stepIndex];
                  const locked = isLockedPosition(position);
                  const state = isCompleted ? "done" : selected === position ? "selected" : locked ? "locked" : info.showPlacementHint && hints?.[position] ? "correct" : "default";
                  return (
                    <div key={stepIndex} className="flex flex-col">
                      <div className="grid grid-cols-[2rem_1fr] sm:grid-cols-[2rem_1fr_6rem] items-center gap-2">
                        <span className="grid size-7 place-items-center rounded-full bg-stone-200 text-xs font-extrabold text-stone-600">{position + 1}</span>
                        <div className="flex justify-center"><FlowSymbol shape={step.shape} text={step.text} state={state} disabled={isCompleted || locked} showName={info.showSymbolName} onClick={() => choose(position)} /></div>
                        <span className="hidden text-[10px] font-extrabold uppercase leading-tight text-slate-400 sm:block">{info.showSymbolName ? SHAPE_INFO[step.shape].name : ""}{locked && !isCompleted ? <span className="block normal-case text-slate-400">Terkunci</span> : null}</span>
                      </div>
                      {position < lastPosition && <FlowArrow />}
                    </div>
                  );
                })}
              </div>
            </div>
            {!isCompleted && <div className="mt-5 flex flex-wrap justify-between gap-3"><Button variant="outline" onClick={() => { const next = makeShuffle(currentChallenge.steps.length, info.lockEnds); setBlocks(next); setFeedback(null); setSelected(null); refreshHints(next); }}>Acak ulang</Button><Button onClick={handleSubmit}>Periksa susunan <Icon name="check" /></Button></div>}
            {feedback && <div className={`mt-4 rounded-2xl p-4 text-sm font-semibold ${feedback.kind === "success" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>{feedback.text}</div>}
          </section>
        </main>
      </div>
    </main>
  );
}

// --- KUIS & EVALUASI (DINAMIS DARI DATABASE) ---
function Quiz({ setScreen, userName, onSubmitted }: { setScreen: (s: Screen) => void; userName: string; onSubmitted: (result: { progress: UserProgress; xpGain: number; newBadges: string[] }) => void; }) {
  const [questions, setQuestions] = useState<EvaluasiQuestion[]>([]);
  const [attempt, setAttempt] = useState<EvaluasiAttempt | null>(null);
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [loadingAttempt, setLoadingAttempt] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [xpGained, setXpGained] = useState(0);

  const submitted = attempt !== null;
  const totalQuestions = questions.length;
  const safeIndex = totalQuestions > 0 ? Math.min(currentQuizIndex, totalQuestions - 1) : 0;
  const q = questions[safeIndex];
  const answeredCount = questions.filter((item) => userAnswers[item.id] !== undefined).length;
  const review = attempt?.review ?? [];
  const finalScore = attempt?.score ?? 0;
  const correctCount = review.filter((item) => attempt?.answers[String(item.id)] === item.correct).length;

  // Soal dimuat dari database. Kunci jawaban baru dikirim backend setelah evaluasi selesai.
  useEffect(() => {
    let cancelled = false;
    flowPlayApi.getEvaluasi()
      .then((result) => { if (cancelled) return; setQuestions(result.questions); if (result.attempt?.completed) setAttempt(result.attempt); })
      .catch((error: unknown) => { if (!cancelled) setSaveError(error instanceof Error ? `Soal evaluasi tidak dapat dimuat: ${error.message}` : "Soal evaluasi tidak dapat dimuat."); })
      .finally(() => { if (!cancelled) setLoadingAttempt(false); });
    return () => { cancelled = true; };
  }, []);

  const handleFinish = async () => {
    if (answeredCount !== totalQuestions) { alert(`Jawab seluruh ${totalQuestions} soal terlebih dahulu.`); return; }
    setSaving(true); setSaveError("");
    try {
      const answers: Record<string, number> = {};
      questions.forEach((item) => { answers[String(item.id)] = userAnswers[item.id]; });
      const result = await flowPlayApi.submitEvaluasi(answers);
      setAttempt(result.attempt); setXpGained(result.xpGain); onSubmitted(result);
    } catch (error: unknown) {
      setSaveError(error instanceof Error ? error.message : "Hasil evaluasi gagal disimpan.");
      try { const previous = await flowPlayApi.getEvaluasi(); if (previous.attempt?.completed) setAttempt(previous.attempt); } catch { /* ignored */ }
    } finally { setSaving(false); }
  };

  if (loadingAttempt) return <main className="grid min-h-screen place-items-center bg-stone-50 p-6"><div className="rounded-2xl bg-white p-6 font-bold text-stone-600 shadow-sm">Memuat evaluasi...</div></main>;

  if (totalQuestions === 0) {
    return (
      <main className="flex min-h-screen flex-col bg-stone-50">
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="max-w-md rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-sm">
            <h2 className="font-display text-xl font-extrabold text-stone-900">Belum ada soal evaluasi</h2>
            <p className="mt-2 text-sm text-stone-500">Guru / Admin belum menambahkan soal kuis evaluasi.</p>
            {saveError && <p className="mt-3 text-sm text-amber-700">{saveError}</p>}
            <Button className="mt-6" onClick={() => setScreen("latihan-hub")}>Kembali ke pusat latihan</Button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col bg-stone-50">
      <div className="flex-1 pb-12">
        <header className="border-b border-stone-200 bg-white"><div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-3 px-5 py-3 lg:px-8"><button onClick={() => setScreen("latihan-hub")} className="flex items-center gap-2 font-bold text-stone-500"><Icon name="close" /> Keluar</button><div className="text-center"><div className="text-xs font-extrabold text-violet-600">EVALUASI AKHIR · {submitted ? "SELESAI" : `${safeIndex + 1}/${totalQuestions}`}</div><div className="mt-1 font-display font-extrabold text-stone-900">{totalQuestions} Soal Pilihan Ganda</div></div><div className="rounded-xl bg-violet-50 px-3 py-2 text-xs font-extrabold text-violet-600">{submitted ? "Terkunci" : "+50 XP"}</div></div></header>
        <main className="mx-auto max-w-3xl space-y-6 px-5 pt-8 lg:px-8">
          {!submitted ? (
            <section className="rounded-[2rem] border border-violet-100 bg-white p-6 shadow-sm sm:p-7">
              {saveError && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{saveError}</p>}<div className="mb-3 text-xs font-extrabold tracking-widest text-violet-600">PILIHAN GANDA</div><div className="font-display text-xl font-extrabold text-slate-900">{q.q}</div>
              <div className="mt-6 space-y-3">{q.options.map((opt, idx) => (<button key={`${q.id}-${idx}`} onClick={() => setUserAnswers((prev) => ({ ...prev, [q.id]: idx }))} className={`w-full rounded-2xl border p-4 text-left text-sm font-bold transition ${userAnswers[q.id] === idx ? "border-violet-500 bg-violet-50 text-violet-900 ring-2 ring-violet-200" : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-violet-50"}`}>{String.fromCharCode(65 + idx)}. {opt}</button>))}</div>
              <div className="mt-7 flex flex-wrap items-center justify-between gap-3"><Button variant="outline" disabled={safeIndex === 0} onClick={() => setCurrentQuizIndex((i) => Math.max(0, i - 1))}>Sebelumnya</Button>{safeIndex < totalQuestions - 1 ? <Button disabled={userAnswers[q.id] === undefined} onClick={() => setCurrentQuizIndex((i) => Math.min(totalQuestions - 1, i + 1))}>Selanjutnya <Icon name="chevron" /></Button> : <Button disabled={userAnswers[q.id] === undefined || saving} onClick={handleFinish}>Selesaikan & simpan evaluasi <Icon name="check" /></Button>}</div>
              <div className="mt-4 flex justify-between text-xs font-bold text-stone-500"><span>{answeredCount}/{totalQuestions} jawaban terisi</span><span>{Math.round((answeredCount / totalQuestions) * 100)}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-violet-100"><div className="h-full rounded-full bg-gradient-to-r from-violet-600 to-sky-400" style={{ width: `${((safeIndex + 1) / totalQuestions) * 100}%` }} /></div>
            </section>
          ) : (
            <>
              <section className="rounded-[2rem] bg-gradient-to-r from-violet-700 to-indigo-600 p-7 text-white shadow-lg">
                <div className="text-xs font-extrabold tracking-widest text-violet-100">EVALUASI TERSIMPAN · {userName}</div><h1 className="mt-2 font-display text-3xl font-extrabold">Evaluasi akhir selesai!</h1>
                <div className="mt-4 flex flex-wrap gap-3"><span className="rounded-xl bg-white/15 px-4 py-2 font-bold">{correctCount}/{review.length} benar</span><span className="rounded-xl bg-white/15 px-4 py-2 font-bold">Nilai {finalScore}/100</span>{xpGained > 0 && <span className="rounded-xl bg-amber-300/90 px-4 py-2 font-extrabold text-stone-900">+{xpGained} XP</span>}</div>
                <p className="mt-3 text-sm text-white/85">Jawabanmu sudah tersimpan. Evaluasi ini cuma bisa dikerjakan sekali, tapi pembahasannya tetap bisa kamu buka lagi.</p>
                <Button className="mt-5" variant="light" onClick={() => setShowReview((value) => !value)}>{showReview ? "Tutup pemeriksaan jawaban" : "Periksa hasil jawaban"} <Icon name="chevron" /></Button>
              </section>
              {showReview && <section className="space-y-4">
                <div><h2 className="font-display text-2xl font-extrabold text-stone-900">Cek semua jawaban</h2><p className="mt-1 text-sm text-stone-500">Kamu bisa lihat mana yang benar dan salah, lengkap dengan penjelasannya.</p></div>
                {review.map((item, index) => {
                  const selected = attempt?.answers[String(item.id)];
                  const correct = selected === item.correct;
                  return (
                    <article key={item.id} className={`rounded-2xl border bg-white p-5 shadow-sm ${correct ? "border-emerald-200" : "border-rose-200"}`}>
                      <div className="flex items-center justify-between gap-3"><span className="text-xs font-extrabold text-stone-400">SOAL {index + 1}</span><span className={`rounded-full px-3 py-1 text-xs font-extrabold ${correct ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>{correct ? "Benar" : "Perlu diperbaiki"}</span></div>
                      <h3 className="mt-3 font-bold text-stone-900">{item.q}</h3>
                      <div className="mt-3 grid gap-2 text-sm">
                        <div className={`rounded-xl p-3 ${correct ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}><strong>Jawaban kamu:</strong> {selected === undefined ? "Belum dijawab" : `${String.fromCharCode(65 + selected)}. ${item.options[selected] ?? "-"}`}</div>
                        <div className="rounded-xl bg-emerald-50 p-3 text-emerald-800"><strong>Jawaban benar:</strong> {String.fromCharCode(65 + item.correct)}. {item.options[item.correct]}</div>
                      </div>
                      {item.explanation && <p className="mt-3 text-sm leading-relaxed text-stone-600"><strong>Penjelasan:</strong> {item.explanation}</p>}
                    </article>
                  );
                })}
              </section>}
              {saveError && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{saveError}</p>}
              <div className="flex flex-wrap gap-3"><Button variant="outline" onClick={() => setScreen("latihan-hub")}>Kembali ke pusat latihan</Button><Button onClick={() => setShowReview(true)}>Periksa hasil jawaban</Button></div>
            </>
          )}
        </main>
      </div>
    </main>
  );
}

function Score({ setScreen, userName, xp, score, hasNext }: { setScreen: (s: Screen) => void; userName: string; xp: number; score: number; hasNext: boolean }) {
  return (
    <main className="flex min-h-screen flex-col bg-stone-50">
      <div className="flex-1 p-5">
        <div className="mx-auto max-w-4xl py-6 md:py-12">
          <div className="text-center">
            <Logo />
            <div className="mx-auto mt-10 grid size-28 place-items-center rounded-full bg-orange-500 shadow-xl text-white"><Icon name="trophy" size={52} /></div>
            <div className="mt-7 text-sm font-extrabold tracking-widest text-orange-600">LATIHAN SELESAI</div>
            <div className="mt-2 font-display text-4xl font-extrabold tracking-tight text-stone-900">Luar biasa, {userName}!</div>
            <p className="mx-auto mt-3 max-w-lg text-stone-500">Hasil latihan dan XP sudah masuk ke profilmu.</p>
          </div>
          <section className="mt-9 grid overflow-hidden rounded-[2rem] bg-stone-900 text-white shadow-xl sm:grid-cols-3">
            <div className="p-7 text-center sm:border-r sm:border-white/10"><div className="text-xs font-bold text-stone-400">NILAI</div><div className="mt-2 font-display text-4xl font-extrabold text-orange-400">{score}</div></div>
            <div className="border-y border-white/10 p-7 text-center sm:border-x-0 sm:border-y-0 sm:border-r"><div className="text-xs font-bold text-stone-400">TOTAL XP</div><div className="mt-2 font-display text-4xl font-extrabold text-amber-300">+{xp}</div></div>
            <div className="p-7 text-center"><div className="text-xs font-bold text-stone-400">AKURASI</div><div className="mt-2 font-display text-4xl font-extrabold text-emerald-400">{score}%</div></div>
          </section>
          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            <Button variant="outline" onClick={() => setScreen("dashboard")}>Ke Beranda</Button>
            <Button variant="outline" onClick={() => setScreen("leaderboard")}><Icon name="trophy" /> Peringkat</Button>
            {hasNext ? (<Button onClick={() => setScreen("challenge")}>Soal Berikutnya <Icon name="chevron" /></Button>) : (<Button onClick={() => setScreen("dashboard")}>Kembali ke Beranda <Icon name="check" /></Button>)}
          </div>
        </div>
      </div>
    </main>
  );
}

function Leaderboard({ setScreen, userName, badges, userRole }: { setScreen: (s: Screen) => void; userName: string; badges: Badge[]; userRole: UserRole; }) {
  const [tab, setTab] = useState<"rank" | "badge">("rank");
  const [rankList, setRankList] = useState<any[]>([]);
  const [loadingRank, setLoadingRank] = useState(true);

  useEffect(() => {
    if (tab === "rank") {
      setLoadingRank(true);
      flowPlayApi.getLeaderboard().then((list) => { setRankList(list); setLoadingRank(false); }).catch((err) => { console.error("Gagal memuat leaderboard:", err); setLoadingRank(false); });
    }
  }, [tab]);

  const achievements = badges;

  return (
    <AppShell active="leaderboard" setScreen={setScreen} userName={userName} userRole={userRole}>
      <main className="mx-auto max-w-5xl px-5 pb-28 pt-8 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><div className="font-display text-3xl font-extrabold text-stone-900">Peringkat & Badge</div><p className="mt-2 text-stone-500">Lihat posisimu di peringkat dan badge yang sudah kamu kumpulkan.</p></div><div className="flex rounded-2xl bg-white p-1.5 shadow-sm border border-stone-200"><button onClick={() => setTab("rank")} className={`rounded-xl px-4 py-2 text-sm font-bold ${tab === "rank" ? "bg-stone-900 text-white" : "text-stone-500"}`}>Leaderboard</button><button onClick={() => setTab("badge")} className={`rounded-xl px-4 py-2 text-sm font-bold ${tab === "badge" ? "bg-stone-900 text-white" : "text-stone-500"}`}>Achievement</button></div></div>
        {tab === "rank" ? (
          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_18rem]">
            <section className="rounded-[2rem] bg-white p-5 shadow-sm sm:p-7 border border-stone-200">
              <div className="mb-5 flex justify-between"><div className="font-display text-xl font-extrabold text-stone-900">Peringkat XP</div></div>
              {loadingRank ? <div className="py-8 text-center text-sm text-stone-500 font-bold">Memuat peringkat...</div> : rankList.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-violet-200 bg-violet-50/70 px-5 py-10 text-center"><div className="mx-auto grid size-14 place-items-center rounded-2xl bg-white text-violet-600"><Icon name="trophy" size={28} /></div><div className="mt-4 font-display text-lg font-extrabold text-slate-800">Belum ada data peringkat</div><p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">Belum ada siswa yang punya XP. Kerjakan materi atau latihan dulu, nanti peringkatnya muncul di sini.</p></div>
              ) : (
                <div className="space-y-3">{rankList.map((user, index) => { const userXp = user.Progress?.xp ?? user.progress?.xp ?? user.xp ?? 0; return (<div key={user.id || index} className="flex items-center justify-between rounded-2xl border border-stone-100 bg-stone-50 p-4"><div className="flex items-center gap-3"><span className={`grid size-8 place-items-center rounded-xl font-extrabold text-sm ${index === 0 ? "bg-amber-400 text-white" : index === 1 ? "bg-stone-300 text-stone-800" : index === 2 ? "bg-amber-600/30 text-amber-800" : "bg-stone-200 text-stone-600"}`}>{index + 1}</span><div><div className="font-display font-extrabold text-stone-900">{user.fullName || user.username}</div><div className="text-xs text-stone-500">@{user.username}</div></div></div><div className="font-display font-extrabold text-orange-600">{userXp} XP</div></div>); })}</div>
              )}
            </section>
            <aside className="h-fit rounded-[2rem] bg-orange-500 p-6 text-white shadow-lg"><Icon name="trophy" size={34} /><div className="mt-5 font-display text-xl font-extrabold">Peringkat XP</div><p className="mt-2 text-sm leading-relaxed text-white/90">Selesaikan materi dan latihan untuk menambah XP dan naik peringkat.</p></aside>
          </div>
        ) : (
          <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {achievements.map((item) => (<article key={item.key} className={`rounded-3xl border border-stone-200 bg-white p-6 transition ${item.active ? "shadow-sm border-orange-500/30" : "opacity-45 grayscale"}`}><div className={`grid size-14 place-items-center rounded-2xl ${item.color}`}><Icon name={item.icon} size={28} /></div><div className="mt-5 font-display text-lg font-extrabold text-stone-900">{item.title}</div><p className="mt-1 text-sm text-stone-500">{item.desc}</p><div className="mt-4 text-xs font-extrabold text-orange-600">{item.active ? "DIPEROLEH" : "TERKUNCI"}</div></article>))}
          </section>
        )}
      </main>
    </AppShell>
  );
}

function ProgressPage({ setScreen, userName, xp, completedLessons, totalLessons, score, userRole }: { setScreen: (s: Screen) => void; userName: string; xp: number; completedLessons: number; totalLessons: number; score: number; userRole: UserRole; }) {
  return (
    <AppShell active="progress" setScreen={setScreen} userName={userName} userRole={userRole}>
      <main className="mx-auto max-w-7xl px-5 pb-28 pt-8 lg:px-8">
        <div><div className="font-display text-3xl font-extrabold text-stone-900">Progres Belajar</div><p className="mt-2 text-stone-500">Lihat sampai mana kamu belajar dan berapa nilaimu.</p></div>
        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          {[[`${totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0}%`, "Materi tuntas", "book", "bg-orange-100 text-orange-600"], [String(score), "Nilai Terakhir", "star", "bg-amber-100 text-amber-600"], [String(xp), "Total XP", "spark", "bg-emerald-100 text-emerald-600"]].map(([value, label, icon, color]) => <div key={label} className="rounded-3xl bg-white p-5 shadow-sm border border-stone-200"><div className={`grid size-10 place-items-center rounded-xl ${color}`}><Icon name={icon as IconName} /></div><div className="mt-5 font-display text-2xl font-extrabold text-stone-900">{value}</div><div className="mt-1 text-sm text-stone-500">{label}</div></div>)}
        </section>
      </main>
    </AppShell>
  );
}

function Profile({ setScreen, userName, onUpdateProfile, xp, completedLessons, onLogout, userRole, badgeCount }: { setScreen: (s: Screen) => void; userName: string; badgeCount: number; onUpdateProfile: (profile: { fullName: string; email: string; username: string; password?: string; bio: string; avatar: string }) => Promise<void>; xp: number; completedLessons: number; onLogout: () => void; userRole: UserRole; }) {
  const storedUser = (() => { try { return JSON.parse(localStorage.getItem("flowplay_user") || "{}"); } catch { return {}; } })();
  const [fullName, setFullName] = useState(storedUser.fullName || userName);
  const [email, setEmail] = useState(storedUser.email || "");
  const [username, setUsername] = useState(storedUser.username || userName);
  const [bio, setBio] = useState(storedUser.bio || "");
  const [avatar, setAvatar] = useState(storedUser.avatar || "");
  const [password, setPassword] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const sync = () => { try { const user = JSON.parse(localStorage.getItem("flowplay_user") || "{}"); setFullName(user.fullName || userName); setEmail(user.email || ""); setUsername(user.username || userName); setBio(user.bio || ""); setAvatar(user.avatar || ""); } catch { /* ignored */ } };
    sync();
  }, [userName]);

  const handlePhoto = (file?: File) => { if (!file) return; if (!file.type.startsWith("image/")) { setMessage("Pilih file gambar yang valid."); return; } if (file.size > 4 * 1024 * 1024) { setMessage("Ukuran foto maksimal 4 MB."); return; } const reader = new FileReader(); reader.onload = () => setAvatar(String(reader.result || "")); reader.readAsDataURL(file); };

  const save = async () => {
    if (!fullName.trim() || !email.trim() || !username.trim()) { setMessage("Nama, email, dan username wajib diisi."); return; }
    setSaving(true); setMessage("");
    try {
      await onUpdateProfile({ fullName: fullName.trim(), email: email.trim(), username: username.trim(), password, bio: bio.trim(), avatar });
      setPassword(""); setEditing(false); setMessage("Profil berhasil diperbarui.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Profil gagal diperbarui."); } finally { setSaving(false); }
  };

  return (
    <AppShell active="profile" setScreen={setScreen} userName={userName} userRole={userRole}>
      <main className="mx-auto max-w-4xl px-5 pb-28 pt-10">
        <section className="overflow-hidden rounded-[2rem] border border-stone-200 bg-white shadow-xl">
          <div className="h-36 bg-gradient-to-r from-violet-600 via-indigo-500 to-sky-400" />
          <div className="px-6 pb-8 sm:px-9">
            <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end">
              {avatar ? <img src={avatar} alt="Foto profil" className="size-24 rounded-3xl border-4 border-white object-cover shadow-md" /> : <div className="grid size-24 place-items-center rounded-3xl border-4 border-white bg-stone-900 font-display text-2xl font-extrabold text-white">{getInitials(fullName || username)}</div>}
              <div className="flex-1"><div className="font-display text-2xl font-extrabold text-stone-900">{fullName || username}</div><p className="text-sm text-stone-500">@{username} · {email || "Email belum tersedia"}</p><p className="mt-2 max-w-xl text-sm text-stone-600">{bio || "Bio belum ditambahkan."}</p></div>
              <div className="flex gap-2"><Button variant="outline" onClick={() => { setEditing((value) => !value); setMessage(""); }}>{editing ? "Tutup editor" : "Edit Profil"}</Button><Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-50" onClick={onLogout}>Logout</Button></div>
            </div>
            {editing && <div className="mt-8 rounded-3xl border border-violet-100 bg-violet-50/50 p-5 sm:p-6">
              <h2 className="font-display text-xl font-extrabold text-stone-900">Ubah profil</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-bold text-stone-700">Nama lengkap<input value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-2 w-full rounded-xl border border-stone-200 bg-white p-3 font-normal outline-none focus:border-violet-500" /></label>
                <label className="text-sm font-bold text-stone-700">Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-stone-200 bg-white p-3 font-normal outline-none focus:border-violet-500" /></label>
                <label className="text-sm font-bold text-stone-700">Username<input value={username} onChange={(e) => setUsername(e.target.value)} className="mt-2 w-full rounded-xl border border-stone-200 bg-white p-3 font-normal outline-none focus:border-violet-500" /></label>
                <label className="text-sm font-bold text-stone-700">Password baru (opsional)<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Kosongkan jika tidak ingin mengganti" className="mt-2 w-full rounded-xl border border-stone-200 bg-white p-3 font-normal outline-none focus:border-violet-500" /></label>
                <label className="text-sm font-bold text-stone-700 sm:col-span-2">Bio<textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={500} rows={3} placeholder="Ceritakan sedikit tentang dirimu..." className="mt-2 w-full rounded-xl border border-stone-200 bg-white p-3 font-normal outline-none focus:border-violet-500" /><span className="text-xs font-normal text-stone-400">{bio.length}/500 karakter</span></label>
                <label className="text-sm font-bold text-stone-700 sm:col-span-2">Foto profil<input type="file" accept="image/*" onChange={(e) => handlePhoto(e.target.files?.[0])} className="mt-2 block w-full rounded-xl border border-stone-200 bg-white p-3 text-sm font-normal" />{avatar && <button type="button" onClick={() => setAvatar("")} className="mt-2 text-xs font-bold text-rose-600">Hapus foto profil</button>}</label>
              </div>
              <div className="mt-5 flex flex-wrap gap-3"><Button onClick={save} disabled={saving}>{saving ? "Menyimpan..." : "Simpan perubahan"} <Icon name="check" /></Button><Button variant="outline" onClick={() => setEditing(false)}>Batal</Button></div>
              {message && <p className="mt-3 text-sm font-semibold text-violet-800">{message}</p>}
            </div>}
            {!editing && message && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">{message}</p>}
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4"><strong className="block text-xl text-stone-900">{xp}</strong><span className="text-xs text-stone-500">Total XP</span></div>
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4"><strong className="block text-xl text-stone-900">{completedLessons}</strong><span className="text-xs text-stone-500">Materi tuntas</span></div>
              <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4"><strong className="block text-xl text-stone-900">{badgeCount}</strong><span className="text-xs text-stone-500">Badge dimiliki</span></div>
            </div>
          </div>
        </section>
      </main>
    </AppShell>
  );
}

// --- KOMPONEN UTAMA APP ---
export default function App() {
  const [userRole, setUserRole] = useState<UserRole>("siswa");
  const [screen, setScreen] = useState<Screen>("register");
  const [userName, setUserName] = useState("");
  // Seluruh nilai di bawah ini hanya hasil dari backend (applyProgress); frontend tidak menghitung XP.
  const [xp, setXp] = useState(0);
  const [score, setScore] = useState(0);
  const [completedLessons, setCompletedLessons] = useState(0);
  const [completedTopicIds, setCompletedTopicIds] = useState<string[]>([]);
  const [selectedLesson, setSelectedLesson] = useState(0);
  const [hasNextQuestion] = useState(false);
  const [hasChallengeDone, setHasChallengeDone] = useState(false);
  const [hasQuizDone, setHasQuizDone] = useState(false);
  const [completedChallengeIds, setCompletedChallengeIds] = useState<string[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [badgeToasts, setBadgeToasts] = useState<string[]>([]);

  // Konten dinamis dari database
  const [topics, setTopics] = useState<Topic[]>([]);
  const [challenges, setChallenges] = useState<ChallengeData[]>([]);
  const [quizCount, setQuizCount] = useState(0);
  const chapters = useMemo(() => buildChapters(topics), [topics]);

  const applyProgress = (progress: UserProgress) => {
    setXp(progress.xp); setScore(progress.score); setCompletedLessons(progress.completedLessons);
    setCompletedTopicIds(progress.completedTopicIds ?? []);
    setHasChallengeDone(progress.hasChallengeDone); setHasQuizDone(progress.hasQuizDone);
    setCompletedChallengeIds(progress.completedChallengeIds ?? []);
    setBadges((progress.badges ?? []) as Badge[]);
  };
  const announceBadges = (names?: string[]) => { if (names && names.length > 0) setBadgeToasts((prev) => [...prev, ...names]); };

  const loadMateri = async (role: UserRole): Promise<Topic[]> => {
    try {
      const list = role === "siswa" ? await materiApi.getAll() : await materiApi.getAllAdmin();
      setTopics(list);
      return list;
    } catch (err) { console.error("Gagal memuat materi:", err); return []; }
  };
  const loadChallenges = async () => {
    try { setChallenges(await flowPlayApi.getChallenges()); } catch (err) { console.error("Gagal memuat latihan flowchart:", err); }
  };
  const loadQuizCount = async () => {
    try { setQuizCount((await flowPlayApi.getEvaluasi()).questions.length); } catch (err) { console.error("Gagal memuat soal evaluasi:", err); }
  };

  const handleRegister = async (fullName: string, email: string, userName: string, password: string, role: UserRole, kodeGuru: string) => {
    await flowPlayApi.register(fullName, email, userName, password, role, kodeGuru);
  };

  const handleLogin = async (username: string, password: string) => {
    const result = await flowPlayApi.login(username, password);
    const savedRole = (result.role as UserRole) || "siswa";
    setUserName(result.user.username); setUserRole(savedRole); applyProgress(result.progress); localStorage.setItem("flowplay_role", savedRole);
    loadMateri(savedRole);
    if (savedRole === "siswa") { loadChallenges(); loadQuizCount(); }
    if (savedRole === "guru" || savedRole === "admin") { setScreen("admin-dashboard"); } else { setScreen("dashboard"); }
  };

  const handleLogout = () => {
    localStorage.removeItem("flowplay_token"); localStorage.removeItem("flowplay_user"); localStorage.removeItem("flowplay_role");
    setUserName(""); setUserRole("siswa"); setXp(0); setScore(0); setCompletedLessons(0); setCompletedTopicIds([]); setSelectedLesson(0);
    setHasChallengeDone(false); setHasQuizDone(false); setCompletedChallengeIds([]); setBadges([]); setBadgeToasts([]);
    setTopics([]); setChallenges([]); setQuizCount(0); setScreen("login");
  };

  const handleResetPassword = async (username: string, email: string, newPassword: string) => {
    const result = await flowPlayApi.resetPassword(username, email, newPassword);
    return result.message;
  };

  const handleUpdateProfile = async (profile: { fullName: string; email: string; username: string; password?: string; bio: string; avatar: string }) => {
    const result = await flowPlayApi.updateProfile(profile);
    setUserName(result.user.username); localStorage.setItem("flowplay_user", JSON.stringify(result.user));
  };

  // Muat ulang konten ketika halaman terkait dibuka supaya perubahan guru/admin langsung tampil.
  useEffect(() => {
    if (!flowPlayApi.hasSession()) return;
    if (screen === "materi") loadMateri(userRole);
    if (screen === "latihan-hub" && userRole === "siswa") { loadChallenges(); loadQuizCount(); }
  }, [screen]);

  // --- Materi: seluruh pemeriksaan dilakukan backend ---
  const handleCompleteLesson = async (dbId: number, _topicId: string, answers: Record<string, number>, order: string[]) => {
    const result = await materiApi.complete(dbId, answers, order);
    applyProgress(result.progress); announceBadges(result.newBadges);
  };
  const handleSaveTopic = async (topic: Topic) => {
    if (!topic.dbId) throw new Error("Subbab belum tersimpan di database.");
    await materiApi.update(topic.dbId, topic);
    await loadMateri(userRole);
  };
  const handleDeleteTopic = async (topic: Topic) => {
    if (!topic.dbId) return;
    await materiApi.remove(topic.dbId);
    await loadMateri(userRole);
    setScreen("materi");
  };
  const blankTopic = (kode: string, chapter: { id: string; title: string; subtitle: string }): Partial<Topic> => ({
    id: kode, bab: chapter.id, babTitle: chapter.title, babSubtitle: chapter.subtitle,
    title: "Subbab baru", summary: "Ringkasan singkat subbab ini.", explanation: "Isi materi subbab ini. Klik teks untuk mengubahnya.",
    points: ["Poin pertama"], example: "Contoh penerapan materi.", task: "Susun langkah-langkah berikut dengan urutan yang benar.",
    steps: ["Langkah 1", "Langkah 2", "Langkah 3"], images: [],
    questions: [{ q: "Pertanyaan baru", options: ["Opsi A", "Opsi B", "Opsi C", "Opsi D"], answer: 0, explain: "" }],
  });
  const openNewTopic = async (kode: string) => {
    const list = await loadMateri(userRole);
    const flat = buildChapters(list).flatMap((c) => c.topics);
    const index = flat.findIndex((t) => t.id === kode);
    if (index >= 0) { setSelectedLesson(index); setScreen("materi-detail"); }
  };
  const handleAddTopic = async (chapter: Chapter) => {
    const prefix = chapter.topics[0]?.id.split(".")[0] ?? String(parseInt(chapter.id, 10) || chapter.id);
    const lastNumber = chapter.topics.reduce((max, t) => Math.max(max, parseInt(t.id.split(".")[1] ?? "0", 10) || 0), 0);
    const kode = `${prefix}.${lastNumber + 1}`;
    try { await materiApi.create(blankTopic(kode, chapter)); await openNewTopic(kode); }
    catch (err) { alert(err instanceof Error ? err.message : "Gagal menambah subbab."); }
  };
  const handleAddChapter = async () => {
    const title = window.prompt("Nama bab baru:");
    if (!title || !title.trim()) return;
    const next = chapters.reduce((max, c) => Math.max(max, parseInt(c.id, 10) || 0), 0) + 1;
    const bab = String(next).padStart(2, "0");
    const kode = `${next}.1`;
    try { await materiApi.create(blankTopic(kode, { id: bab, title: title.trim(), subtitle: "Deskripsi singkat bab ini." })); await openNewTopic(kode); }
    catch (err) { alert(err instanceof Error ? err.message : "Gagal menambah bab."); }
  };

  // --- Latihan flowchart ---
  const handleCheckChallenge = async (id: string, order: string[], preview: boolean): Promise<ChallengeCheckResult> => {
    const result = await flowPlayApi.checkChallenge(id, order, preview);
    if (!preview) {
      if (result.progress) applyProgress(result.progress);
      announceBadges(result.newBadges);
      if (result.correct && result.solution) {
        const solution = result.solution;
        setChallenges((prev) => prev.map((item) => (item.id === id ? { ...item, completed: true, steps: solution } : item)));
      }
    }
    return result;
  };

  // --- Evaluasi akhir ---
  const handleQuizSubmitted = (result: { progress: UserProgress; xpGain: number; newBadges: string[] }) => {
    applyProgress(result.progress); announceBadges(result.newBadges);
  };

  const activeUser = userName.trim() || "Pengguna";
  const earnedBadgeCount = badges.filter((badge) => badge.active).length;
  const totalLessons = topics.length;

  return (
    <>
      <NotificationToast badges={badgeToasts} onClose={() => setBadgeToasts([])} />
      {screen === "register" && <Register setScreen={setScreen} userName={userName} setUserName={setUserName} onRegister={handleRegister} />}
      {screen === "login" && <Login setScreen={setScreen} userName={userName} setUserName={setUserName} onLogin={handleLogin} />}
      {screen === "forgot-password" && <ForgotPassword setScreen={setScreen} userName={userName} setUserName={setUserName} onReset={handleResetPassword} />}
      {screen === "dashboard" && userRole === "siswa" && <Dashboard setScreen={setScreen} userName={activeUser} xp={xp} completedLessons={completedLessons} totalLessons={totalLessons} userRole={userRole} />}

      {screen === "materi" && (
        <AppShell active="materi" setScreen={setScreen} userName={activeUser} userRole={userRole}>
          <MateriCatalog chapters={chapters} completedTopicIds={completedTopicIds} isEditor={userRole !== "siswa"}
            onOpen={(index) => { setSelectedLesson(index); setScreen("materi-detail"); }}
            onAddTopic={handleAddTopic} onAddChapter={handleAddChapter} />
        </AppShell>
      )}

      {screen === "materi-detail" && chapters.length > 0 && (
        <AppShell active="materi" setScreen={setScreen} userName={activeUser} userRole={userRole}>
          <MateriReader key={`${selectedLesson}-${topics.length}`} chapters={chapters} index={selectedLesson} completedTopicIds={completedTopicIds}
            isEditor={userRole !== "siswa"} onSaveTopic={handleSaveTopic} onDeleteTopic={handleDeleteTopic}
            onCheckAnswer={materiApi.checkAnswer} onCheckActivity={materiApi.checkActivity}
            onBack={() => setScreen("materi")} onComplete={handleCompleteLesson} />
        </AppShell>
      )}

      {screen === "latihan-hub" && userRole === "siswa" && <LatihanHub setScreen={setScreen} userName={activeUser} challenges={challenges} completedCaseIds={completedChallengeIds} quizCompleted={hasQuizDone} quizCount={quizCount} userRole={userRole} />}
      {screen === "challenge" && userRole === "siswa" && <Challenge setScreen={setScreen} challenges={challenges} completedCaseIds={completedChallengeIds} xp={xp} onCheck={handleCheckChallenge} />}
      {screen === "quiz" && userRole === "siswa" && <Quiz setScreen={setScreen} userName={activeUser} onSubmitted={handleQuizSubmitted} />}
      {screen === "score" && userRole === "siswa" && <Score setScreen={setScreen} userName={activeUser} xp={xp} score={score} hasNext={hasNextQuestion} />}
      {screen === "leaderboard" && userRole === "siswa" && <Leaderboard setScreen={setScreen} userName={activeUser} badges={badges} userRole={userRole} />}
      {screen === "progress" && userRole === "siswa" && <ProgressPage setScreen={setScreen} userName={activeUser} xp={xp} completedLessons={completedLessons} totalLessons={totalLessons} score={score} userRole={userRole} />}
      {screen === "profile" && <Profile setScreen={setScreen} userName={activeUser} onUpdateProfile={handleUpdateProfile} xp={xp} completedLessons={completedLessons} onLogout={handleLogout} userRole={userRole} badgeCount={earnedBadgeCount} />}

      {screen === "admin-dashboard" && (userRole === "guru" || userRole === "admin") && <AdminDashboard setScreen={setScreen} userName={activeUser} userRole={userRole} />}
      {screen === "admin-kuis" && (userRole === "guru" || userRole === "admin") && (
        <AppShell active="admin-kuis" setScreen={setScreen} userName={activeUser} userRole={userRole}>
          <AdminKuis onBack={() => setScreen("admin-dashboard")} />
        </AppShell>
      )}
      {screen === "admin-dashboard" && userRole === "siswa" && <Dashboard setScreen={setScreen} userName={activeUser} xp={xp} completedLessons={completedLessons} totalLessons={totalLessons} userRole={userRole} />}
    </>
  );
}
