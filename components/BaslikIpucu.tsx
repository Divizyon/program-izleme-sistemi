import { useId } from "react";

import { Ikon } from "./Ikon";

/**
 * Sayfa başlığı (h1) ve açıklama ipucu. Açıklama sayfada yer kaplamaz; fare
 * başlığın üzerine gelince ya da klavyeyle başlığa gelinince (Tab) küçük bir
 * kutuda görünür. Ekran okuyucu açıklamayı başlığın tanımı olarak okur.
 * Yalnızca CSS ile açılır; JavaScript gerektirmez.
 */
export function BaslikIpucu({
  baslik,
  aciklama,
}: {
  baslik: string;
  /** Her öğe ayrı bir paragraf. */
  aciklama: readonly string[];
}) {
  const kimlik = useId();
  return (
    <div className="group/ipucu relative">
      <h1
        tabIndex={0}
        aria-describedby={kimlik}
        className="inline-flex cursor-help items-center gap-2 rounded-lg font-heading text-heading-lg text-foreground"
      >
        {baslik}
        <span className="text-muted-foreground transition-colors duration-200 group-hover/ipucu:text-foreground group-focus-within/ipucu:text-foreground">
          <Ikon ad="bilgi" className="size-5" />
        </span>
      </h1>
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
