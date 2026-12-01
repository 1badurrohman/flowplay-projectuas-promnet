import { useEffect, useMemo, useState } from "react";
import { EditableText, EditableImage, shrinkImage } from "./Editable";


export type Question = { id?: number; q: string; options: string[]; answer?: number; explain?: string };
export type Topic = {
  id: string; // kode subbab, mis. "1.1"
  dbId?: number; // id_materi di database
  bab: string; babTitle: string; babSubtitle: string; order?: number;
  title: string;
  summary: string;
  explanation: string;
  points: string[];
  pointGroups?: { title: string; items: string[] }[];
  example: string;
  task: string;
  steps: string[];
  questions: Question[];
  images?: string[];
};
export type Chapter = { id: string; title: string; subtitle: string; topics: Topic[] };

// Mengelompokkan daftar subbab dari API (sudah terurut) menjadi bab.
export function buildChapters(topics: Topic[]): Chapter[] {
  const result: Chapter[] = [];
  topics.forEach((t) => {
    let chapter = result.find((c) => c.id === t.bab);
    if (!chapter) { chapter = { id: t.bab, title: t.babTitle, subtitle: t.babSubtitle, topics: [] }; result.push(chapter); }
    chapter.topics.push(t);
  });
  return result;
}

export function MateriCatalog({ chapters, completedTopicIds, onOpen, isEditor = false, onAddTopic, onAddChapter }: { chapters: Chapter[]; completedTopicIds: string[]; onOpen: (index: number) => void; isEditor?: boolean; onAddTopic?: (chapter: Chapter) => void; onAddChapter?: () => void }) {
 const total = chapters.reduce((n,c)=>n+c.topics.length,0);
 const percent = total ? Math.round(completedTopicIds.length/total*100) : 0;
 return <main className="mx-auto max-w-7xl px-5 pb-28 pt-9 lg:px-8">
  <section className="galaxy-hero rounded-[2rem] p-7 text-white shadow-xl md:p-10">
   <div className="text-xs font-extrabold tracking-[.2em] text-white/75">MATERI FLOWPLAY</div>
   <h1 className="mt-3 max-w-2xl font-display text-3xl font-extrabold md:text-4xl">Belajar Algoritma dan Flowchart</h1>
   <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80">Baca materinya, coba latihannya, lalu jawab kuis di setiap subbab.</p>
   <div className="mt-7 max-w-lg"><div className="mb-2 flex justify-between text-xs font-bold"><span>{completedTopicIds.length} dari {total} subbab selesai</span><span>{percent}%</span></div><div className="h-2.5 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-white" style={{width:`${percent}%`}}/></div></div>
  </section>
   <div className="mt-8 grid gap-7">
   {chapters.map((chapter,ci)=><section key={chapter.id} className="rounded-[2rem] border border-violet-100 bg-white/90 p-5 shadow-sm md:p-7">
    <div className="flex flex-wrap items-start gap-4">
     <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-sky-400 font-display text-xl font-extrabold text-white shadow-lg">{chapter.id}</div>
     <div className="min-w-0 flex-1"><div className="text-xs font-extrabold tracking-[.18em] text-violet-500">BAB {chapter.id}</div><h2 className="mt-1 font-display text-2xl font-extrabold text-slate-900">{chapter.title}</h2><p className="mt-1 text-sm text-slate-500">{chapter.subtitle}</p></div>
     <span className="rounded-full bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-600">{chapter.topics.length} subbab</span>
    </div>
    <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
     {chapter.topics.map((topic,ti)=>{const index=chapters.slice(0,ci).reduce((n,c)=>n+c.topics.length,0)+ti; const done=completedTopicIds.includes(topic.id); const locked=isEditor?false:(ti>0 && !completedTopicIds.includes(chapter.topics[ti-1].id)); return <button key={topic.id} disabled={locked} onClick={()=>onOpen(index)} className={`group rounded-2xl border p-4 text-left transition ${locked?"cursor-not-allowed border-slate-200 bg-slate-100/80 opacity-65":"border-violet-100 bg-gradient-to-br from-white to-violet-50/70 hover:-translate-y-1 hover:border-violet-300 hover:shadow-lg"}`}>
      <div className="flex items-center justify-between"><span className="rounded-lg bg-violet-100 px-2.5 py-1 text-xs font-extrabold text-violet-700">{topic.id}</span><span className={`text-xs font-extrabold ${done?"text-emerald-600":locked?"text-slate-500":"text-violet-600"}`}>{done?"✓ Selesai":locked?"🔒 Terkunci":"Pelajari →"}</span></div>
      <h3 className="mt-4 font-display text-base font-extrabold leading-snug text-slate-900 group-hover:text-violet-700">{topic.title}</h3>
      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">{topic.summary}</p>
      <div className="mt-4 flex items-center gap-2 text-[11px] font-bold text-violet-500">{locked?"Selesaikan subbab sebelumnya dulu":<><span>Materi</span><span>•</span><span>Latihan</span><span>•</span><span>Kuis</span></>}</div>
     </button>})}
    </div>
    {isEditor && <button onClick={()=>onAddTopic?.(chapter)} className="mt-4 rounded-xl border-2 border-dashed border-violet-300 px-4 py-2.5 text-sm font-bold text-violet-600 hover:bg-violet-50">+ Tambah subbab pada bab ini</button>}
   </section>)}
   {isEditor && <button onClick={()=>onAddChapter?.()} className="rounded-[2rem] border-2 border-dashed border-violet-300 p-5 text-sm font-extrabold text-violet-600 hover:bg-violet-50">+ Tambah bab baru</button>}
  </div>
 </main>;
}

export function MateriReader({ chapters, index, completedTopicIds, onBack, onComplete, isEditor = false, onSaveTopic, onDeleteTopic, onCheckAnswer, onCheckActivity }: {
 chapters: Chapter[]; index: number; completedTopicIds: string[]; onBack: () => void;
 onComplete: (dbId: number, topicId: string, answers: Record<string, number>, order: string[]) => Promise<void>;
 isEditor?: boolean;
 onSaveTopic?: (topic: Topic) => Promise<void>;
 onDeleteTopic?: (topic: Topic) => Promise<void>;
 onCheckAnswer: (dbId: number, questionId: number, answer: number) => Promise<{ correct: boolean; explanation?: string }>;
 onCheckActivity: (dbId: number, order: string[]) => Promise<boolean>;
}) {
 const flat = useMemo(()=>chapters.flatMap(c=>c.topics.map(t=>({...t,chapter:c}))),[chapters]);
 const baseTopic = flat[index] || flat[0];
 const [editing,setEditing] = useState(false);
 const [draft,setDraft] = useState<Partial<Topic>>({});
 const [saving,setSaving] = useState(false);
 const topic = { ...baseTopic, ...(editing ? draft : {}) };
 const images = topic.images ?? [];
 const hasAside = topic.chapter.id !== "01"; // Bab 1 (Algoritma) tanpa ilustrasi; materi dipusatkan di tengah

 const [answers,setAnswers] = useState<Record<number,number>>({});
 const [checked,setChecked] = useState<Record<number,boolean>>({});
 const [wrongAttempts,setWrongAttempts] = useState<Record<number,number>>({});
 const [lives,setLives] = useState(3);
 const [mustReview,setMustReview] = useState(false);
 const [activityChecked,setActivityChecked] = useState(false);
 const [explains,setExplains] = useState<Record<number,string>>({});
 const score = topic.questions.filter((_,i)=>checked[i]).length;
 const quizDone = topic.questions.length>0 && topic.questions.every((_,i)=>checked[i]);
 const isDone = completedTopicIds.includes(topic.id);
 const shuffleSteps=(steps:string[])=>{
  const items=[...steps];
  for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}
  return items;
 };
 const [dragItems,setDragItems]=useState<string[]>(()=>shuffleSteps(topic.steps));
 const [dragIndex,setDragIndex]=useState<number|null>(null);
 const stepsKey = topic.steps.join("|");
 useEffect(()=>{ setDragItems(shuffleSteps(topic.steps)); setActivityChecked(false); },[stepsKey]);
 const moveItem=(from:number,to:number)=>{
  if(from===to)return;
  setDragItems(prev=>{const next=[...prev];const [picked]=next.splice(from,1);next.splice(to,0,picked);return next;});
  setActivityChecked(false);
 };
 const [activityOk,setActivityOk]=useState(false);
 const orderedCorrect=activityChecked && activityOk; // hasil pemeriksaan dari backend

 // ---------- fungsi edit ----------
 const set = (patch: Partial<Topic>) => setDraft(d => ({ ...d, ...patch }));
 const setQuestion = (i: number, patch: Partial<Question>) => set({ questions: topic.questions.map((x, k) => k === i ? { ...x, ...patch } : x) });
 const moveStep = (i: number, dir: number) => { const j = i + dir; if (j < 0 || j >= topic.steps.length) return; const next = [...topic.steps]; [next[i], next[j]] = [next[j], next[i]]; set({ steps: next }); };
 const saveEdit = async () => {
  if (!onSaveTopic) return;
  setSaving(true);
  try { const { chapter: _chapter, ...plain } = baseTopic; await onSaveTopic({ ...plain, ...draft } as Topic); setEditing(false); setDraft({}); }
  catch (e) { alert(e instanceof Error ? e.message : "Gagal menyimpan."); }
  finally { setSaving(false); }
 };
 const deleteTopic = async () => {
  if (!onDeleteTopic || !confirm("Hapus subbab ini beserta kuis dan progres siswa pada subbab ini?")) return;
  try { const { chapter: _chapter, ...plain } = baseTopic; await onDeleteTopic(plain as Topic); } catch (e) { alert(e instanceof Error ? e.message : "Gagal menghapus."); }
 };
 const addQuestion = () => set({ questions: [...topic.questions, { q: "Pertanyaan baru", options: ["Opsi A", "Opsi B", "Opsi C", "Opsi D"], answer: 0, explain: "" }] });
 const btn = "rounded-xl px-4 py-2 text-sm font-bold";

 return <main className="mx-auto max-w-5xl px-5 pb-28 pt-8 lg:px-8">
  <button onClick={onBack} className="mb-5 text-sm font-bold text-violet-600 hover:text-violet-800">← Kembali ke daftar materi</button>

  {isEditor && <div className="sticky top-20 z-20 mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-violet-300 bg-white/95 p-3 shadow-lg backdrop-blur">
   <span className="mr-auto text-sm font-bold text-violet-700">{editing ? "Mode edit aktif: klik teks atau gambar untuk mengubah" : "Pratinjau tampilan siswa"}</span>
   {!editing ? <>
    <button onClick={deleteTopic} className={`${btn} border border-rose-200 bg-white text-rose-600`}>Hapus subbab</button>
    <button onClick={() => { setDraft({}); setEditing(true); }} className={`${btn} bg-violet-600 text-white`}>✏️ Edit halaman ini</button>
   </> : <>
    <button onClick={() => { setEditing(false); setDraft({}); }} className={`${btn} border border-slate-200 bg-white text-slate-600`}>Batal</button>
    <button disabled={saving} onClick={saveEdit} className={`${btn} bg-emerald-600 text-white disabled:opacity-50`}>{saving ? "Menyimpan..." : "Simpan perubahan"}</button>
   </>}
  </div>}

  <section className="overflow-hidden rounded-[2rem] border border-violet-100 bg-white shadow-sm">
   <div className="galaxy-hero p-6 text-white md:p-8">
    <div className="text-xs font-extrabold tracking-widest text-white/70">BAB {topic.chapter.id} · SUBBAB {topic.id}</div>
    <EditableText as="h1" value={topic.title} editing={editing} onSave={v => set({ title: v })} className="mt-2 font-display text-3xl font-extrabold" />
    <EditableText as="p" value={topic.summary} editing={editing} onSave={v => set({ summary: v })} className="mt-2 max-w-2xl text-sm text-white/80" />
   </div>
   <div className="p-6 md:p-8">
    <section className={`grid items-start gap-6 ${!hasAside ? "grid-cols-1" : "lg:grid-cols-[1.05fr_.95fr]"}`}>
      <div className={!hasAside ? "mx-auto w-full max-w-3xl text-left" : ""}>
        <div className="mb-3 text-xs font-extrabold tracking-widest text-violet-600">MATERI</div>
        <EditableText as="p" value={topic.explanation} editing={editing} onSave={v => set({ explanation: v })} className="mb-4 text-sm leading-7 text-slate-600 text-left" />

        {topic.pointGroups ? (
          <div className="space-y-5">
            {topic.pointGroups.map((group, gi) => (
              <div key={gi}>
                <EditableText as="h3" value={group.title} editing={editing} onSave={v => set({ pointGroups: topic.pointGroups!.map((g, k) => k === gi ? { ...g, title: v } : g) })} className="mb-2 text-sm font-bold text-slate-800" />
                <ul className="space-y-2.5">
                  {group.items.map((p, ii) => (
                    <li key={ii} className="flex gap-3 text-sm leading-relaxed text-slate-700">
                      <span className="mt-1 text-violet-500">✦</span>
                      <EditableText as="span" value={p} editing={editing} className="flex-1"
                        onSave={v => set({ pointGroups: topic.pointGroups!.map((g, k) => k === gi ? { ...g, items: g.items.map((x, m) => m === ii ? v : x) } : g) })} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <ul className="space-y-3">
            {topic.points.map((p, i) => <li key={i} className="flex gap-3 text-sm leading-relaxed text-slate-700">
              <span className="mt-1 text-violet-500">✦</span>
              <EditableText as="span" value={p} editing={editing} className="flex-1" onSave={v => set({ points: topic.points.map((x, k) => k === i ? v : x) })} />
              {editing && <button onClick={() => set({ points: topic.points.filter((_, k) => k !== i) })} className="text-xs font-bold text-rose-500">✕</button>}
            </li>)}
            {editing && <li><button onClick={() => set({ points: [...topic.points, "Poin baru, klik untuk mengubah"] })} className="text-sm font-bold text-violet-600">+ Tambah poin</button></li>}
          </ul>
        )}

        <div className="mt-5 rounded-2xl border border-sky-100 bg-sky-50/70 p-5">
          <div className="text-xs font-extrabold tracking-widest text-sky-700">CONTOH</div>
          <EditableText as="p" value={topic.example} editing={editing} onSave={v => set({ example: v })} className="mt-2 text-sm leading-7 text-slate-700" />
        </div>
      </div>

      {hasAside && (
        <aside className="rounded-2xl border border-violet-200 bg-violet-50/50 p-3">
          <div className="mb-3 text-xs font-extrabold tracking-widest text-violet-700">GAMBAR</div>
          <div className="space-y-4">
            {images.map((imgSrc, imgIndex) => (
              <div key={imgIndex} className="overflow-hidden rounded-xl border border-violet-100 bg-white p-2 shadow-sm">
                <EditableImage src={imgSrc} alt={`Ilustrasi ${topic.title} ${imgIndex + 1}`} editing={editing}
                  onSave={d => set({ images: images.map((x, k) => k === imgIndex ? d : x) })} className="max-h-80 w-full rounded-lg object-contain" />
                {editing && <button onClick={() => set({ images: images.filter((_, k) => k !== imgIndex) })} className="mt-2 text-xs font-bold text-rose-600">Hapus gambar</button>}
              </div>
            ))}
            {editing && <label className="block cursor-pointer rounded-xl border-2 border-dashed border-violet-300 p-4 text-center text-sm font-bold text-violet-600">
              + Tambah gambar
              <input type="file" accept="image/*" hidden onChange={async e => { const f = e.target.files?.[0]; if (f) set({ images: [...images, await shrinkImage(f)] }); e.target.value = ""; }} />
            </label>}
          </div>
        </aside>
      )}
    </section>

    <section className="mt-8 rounded-2xl border border-violet-100 bg-violet-50/60 p-5">
     <div className="flex flex-wrap items-center justify-between gap-2"><div><div className="text-xs font-extrabold tracking-widest text-violet-600">LATIHAN DRAG & DROP</div>
      <EditableText as="h2" value={topic.task} editing={editing} onSave={v => set({ task: v })} className="mt-1 font-display text-xl font-extrabold text-slate-900" /></div>
      <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-violet-600">Seret untuk mengurutkan</span></div>
     {editing ? <>
      <p className="mt-2 text-sm text-slate-500">Urutan di sini adalah <strong>jawaban yang benar</strong>. Siswa akan melihatnya dalam keadaan diacak.</p>
      <div className="mt-4 grid gap-2">{topic.steps.map((step, i) => <div key={i} className="flex items-center gap-3 rounded-xl border border-violet-200 bg-white p-3 text-sm font-semibold text-slate-700 shadow-sm">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-violet-100 text-violet-700">{i + 1}</span>
        <EditableText as="span" value={step} editing className="flex-1" onSave={v => set({ steps: topic.steps.map((x, k) => k === i ? v : x) })} />
        <button onClick={() => moveStep(i, -1)} className="text-violet-500">↑</button>
        <button onClick={() => moveStep(i, 1)} className="text-violet-500">↓</button>
        <button onClick={() => set({ steps: topic.steps.filter((_, k) => k !== i) })} className="text-xs font-bold text-rose-500">✕</button>
      </div>)}</div>
      <button onClick={() => set({ steps: [...topic.steps, "Langkah baru"] })} className="mt-3 text-sm font-bold text-violet-600">+ Tambah langkah</button>
     </> : <>
      <p className="mt-2 text-sm text-slate-500">Seret kartu (atau tekan tombol ▲ ▼ di HP) ke posisi yang benar sampai alurnya sesuai materi. Untuk percabangan, letakkan cabang Ya lebih dulu, baru Tidak.</p>
      <div className="mt-4 grid gap-2">{dragItems.map((step,i)=><div key={step} draggable onDragStart={()=>setDragIndex(i)} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(dragIndex!==null)moveItem(dragIndex,i);setDragIndex(null);}} onDragEnd={()=>setDragIndex(null)} className="flex cursor-grab items-center gap-3 rounded-xl border border-violet-200 bg-white p-3 text-sm font-semibold text-slate-700 shadow-sm active:cursor-grabbing"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-violet-100 text-violet-700">{i+1}</span><span className="flex-1">{step}</span><span className="hidden text-lg text-violet-400 sm:inline">⠿</span><span className="flex shrink-0 gap-1.5"><button type="button" aria-label="Naikkan langkah" disabled={i===0} onClick={()=>moveItem(i,i-1)} className="grid size-10 place-items-center rounded-lg border border-violet-200 bg-violet-50 text-sm font-extrabold text-violet-700 disabled:opacity-30">▲</button><button type="button" aria-label="Turunkan langkah" disabled={i===dragItems.length-1} onClick={()=>moveItem(i,i+1)} className="grid size-10 place-items-center rounded-lg border border-violet-200 bg-violet-50 text-sm font-extrabold text-violet-700 disabled:opacity-30">▼</button></span></div>)}</div>
      <div className="mt-4 flex flex-wrap gap-2"><button onClick={()=>{setDragItems(shuffleSteps(topic.steps));setActivityChecked(false)}} className="rounded-xl border border-violet-200 bg-white px-4 py-2.5 text-sm font-bold text-violet-700">Acak ulang</button><button onClick={async()=>{try{const ok=await onCheckActivity(topic.dbId!,dragItems);setActivityOk(ok);setActivityChecked(true);}catch(e){alert(e instanceof Error?e.message:"Gagal memeriksa urutan.");}}} className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white">Periksa urutan</button></div>
      {activityChecked&&<div className={`mt-3 rounded-xl p-3 text-sm font-semibold ${orderedCorrect?"bg-emerald-50 text-emerald-700":"bg-rose-50 text-rose-700"}`}>{orderedCorrect?"Mantap, urutannya sudah benar!":"Urutannya belum benar. Tekan Acak ulang lalu coba lagi."}</div>}
     </>}
    </section>

    <section className="mt-8"><div className="text-xs font-extrabold tracking-widest text-violet-600">KUIS</div><h2 className="mt-1 font-display text-2xl font-extrabold text-slate-900">Cek pemahamanmu</h2>
     {editing ? <>
      <p className="mt-1 text-sm text-slate-500">Klik teks untuk mengubah. Pilih bulatan di depan opsi untuk menandai jawaban yang benar.</p>
      <div className="mt-5 space-y-4">{topic.questions.map((item, i) => <article key={i} className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between"><div className="text-xs font-extrabold text-violet-500">PERTANYAAN {i + 1}</div>{topic.questions.length > 1 && <button onClick={() => set({ questions: topic.questions.filter((_, k) => k !== i) })} className="text-xs font-bold text-rose-500">Hapus pertanyaan</button>}</div>
        <EditableText as="h3" value={item.q} editing className="mt-2 font-bold leading-relaxed text-slate-800" onSave={v => setQuestion(i, { q: v })} />
        <div className="mt-3 grid gap-2 sm:grid-cols-2">{item.options.map((option, oi) => <div key={oi} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
          <input type="radio" name={`ans-${i}`} checked={item.answer === oi} onChange={() => setQuestion(i, { answer: oi })} />
          <EditableText as="span" value={option} editing className="flex-1" onSave={v => setQuestion(i, { options: item.options.map((o, k) => k === oi ? v : o) })} />
        </div>)}</div>
        <div className="mt-3 text-xs text-slate-500">Penjelasan jawaban:</div>
        <EditableText as="p" value={item.explain ?? ""} editing className="text-xs font-semibold text-emerald-700" onSave={v => setQuestion(i, { explain: v })} />
      </article>)}</div>
      <button onClick={addQuestion} className="mt-3 text-sm font-bold text-violet-600">+ Tambah pertanyaan</button>
     </> : <>
      <p className="mt-1 text-sm text-slate-500">Jawab semua pertanyaan dengan benar untuk menyelesaikan subbab.</p>
      <div className="mt-4 flex items-center justify-between rounded-xl border border-violet-100 bg-violet-50 p-3 text-sm"><strong className="text-violet-800">Nyawa tersisa: {lives}/3</strong><span className="text-slate-500">Jawaban salah mengurangi satu nyawa</span></div>
      {mustReview && <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"><strong>Nyawa habis.</strong> Baca ulang materinya dulu sebelum coba kuis lagi. <button className="ml-2 font-extrabold underline" onClick={()=>{setMustReview(false);setLives(3);setWrongAttempts({});setAnswers({});setChecked({});setActivityChecked(false);window.scrollTo({top:0,behavior:"smooth"});}}>Ulangi materi dari awal</button></div>}
      <div className="mt-5 space-y-4">{topic.questions.map((item,i)=><article key={i} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="text-xs font-extrabold text-violet-500">PERTANYAAN {i+1} DARI {topic.questions.length}</div><h3 className="mt-2 font-bold leading-relaxed text-slate-800">{item.q}</h3><div className="mt-3 grid gap-2 sm:grid-cols-2">{item.options.map((option,oi)=><button key={option} disabled={mustReview || checked[i]} onClick={()=>{setAnswers(prev=>({...prev,[i]:oi}));setChecked(prev=>({...prev,[i]:false}))}} className={`rounded-xl border p-3 text-left text-sm transition ${answers[i]===oi?"border-violet-500 bg-violet-50 text-violet-800 ring-2 ring-violet-100":"border-slate-200 bg-slate-50 text-slate-700 hover:border-violet-300"}`}>{String.fromCharCode(65+oi)}. {option}</button>)}</div>
       <div className="mt-3 flex flex-wrap items-center gap-3"><button disabled={answers[i]===undefined || mustReview || checked[i]} onClick={async()=>{try{const r=await onCheckAnswer(topic.dbId!,item.id!,answers[i]);if(r.correct){setChecked(prev=>({...prev,[i]:true}));setExplains(prev=>({...prev,[i]:r.explanation||""}));}else{const next=(wrongAttempts[i]||0)+1;setWrongAttempts(prev=>({...prev,[i]:next}));setLives(prev=>Math.max(0,prev-1));setAnswers(prev=>({...prev,[i]:undefined as unknown as number}));if(lives<=1)setMustReview(true);}}catch(e){alert(e instanceof Error?e.message:"Gagal memeriksa jawaban.");}}} className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-40">Periksa jawaban</button>{checked[i]&&<span className="text-xs font-semibold text-emerald-600">Benar! {explains[i]}</span>}{!checked[i] && wrongAttempts[i]>0 && !mustReview && <span className="text-xs font-semibold text-rose-600">Belum tepat. Coba lagi! ({wrongAttempts[i]} kali salah)</span>}</div>
      </article>)}</div>
     </>}
    </section>

    {!isEditor && <>
     <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6"><div className="text-sm text-slate-500">Kuis benar: <strong className="text-violet-700">{score}/{topic.questions.length}</strong> · Latihan: <strong className={orderedCorrect?"text-emerald-600":"text-slate-500"}>{orderedCorrect?"Selesai":"Belum selesai"}</strong></div><button disabled={!quizDone||!orderedCorrect||isDone||mustReview} onClick={async()=>{try{const jawaban:Record<string,number>={};topic.questions.forEach((it,i)=>{jawaban[String(it.id)]=answers[i];});await onComplete(topic.dbId!,topic.id,jawaban,dragItems);onBack();}catch(e){alert(e instanceof Error?e.message:"Gagal menyimpan progres.");}}} className="rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-violet-500/20 disabled:cursor-not-allowed disabled:opacity-40">{isDone?"Subbab sudah selesai":"Tandai subbab selesai (+50 XP)"}</button></div>
     {!quizDone||!orderedCorrect?<p className="mt-2 text-right text-xs text-slate-400">Selesaikan latihan drag & drop dan jawab semua kuis dengan benar untuk dapat XP.</p>:null}
    </>}
   </div>
  </section>
 </main>;
}