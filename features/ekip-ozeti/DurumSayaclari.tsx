import { Ikon } from "@/components/Ikon";
import { DURUM_ETIKETLERI, type Durum } from "@/lib/durum";

import type { DurumluEkipOzetiSatiri } from "./ozet";

// Durum rengi yalnızca noktada ve %16 tonlu zeminde (DESIGN_RULES §4).
const NOKTA: Record<Durum, string> = {
  kritik: "bg-destructive",
  sinirda: "bg-warning",
  normal: "bg-success",
};
const ZEMIN: Record<Durum, string> = {
  kritik: "bg-destructive-subtle",
  sinirda: "bg-warning-subtle",
  normal: "bg-success-subtle",
};

const SIRA: readonly Durum[] = ["kritik", "sinirda", "normal"];

/**
 * Tablonun üstündeki sayaçlar: görünen ekip sayısı ve Kritik / Sınırda /
 * Normal dağılımı. Yalnızca tablodaki satırlardan sayılır; yeni bir hesap
 * yoktur (filtre açıkken filtrelenmiş satırlar sayılır).
 */
export function DurumSayaclari({
  satirlar,
}: {
  satirlar: readonly DurumluEkipOzetiSatiri[];
}) {
  const sayi = (d: Durum) => satirlar.filter((s) => s.durum === d).length;

  return (
    <ul
      aria-label="Durum dağılımı"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      <Sayac sira={0} etiket="Ekipler" deger={satirlar.length}>
        <span className="flex size-9 items-center justify-center rounded-xl bg-muted text-foreground">
          <Ikon ad="ekip" />
        </span>
      </Sayac>
      {SIRA.map((d, i) => (
        <Sayac
          key={d}
          sira={i + 1}
          etiket={DURUM_ETIKETLERI[d].metin}
          deger={sayi(d)}
        >
          <span
            className={`flex size-9 items-center justify-center rounded-xl ${ZEMIN[d]}`}
          >
            <span className={`size-2.5 rounded-full ${NOKTA[d]}`} />
          </span>
        </Sayac>
      ))}
    </ul>
  );
}

function Sayac({
  sira,
  etiket,
  deger,
  children,
}: {
  sira: number;
  etiket: string;
  deger: number;
  children: React.ReactNode;
}) {
  return (
    <li
      style={{ animationDelay: `${sira * 60}ms` }}
      className="one-cikan-kart bento-kart relative flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card transition-[translate,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md motion-safe:animate-belir motion-reduce:transition-none"
    >
      {children}
      {/* Başlık öne çıkar, sayı onun altında ikincil (deneme/ui-ux). */}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-heading text-heading-md text-foreground">
          {etiket}
        </span>
        <span className="text-body-md text-muted-foreground tabular-nums">
          {deger} ekip
        </span>
      </span>
    </li>
  );
}
