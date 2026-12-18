import { useId } from "react";

import { BolunmusMetin } from "./BolunmusMetin";
import { Ikon } from "./Ikon";
import { UstSeritBasligi } from "./UstSeritBasligi";

// Bölüm başlığı (h2): solda marka renkli kısa bir çubukla öne çıkar.
const BASLIK_SINIFI = {
  // Sayfa başlığı üst şeritte (deneme/ui-ux): şeride sığacak boyda.
  // 195: tuvaldeki üst bar başlığı gibi büyük ve kalın.
  1: "font-heading text-heading-lg font-bold",
  // tasarim-kurallari-yoksay: BaslikIpucu kendi düzeyli başlığını kurar (ipucu kutusu başlığın yanında).
  2: "font-heading text-heading-md before:h-5 before:w-1 before:bg-baslik-cizgi",
} as const;

// Kutunun yeri: başlığın altında (sayfa başlığı ince üst şeritte durduğu için
// orada da aşağı açılır).
const KUTU_YERI = {
  1: "top-full left-0 mt-2 translate-y-1 group-focus-within/ipucu:translate-y-0 group-hover/ipucu:translate-y-0",
  2: "top-full left-0 mt-2 translate-y-1 group-focus-within/ipucu:translate-y-0 group-hover/ipucu:translate-y-0",
} as const;

// Kutunun başlığa bakan ucu: sağda açılınca solda, altta açılınca üstte.
const UC_YERI = {
  1: "-top-1 left-5",
  2: "-top-1 left-5",
} as const;

/**
 * Sayfa (h1) ya da bölüm (h2) başlığı ve açıklama ipucu. Açıklama sayfada yer
 * kaplamaz; fare başlığın üzerine gelince ya da klavyeyle başlığa gelinince
 * (Tab) başlığın altında küçük bir kutuda görünür. Sayfa başlığı üst şeride
 * taşınır (components/UstSeritBasligi.tsx). Ekran okuyucu açıklamayı başlığın tanımı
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
  const icerik = (
    <div className="group/ipucu relative w-fit">
      <Baslik
        tabIndex={0}
        aria-describedby={kimlik}
        className={`inline-flex cursor-help items-center gap-2 text-baslik ${BASLIK_SINIFI[duzey]}`}
      >
        <span>
          <BolunmusMetin metin={baslik} />
        </span>
        <span className="text-muted-foreground transition-colors duration-200 group-hover/ipucu:text-foreground group-focus-within/ipucu:text-foreground">
          <Ikon ad="bilgi" className={duzey === 1 ? "size-5" : "size-4"} />
        </span>
      </Baslik>
      <div
        id={kimlik}
        role="tooltip"
        className={`invisible absolute z-30 w-80 rounded-md bg-secili p-3.5 text-body-sm text-secili-yazi opacity-0 shadow-md transition-[opacity,translate,visibility] duration-200 ease-out group-focus-within/ipucu:visible group-focus-within/ipucu:opacity-100 group-hover/ipucu:visible group-hover/ipucu:opacity-100 motion-reduce:transition-none ${KUTU_YERI[duzey]}`}
      >
        {/* Kutunun başlığa bakan ucu */}
        <span
          aria-hidden="true"
          className={`absolute size-2.5 rotate-45 bg-secili ${UC_YERI[duzey]}`}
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
  // Sayfa başlığı bütün ekranlarda üst şeritte (deneme/ui-ux).
  return duzey === 1 ? <UstSeritBasligi>{icerik}</UstSeritBasligi> : icerik;
}
