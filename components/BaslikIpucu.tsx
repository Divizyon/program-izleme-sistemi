import { useId } from "react";

import { Ikon } from "./Ikon";

// Bölüm başlığı (h2): solda marka renkli kısa bir çubukla öne çıkar.
const BASLIK_SINIFI = {
  1: "font-heading text-heading-lg",
  2: "font-heading text-heading-md before:h-5 before:w-1 before:rounded-full before:bg-primary",
} as const;

/**
 * Sayfa (h1) ya da bölüm (h2) başlığı ve açıklama ipucu. Açıklama sayfada yer
 * kaplamaz; fare başlığın üzerine gelince ya da klavyeyle başlığa gelinince
 * (Tab) küçük bir kutuda görünür. Ekran okuyucu açıklamayı başlığın tanımı
 * olarak okur. Yalnızca CSS ile açılır; JavaScript gerektirmez.
 */
export function BaslikIpucu({
  baslik,
  aciklama,
  duzey = 1,
}: {
  baslik: string;
  /** Her öğe ayrı bir paragraf. */
  aciklama: readonly string[];
  /** 1: sayfa başlığı (varsayılan), 2: bölüm başlığı. */
  duzey?: 1 | 2;
}) {
  const kimlik = useId();
  const Baslik = duzey === 1 ? "h1" : "h2";
  return (
    <div className="group/ipucu relative">
      <Baslik
        tabIndex={0}
        aria-describedby={kimlik}
        className={`inline-flex cursor-help items-center gap-2 rounded-lg text-foreground ${BASLIK_SINIFI[duzey]}`}
      >
        {baslik}
        <span className="text-muted-foreground transition-colors duration-200 group-hover/ipucu:text-foreground group-focus-within/ipucu:text-foreground">
          <Ikon ad="bilgi" className={duzey === 1 ? "size-5" : "size-4"} />
        </span>
      </Baslik>
      <div
        id={kimlik}
        role="tooltip"
        className="invisible absolute top-full left-0 z-30 mt-2 w-80 translate-y-1 rounded-xl bg-foreground p-3.5 text-body-sm text-background opacity-0 shadow-md transition-[opacity,translate,visibility] duration-200 ease-out group-focus-within/ipucu:visible group-focus-within/ipucu:translate-y-0 group-focus-within/ipucu:opacity-100 group-hover/ipucu:visible group-hover/ipucu:translate-y-0 group-hover/ipucu:opacity-100 motion-reduce:transition-none"
      >
        {/* Kutunun başlığa bakan ucu */}
        <span
          aria-hidden="true"
          className="absolute -top-1 left-5 size-2.5 rotate-45 rounded-xs bg-foreground"
        />
        <span className="relative flex flex-col gap-2">
          {aciklama.map((p) => (
            <span key={p} className="block">
              {p}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
