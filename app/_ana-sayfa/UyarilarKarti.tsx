import { PanoKarti, PanoMesaji } from "@/components/PanoKarti";
import { EKRANLAR } from "@/lib/yetki";

import { type Uyari, uyarilariOku } from "./uyarilar";

/** Kartta en çok bu kadar uyarı; fazlası "+N uyarı daha". */
const EN_COK = 4;

const NOKTA: Record<Uyari["ton"], string> = {
  destructive: "nokta-destructive",
  warning: "nokta-warning",
};

/**
 * Ana sayfadaki "Dikkat gerektirenler" kartı (deneme/ui-ux): bütün dikkat
 * işaretleri (app/_ana-sayfa/uyarilar.ts) kısa bir listede; kritik olanlar
 * önce. Kritik ekipler ayrıca sayfanın üstündeki kart destesinde.
 */
export async function UyarilarKarti({ sira = 0 }: { sira?: number }) {
  const okuma = await uyarilariOku();
  if (okuma.durum === "yetkisiz") return null;
  const { uyarilar, eksik } = okuma;
  const gorunen = uyarilar.slice(0, EN_COK);

  return (
    <PanoKarti
      baslik="Dikkat gerektirenler"
      adres={EKRANLAR.program_ilerlemesi.adres}
      adresAdi="Program İlerlemesi"
      sira={sira}
      sag={
        <span className="border border-border px-2.5 py-0.5 text-body-sm font-semibold text-foreground tabular-nums">
          {uyarilar.length} açık uyarı
        </span>
      }
    >
      {uyarilar.length === 0 ? (
        <p className="bg-muted px-4 py-3 text-body-md text-foreground">
          {eksik
            ? "Bazı veriler alınamadı; okunabilenlerde uyarı yok."
            : "Şu an dikkat gerektiren bir durum yok."}
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {gorunen.map((u, i) => (
            <li
              key={u.anahtar}
              style={{ animationDelay: `${i * 50}ms` }}
              className="flex items-center gap-2.5 border border-border bg-card px-2.5 py-1.5 text-foreground transition-colors duration-200 ease-out hover:bg-muted motion-safe:animate-belir motion-reduce:transition-none"
            >
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center bg-muted font-heading text-label text-foreground"
              >
                {u.kisaltma}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-body-sm font-semibold">
                  {u.baslik}
                </span>
                <span className="truncate text-label text-muted-foreground">
                  {u.nedenler.join(" · ")}
                </span>
              </span>
              <span
                className={`shrink-0 text-label text-foreground ${NOKTA[u.ton]}`}
              >
                {u.etiket}
              </span>
            </li>
          ))}
        </ul>
      )}
      {uyarilar.length > EN_COK && (
        <p className="text-body-sm font-medium text-muted-foreground">
          +{uyarilar.length - EN_COK} uyarı daha
        </p>
      )}
      {eksik && uyarilar.length > 0 && (
        <PanoMesaji>Bazı veriler alınamadı; liste eksik olabilir.</PanoMesaji>
      )}
    </PanoKarti>
  );
}
