import { useEffect, useState } from "react";
import {
  flowchartApi, quizApi,
  type Difficulty, type FlowShape, type FlowchartAdminItem, type FlowchartInput, type QuizQuestionItem,
} from "../services/api";

type Tab = "flowchart" | "evaluasi";

const SHAPES: { value: FlowShape; label: string }[] = [
  { value: "terminator", label: "Terminator (Mulai / Selesai)" },
  { value: "process", label: "Process (proses)" },
  { value: "decision", label: "Decision (kondisi)" },
  { value: "data", label: "Input / Output" },
];
const DIFFICULTIES: Difficulty[] = ["Easy", "Medium", "Hard"];
const NEW_CATEGORY = "__baru__";

const inputClass = "w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100";
const labelClass = "mb-1.5 block text-sm font-bold text-stone-800";

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function AdminKuis({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState<Tab>("flowchart");
  return (
    <main className="mx-auto max-w-6xl px-5 pb-28 pt-8 lg:px-8">
      <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-stone-500 hover:text-stone-900">← Kembali ke Dashboard</button>
      <h1 className="font-display text-3xl font-extrabold text-stone-900">Kelola Latihan & Kuis</h1>
      <div className="mt-6 inline-flex rounded-2xl border border-stone-200 bg-white p-1.5 shadow-sm">
        <button type="button" onClick={() => setTab("flowchart")} className={`rounded-xl px-5 py-2.5 text-sm font-bold ${tab === "flowchart" ? "bg-stone-900 text-white" : "text-stone-500"}`}>Latihan Susun Flowchart</button>
        <button type="button" onClick={() => setTab("evaluasi")} className={`rounded-xl px-5 py-2.5 text-sm font-bold ${tab === "evaluasi" ? "bg-stone-900 text-white" : "text-stone-500"}`}>Evaluasi Akhir (Pilihan Ganda)</button>
      </div>
      <div className="mt-8">{tab === "flowchart" ? <FlowchartPanel /> : <EvaluasiPanel />}</div>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Latihan Susun Flowchart
// ---------------------------------------------------------------------------
const emptyFlowForm = (): FlowchartInput => ({
  kategori: "", kategoriJudul: "", kategoriSubjudul: "", title: "", difficulty: "Easy",
  steps: [{ text: "Mulai", shape: "terminator" }, { text: "", shape: "process" }, { text: "Selesai", shape: "terminator" }],
});

function FlowchartPanel() {
  const [items, setItems] = useState<FlowchartAdminItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FlowchartInput>(emptyFlowForm());
  const [categoryChoice, setCategoryChoice] = useState<string>(NEW_CATEGORY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setError("");
    try { setItems(await flowchartApi.getAll()); }
    catch (e) { setError(errorMessage(e, "Gagal memuat latihan flowchart.")); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const categories = items.reduce<{ id: string; title: string; subtitle: string }[]>((list, it) => {
    if (!list.some((c) => c.id === it.kategori)) list.push({ id: it.kategori, title: it.kategoriJudul, subtitle: it.kategoriSubjudul });
    return list;
  }, []);

  const openCreate = (kategori?: string) => {
    const base = emptyFlowForm();
    const cat = categories.find((c) => c.id === kategori);
    if (cat) { base.kategori = cat.id; base.kategoriJudul = cat.title; base.kategoriSubjudul = cat.subtitle; }
    setCategoryChoice(cat ? cat.id : categories[0] ? NEW_CATEGORY : NEW_CATEGORY);
    setEditingId(null); setForm(base); setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openEdit = (item: FlowchartAdminItem) => {
    setEditingId(item.id); setCategoryChoice(item.kategori);
    setForm({ kategori: item.kategori, kategoriJudul: item.kategoriJudul, kategoriSubjudul: item.kategoriSubjudul, title: item.title, difficulty: item.difficulty, steps: item.steps.map((s) => ({ ...s })) });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const chooseCategory = (value: string) => {
    setCategoryChoice(value);
    if (value === NEW_CATEGORY) { setForm((f) => ({ ...f, kategori: "", kategoriJudul: "", kategoriSubjudul: "" })); return; }
    const cat = categories.find((c) => c.id === value);
    if (cat) setForm((f) => ({ ...f, kategori: cat.id, kategoriJudul: cat.title, kategoriSubjudul: cat.subtitle }));
  };

  const setStep = (index: number, patch: Partial<FlowchartInput["steps"][number]>) =>
    setForm((f) => ({ ...f, steps: f.steps.map((s, i) => (i === index ? { ...s, ...patch } : s)) }));
  const moveStep = (index: number, dir: number) => setForm((f) => {
    const target = index + dir;
    if (target < 0 || target >= f.steps.length) return f;
    const steps = [...f.steps];
    [steps[index], steps[target]] = [steps[target], steps[index]];
    return { ...f, steps };
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) { alert("Judul studi kasus wajib diisi."); return; }
    if (categoryChoice === NEW_CATEGORY && !form.kategoriJudul.trim()) { alert("Isi nama kategori baru."); return; }
    if (form.steps.length < 3 || form.steps.some((s) => !s.text.trim())) { alert("Minimal 3 langkah dan semua teks langkah wajib diisi."); return; }
    setSaving(true);
    try {
      if (editingId !== null) await flowchartApi.update(editingId, form);
      else await flowchartApi.create(form);
      await load();
      setShowForm(false); setEditingId(null);
    } catch (err) { alert(errorMessage(err, "Gagal menyimpan latihan.")); }
    finally { setSaving(false); }
  };

  const handleDelete = async (item: FlowchartAdminItem) => {
    if (!confirm(`Hapus studi kasus "${item.title}"? Progres siswa pada kasus ini ikut terhapus.`)) return;
    try { await flowchartApi.remove(item.id); await load(); }
    catch (err) { alert(errorMessage(err, "Gagal menghapus latihan.")); }
  };

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="font-display text-2xl font-extrabold text-stone-900">Studi Kasus Susun Flowchart</h2>
          <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-extrabold text-violet-700">{items.length} studi kasus</span>
        </div>
        <button type="button" onClick={() => openCreate()} className="rounded-2xl bg-purple-500 px-6 py-3 font-bold text-white shadow-lg shadow-purple-500/25 hover:bg-purple-600">+ Tambah Studi Kasus</button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="mt-6 rounded-3xl border border-violet-200 bg-violet-50/70 p-6 shadow-sm sm:p-7">
          <h3 className="font-display text-xl font-extrabold text-violet-950">{editingId !== null ? "Edit Studi Kasus" : "Tambah Studi Kasus Baru"}</h3>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div>
              <label className={labelClass}>Kategori materi</label>
              <select className={inputClass} value={categoryChoice} onChange={(e) => chooseCategory(e.target.value)}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                <option value={NEW_CATEGORY}>+ Kategori baru…</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Tingkat kesulitan</label>
              <select className={inputClass} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as Difficulty })}>
                {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            {categoryChoice === NEW_CATEGORY && <>
              <div><label className={labelClass}>Nama kategori baru</label><input className={inputClass} value={form.kategoriJudul} onChange={(e) => setForm({ ...form, kategoriJudul: e.target.value })} placeholder="Contoh: Fungsi" /></div>
              <div><label className={labelClass}>Deskripsi singkat kategori</label><input className={inputClass} value={form.kategoriSubjudul} onChange={(e) => setForm({ ...form, kategoriSubjudul: e.target.value })} placeholder="Contoh: Memecah program menjadi bagian kecil" /></div>
            </>}
            <div className="md:col-span-2">
              <label className={labelClass}>Judul studi kasus</label>
              <input className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Contoh: Menentukan kelulusan" />
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between"><label className={labelClass + " mb-0"}>Langkah flowchart (urutan benar)</label><span className="text-xs font-bold text-stone-500">{form.steps.length} langkah · Easy 5–6, Medium 7–9, Hard 10–12</span></div>
            <div className="space-y-2">
              {form.steps.map((step, i) => (
                <div key={i} className="grid grid-cols-[2rem_1fr] items-center gap-2 rounded-2xl border border-violet-100 bg-white p-3 sm:grid-cols-[2rem_1fr_13rem_auto]">
                  <span className="grid size-8 place-items-center rounded-lg bg-violet-100 text-xs font-extrabold text-violet-700">{i + 1}</span>
                  <input className={inputClass} value={step.text} onChange={(e) => setStep(i, { text: e.target.value })} placeholder="Teks langkah" />
                  <select className={inputClass + " col-span-2 sm:col-span-1"} value={step.shape} onChange={(e) => setStep(i, { shape: e.target.value as FlowShape })}>
                    {SHAPES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                  <div className="col-span-2 flex justify-end gap-2 sm:col-span-1">
                    <button type="button" onClick={() => moveStep(i, -1)} className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-sm font-bold text-violet-600">↑</button>
                    <button type="button" onClick={() => moveStep(i, 1)} className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-sm font-bold text-violet-600">↓</button>
                    <button type="button" onClick={() => setForm((f) => ({ ...f, steps: f.steps.filter((_, k) => k !== i) }))} className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-sm font-bold text-rose-600">✕</button>
                  </div>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setForm((f) => ({ ...f, steps: [...f.steps, { text: "", shape: "process" }] }))} className="mt-3 text-sm font-bold text-violet-600">+ Tambah langkah</button>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button type="submit" disabled={saving} className="rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white disabled:opacity-50">{saving ? "Menyimpan..." : "Simpan studi kasus"}</button>
            <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }} className="rounded-xl border border-stone-200 bg-white px-6 py-3 text-sm font-bold text-stone-600">Batal</button>
          </div>
        </form>
      )}

      {loading && <div className="mt-8 rounded-2xl bg-white p-6 text-center font-bold text-stone-500">Memuat…</div>}
      {error && <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">{error}</div>}
      {!loading && !error && items.length === 0 && (
        <div className="mt-8 rounded-3xl border border-dashed border-violet-200 bg-white p-10 text-center">
          <div className="font-display text-lg font-extrabold text-stone-800">Belum ada studi kasus</div>
          <p className="mt-1 text-sm text-stone-500">Klik “Tambah Studi Kasus” untuk membuat latihan susun flowchart pertama.</p>
        </div>
      )}

      <div className="mt-8 space-y-6">
        {categories.map((cat) => {
          const list = items.filter((it) => it.kategori === cat.id);
          return (
            <div key={cat.id} className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><div className="font-display text-lg font-extrabold text-stone-900">{cat.title}</div><div className="text-sm text-stone-500">{cat.subtitle}</div></div>
                <button type="button" onClick={() => openCreate(cat.id)} className="rounded-xl border border-violet-200 px-4 py-2 text-sm font-bold text-violet-700 hover:bg-violet-50">+ Kasus pada kategori ini</button>
              </div>
              <div className="mt-4 divide-y divide-stone-100">
                {list.map((it, idx) => (
                  <div key={it.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-violet-600">STUDI KASUS {idx + 1} · {it.difficulty.toUpperCase()} · {it.steps.length} LANGKAH</div>
                      <div className="font-bold text-stone-900">{it.title}</div>
                      <div className="mt-1 line-clamp-1 text-xs text-stone-500">{it.steps.map((s) => s.text).join(" → ")}</div>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => openEdit(it)} className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm font-bold text-stone-700">Edit</button>
                      <button type="button" onClick={() => handleDelete(it)} className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm font-bold text-rose-600">Hapus</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Evaluasi Akhir (pilihan ganda)
// ---------------------------------------------------------------------------
const emptyQuizForm = { q: "", optionA: "", optionB: "", optionC: "", optionD: "", correct: 0, explanation: "" };

function EvaluasiPanel() {
  const [questions, setQuestions] = useState<QuizQuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyQuizForm);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setError("");
    try { setQuestions(await quizApi.getAll()); }
    catch (e) { setError(errorMessage(e, "Gagal memuat soal evaluasi.")); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditingId(null); setForm(emptyQuizForm); setShowForm(true); };
  const openEdit = (item: QuizQuestionItem) => {
    setEditingId(item.id);
    setForm({ q: item.q, optionA: item.optionA, optionB: item.optionB, optionC: item.optionC, optionD: item.optionD, correct: item.correct, explanation: item.explanation || "" });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.q.trim() || !form.optionA.trim() || !form.optionB.trim() || !form.optionC.trim() || !form.optionD.trim()) {
      alert("Pertanyaan dan semua pilihan (A, B, C, D) wajib diisi!"); return;
    }
    setSubmitting(true);
    try {
      if (editingId !== null) await quizApi.update(editingId, form);
      else await quizApi.create(form);
      await load();
      setShowForm(false); setEditingId(null); setForm(emptyQuizForm);
    } catch (err) { alert(errorMessage(err, "Gagal menyimpan soal kuis.")); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (id: number, nomor: number) => {
    if (!confirm(`Yakin ingin menghapus Soal #${nomor}?`)) return;
    try { await quizApi.remove(id); await load(); if (editingId === id) { setShowForm(false); setEditingId(null); } }
    catch (err) { alert(errorMessage(err, "Gagal menghapus soal kuis.")); }
  };

  const optionLabels = ["A", "B", "C", "D"];
  const optionKeys = ["optionA", "optionB", "optionC", "optionD"] as const;

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="font-display text-2xl font-extrabold text-stone-900">Soal Evaluasi Akhir</h2>
          <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-extrabold text-violet-700">{questions.length} soal aktif</span>
        </div>
        <button type="button" onClick={openCreate} className="rounded-2xl bg-purple-500 px-6 py-3 font-bold text-white shadow-lg shadow-purple-500/25 hover:bg-purple-600">+ Tambah Soal Baru</button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="mt-6 rounded-3xl border border-violet-200 bg-violet-50/70 p-6 shadow-sm sm:p-7">
          <h3 className="font-display text-xl font-extrabold text-violet-950">{editingId !== null ? "Edit Soal Kuis" : "Tambah Soal Kuis Baru"}</h3>
          <div className="mt-5 space-y-4">
            <div><label className={labelClass}>Pertanyaan</label><textarea className={inputClass} rows={3} value={form.q} onChange={(e) => setForm({ ...form, q: e.target.value })} /></div>
            <div className="grid gap-4 md:grid-cols-2">
              {optionKeys.map((key, i) => (
                <div key={key}>
                  <label className={labelClass}>Pilihan {optionLabels[i]}</label>
                  <input className={inputClass} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
                </div>
              ))}
            </div>
            <div>
              <label className={labelClass}>Kunci jawaban</label>
              <select className={inputClass} value={form.correct} onChange={(e) => setForm({ ...form, correct: Number(e.target.value) })}>
                {optionLabels.map((label, i) => <option key={label} value={i}>{label}</option>)}
              </select>
            </div>
            <div><label className={labelClass}>Penjelasan (ditampilkan setelah evaluasi selesai)</label><textarea className={inputClass} rows={2} value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} /></div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="submit" disabled={submitting} className="rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white disabled:opacity-50">{submitting ? "Menyimpan..." : "Simpan soal"}</button>
            <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }} className="rounded-xl border border-stone-200 bg-white px-6 py-3 text-sm font-bold text-stone-600">Batal</button>
          </div>
        </form>
      )}

      {loading && <div className="mt-8 rounded-2xl bg-white p-6 text-center font-bold text-stone-500">Memuat…</div>}
      {error && <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">{error}</div>}
      {!loading && !error && questions.length === 0 && (
        <div className="mt-8 rounded-3xl border border-dashed border-violet-200 bg-white p-10 text-center"><div className="font-display text-lg font-extrabold text-stone-800">Belum ada soal evaluasi</div></div>
      )}

      <div className="mt-8 space-y-4">
        {questions.map((item, index) => {
          const opts = [item.optionA, item.optionB, item.optionC, item.optionD];
          return (
            <article key={item.id} className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-extrabold text-violet-600">SOAL {index + 1}</span>
                <div className="flex gap-2">
                  <button type="button" onClick={() => openEdit(item)} className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm font-bold text-stone-700">Edit</button>
                  <button type="button" onClick={() => handleDelete(item.id, index + 1)} className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm font-bold text-rose-600">Hapus</button>
                </div>
              </div>
              <h3 className="mt-2 font-bold text-stone-900">{item.q}</h3>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {opts.map((opt, i) => (
                  <div key={i} className={`rounded-xl border p-3 text-sm ${item.correct === i ? "border-emerald-300 bg-emerald-50 font-bold text-emerald-800" : "border-stone-200 bg-stone-50 text-stone-700"}`}>{optionLabels[i]}. {opt}</div>
                ))}
              </div>
              {item.explanation && <p className="mt-3 text-sm text-stone-500"><strong>Penjelasan:</strong> {item.explanation}</p>}
            </article>
          );
        })}
      </div>
    </section>
  );
}
