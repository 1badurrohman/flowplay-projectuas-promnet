import { useRef } from "react";

export function EditableText({ value, editing, onSave, className = "", as = "p" }: {
  value: string; editing: boolean; onSave: (v: string) => void; className?: string; as?: string;
}) {
  const Tag = as as any;
  return (
    <Tag
      className={`${className} ${editing ? "cursor-text rounded outline-dashed outline-2 outline-violet-400 hover:bg-violet-50" : ""}`}
      contentEditable={editing}
      suppressContentEditableWarning
      onBlur={(e: React.FocusEvent<HTMLElement>) => editing && onSave(e.currentTarget.innerText.trim())}
    >
      {value}
    </Tag>
  );
}

export function shrinkImage(file: File, maxW = 900): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxW / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.75));
    };
    img.src = URL.createObjectURL(file);
  });
}

export function EditableImage({ src, alt = "", editing, onSave, className = "" }: {
  src: string; alt?: string; editing: boolean; onSave: (dataUrl: string) => void; className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="relative">
      <img src={src} alt={alt} className={className} />
      {editing && (
        <>
          <button type="button" onClick={() => input.current?.click()}
            className="absolute right-3 top-3 rounded-xl bg-violet-600 px-3 py-2 text-xs font-bold text-white shadow-lg">
            Ganti gambar
          </button>
          <input ref={input} type="file" accept="image/*" hidden
            onChange={async (e) => { const f = e.target.files?.[0]; if (f) onSave(await shrinkImage(f)); }} />
        </>
      )}
    </div>
  );
}