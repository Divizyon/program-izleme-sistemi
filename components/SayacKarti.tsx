import type { ReactNode } from "react";

/**
 * Sayaç kartı (deneme/ui-ux): beyaz kart; etiket kenar menüsündeki turuncunun
 * düz (metalik olmayan) hâliyle bir hap, altında büyük değer ve yanında kısa
 * ek bilgi. Üzerine gelince kart hafifçe yükselir ve zemine soldan üstten sağ
 * alta açılan hafif turuncu bir geçiş belirir (::before, opaklıkla).
 * Kartlar sırayla belirir (sira × 60 ms). Bir <dl> içinde kullanılır.
 */
export function SayacKarti({
  sira,
  etiket,
  deger,
  ek,
}: {
  sira: number;
  etiket: string;
  deger: ReactNode;
  ek?: ReactNode;
}) {
  return (
    <div
      style={{ animationDelay: `${sira * 60}ms` }}
      className="one-cikan-kart bento-kart relative isolate flex flex-col items-start gap-2 rounded-2xl border border-border bg-card p-3.5 shadow-card transition-[translate,box-shadow] duration-200 ease-out before:absolute before:inset-0 before:-z-10 before:rounded-2xl before:bg-linear-to-br before:from-brand/5 before:to-brand/25 before:opacity-0 before:transition-opacity before:duration-200 before:ease-out hover:-translate-y-0.5 hover:shadow-md hover:before:opacity-100 motion-safe:animate-belir motion-reduce:transition-none motion-reduce:before:transition-none"
    >
      <dt className="rounded-full bg-brand px-2.5 py-0.5 font-heading text-heading-sm text-primary-foreground">
        {etiket}
      </dt>
      <dd className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-heading text-heading-lg text-foreground tabular-nums">
          {deger}
        </span>
        {ek && (
          <span className="text-body-sm text-muted-foreground tabular-nums">
            {ek}
          </span>
        )}
      </dd>
    </div>
  );
}
