import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

export default function Register() {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    username: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Hybrid Fallback: Ambil dari state, jika kosong karena autofill ambil langsung dari DOM native
    const nativeData = new FormData(event.currentTarget);
    const payload = {
      fullName: form.fullName || nativeData.get("fullName")?.toString() || "",
      email: form.email || nativeData.get("email")?.toString() || "",
      username: form.username || nativeData.get("username")?.toString() || "",
      password: form.password || nativeData.get("password")?.toString() || "",
    };

    console.log("🚀 Payload Final dikirim ke Backend:", payload);

    setLoading(true);
    setErrorMsg("");

    try {
      const response = await axios.post("http://localhost:8080/api/auth/register", payload);
      console.log("✅ Respon Berhasil:", response.data);
      navigate("/login");
    } catch (err: any) {
      console.error("❌ Respon Error:", err.response);
      setErrorMsg(err.response?.data?.error || "Gagal mendaftarkan akun.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-canvas px-5">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-white p-7 shadow-panel">
        <h1 className="font-display text-3xl font-extrabold">Daftar FlowPlay</h1>
        
        {errorMsg && (
          <div className="mt-4 rounded-xl bg-red-100 p-3 text-sm font-medium text-red-600">
            {errorMsg}
          </div>
        )}
        
        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-700 mb-1">Nama Lengkap</label>
          <input 
            name="fullName"
            type="text"
            className="h-12 w-full rounded-xl border border-line px-4 outline-none focus:border-primary" 
            placeholder="Masukkan nama lengkap" 
            value={form.fullName}
            onChange={handleChange}
            required
          />
        </div>
        
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Email Aktif</label>
          <input 
            name="email"
            type="email"
            className="h-12 w-full rounded-xl border border-line px-4 outline-none focus:border-primary" 
            placeholder="contoh@email.com" 
            value={form.email}
            onChange={handleChange}
            required
          />
        </div>

        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
          <input 
            name="username"
            type="text"
            className="h-12 w-full rounded-xl border border-line px-4 outline-none focus:border-primary" 
            placeholder="Pilih username" 
            value={form.username}
            onChange={handleChange}
            required
          />
        </div>
        
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
          <input 
            name="password"
            type="password"
            className="h-12 w-full rounded-xl border border-line px-4 outline-none focus:border-primary" 
            placeholder="Minimal 8 karakter" 
            value={form.password}
            onChange={handleChange}
            required
          />
        </div>
        
        <button 
          type="submit"
          className="mt-6 w-full rounded-xl bg-primary py-3 font-bold text-white shadow-md disabled:opacity-50"
          disabled={loading}
        >
          {loading ? "Mendaftarkan..." : "Daftar Sekarang"}
        </button>
        
        <Link to="/login" className="mt-4 block text-center text-sm font-bold text-primary hover:underline">
          Sudah punya akun? Masuk di sini
        </Link>
      </form>
    </main>
  );
}