import { Suspense } from "react";

import { DurumEtiketiRozeti } from "@/components/DurumEtiketi";
import { Ikon } from "@/components/Ikon";
import { PanoKarti, PanoMesaji } from "@/components/PanoKarti";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
import { AnaSayfaEkipGrafigi } from "@/features/ekip-haftalik-karsilastirma/AnaSayfaGrafigi";
import { anaSayfaEkipOzeti } from "@/features/ekip-ozeti/ana-sayfa";
import { anaSayfaIlerlemesi } from "@/features/program-ilerlemesi/ana-sayfa";
import type { DegisimYonu } from "@/lib/degisim";
import type { UretimHucresi } from "@/lib/program-ilerlemesi";
import { EKRANLAR } from "@/lib/yetki";

import { GrafikTabloSecici } from "./GrafikTabloSecici";
import { ekipKisaltmasi } from "./metinler";

const BASLIK =
  "border-b-0 px-3 py-2 font-heading text-label whitespace-nowrap text-foreground";

const DEGISIM_ZEMINI: Record<DegisimYonu, string> = {
  artis: "bg-success-subtle",
  dusus: "bg-destructive-subtle",
  degismedi: "bg-muted",
};

/**
 * Ana sayfadaki "Ekiplerin durumu" tablosu (deneme/ui-ux). İki ekranın
 * değerleri ekip ekip (ortak.squads kimliği) yan yana:
 * - Katılım ve haftalık değişim: Ekip özeti (T-20.1; program boyu ortalama,
 *   durum T-26.1, değişim T-31.0: son biten hafta / önceki hafta).
 * - Sprint işleri: Program İlerlemesi'nin Üretim sütunu (E6-T02), seçili
 *   (aktif) sprintte tamamlanan / planlanan iş ve ekip durumu (T-48.1).
 * Yeni hesap yok; yalnızca ekip düzeyi.
 *
 * Kartın üstünde "Grafik / Tablo" seçimi: grafik Ekiplerin haftalık devam
 * karşılaştırmasının grafiği (T-32.1, bütün işlevleriyle), tablo bu tablo.
 */
export async function EkiplerinDurumuKarti({ sira = 0 }: { sira?: number }) {
  const [ekipOzeti, ilerleme] = await Promise.all([
    anaSayfaEkipOzeti(),
    anaSayfaIlerlemesi(),
  ]);
  if (ekipOzeti.durum === "yetkisiz") return null;

  const uretim = new Map<string, UretimHucresi>();
  if (ilerleme.durum === "tamam") {
    for (const e of ilerleme.ekipler) {
      if (e.sutunlar?.uretim.durum === "var") {
        uretim.set(String(e.id), e.sutunlar.uretim);
      }
    }
  }
  const sprintAdi =
    ilerleme.durum === "tamam" ? (ilerleme.sprint?.ad ?? null) : null;

  // Katılımı, değişimi ve sprint işi olmayan ekipler tabloyu uzatmasın:
  // tablonun altında açılır listede durur. Hepsi boşsa tablo hepsini gösterir.
  const satirlar = ekipOzeti.durum === "tamam" ? ekipOzeti.satirlar : [];
  const verisiz = satirlar.filter(
    (s) => s.oran === null && s.degisim === null && !uretim.has(s.ekipId),
  );
  const tablodakiler =
    verisiz.length === satirlar.length
      ? satirlar
      : satirlar.filter((s) => !verisiz.includes(s));
  const altListe = tablodakiler === satirlar ? [] : verisiz;

  return (
    <PanoKarti
      baslik="Ekiplerin durumu"
      adres={EKRANLAR.ekip_ozeti.adres}
      adresAdi="Ekip özeti"
      sira={sira}
    >
      <GrafikTabloSecici
        grafik={
          <Suspense
            fallback={
              <div
                aria-hidden="true"
                className="h-80 bg-muted motion-safe:animate-pulse"
              />
            }
          >
            <AnaSayfaEkipGrafigi />
          </Suspense>
        }
        tablo={
          <>
            {ekipOzeti.durum === "hata" ? (
              <PanoMesaji hata>Katılım verisi alınamadı.</PanoMesaji>
            ) : ekipOzeti.satirlar.length === 0 ? (
              <PanoMesaji>Henüz ekip yok.</PanoMesaji>
            ) : (
              <div className="-mx-1 overflow-x-auto px-1">
                <table className="w-full border-separate border-spacing-0 text-left text-body-md">
                  <thead>
                    <tr className="bg-krem">
                      <th scope="col" className={BASLIK}>
                        Ekip
                      </th>
                      <th scope="col" className={BASLIK}>
                        Katılım
                      </th>
                      <th scope="col" className={BASLIK}>
                        Bu hafta / geçen
                      </th>
                      <th scope="col" className={BASLIK}>
                        Sprint işleri
                        {sprintAdi && (
                          <span className="ms-1 font-sans text-label text-muted-foreground">
                            · {sprintAdi}
                          </span>
                        )}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {tablodakiler.map((s, i) => {
                      const u = uretim.get(s.ekipId) ?? null;
                      return (
                        <tr
                          key={s.ekipId}
                          style={{ animationDelay: `${120 + i * 45}ms` }}
                          className={`${SATIR} motion-safe:animate-belir [&>td]:border-b [&>td]:border-border [&>td]:px-3 [&>td]:py-2`}
                        >
                          <td className={ILK_HUCRE}>
                            <span
                              className={`flex items-center gap-3 ${ILK_HUCRE_ICERIK}`}
                            >
                              <span
                                aria-hidden="true"
                                className="flex size-8 shrink-0 items-center justify-center bg-muted font-heading text-label text-foreground transition-colors duration-200 group-hover/satir:bg-primary group-hover/satir:text-primary-foreground"
                              >
                                {ekipKisaltmasi(s.ad)}
                              </span>
                              <span className="flex min-w-0 flex-col">
                                <span className="font-medium whitespace-nowrap text-foreground">
                                  {s.ad}
                                </span>
                                <span className="text-body-sm whitespace-nowrap text-muted-foreground">
                                  {s.mentorMetni === "—"
                                    ? "Mentor atanmamış"
                                    : s.mentorMetni}
                                </span>
                              </span>
                            </span>
                          </td>
                          <td>
                            <span className="flex items-center gap-2 whitespace-nowrap">
                              <span className="font-medium tabular-nums">
                                {s.oranMetni}
                              </span>
                              <DurumEtiketiRozeti durum={s.durum} />
                            </span>
                          </td>
                          <td>
                            {s.degisim === null ? (
                              <span className="text-muted-foreground">
                                {s.degisimMetni}
                              </span>
                            ) : (
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-body-sm whitespace-nowrap text-foreground ${DEGISIM_ZEMINI[s.degisim.yon]}`}
                              >
                                {s.degisimIkonu && (
                                  <span aria-hidden="true">
                                    {s.degisimIkonu}
                                  </span>
                                )}
                                <span className="tabular-nums">
                                  {s.degisimMetni}
                                </span>
                              </span>
                            )}
                          </td>
                          <td className="min-w-44">
                            <UretimHucresiGorunumu uretim={u} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {altListe.length > 0 && (
                  <details className="group/verisiz mt-4">
                    <summary className="inline-flex h-11 cursor-pointer list-none items-center gap-2 border border-dashed border-border px-4 text-body-sm font-medium text-muted-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none [&::-webkit-details-marker]:hidden">
                      <Ikon
                        ad="ok"
                        className="size-4 rotate-90 transition-transform duration-200 group-open/verisiz:-rotate-90 motion-reduce:transition-none"
                      />
                      Verisi olmayan {altListe.length} ekip
                    </summary>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {altListe.map((s) => (
                        <li
                          key={s.ekipId}
                          className="flex items-center gap-2 bg-muted px-3 py-2 text-body-sm text-foreground"
                        >
                          <span
                            aria-hidden="true"
                            className="font-heading text-label text-muted-foreground"
                          >
                            {ekipKisaltmasi(s.ad)}
                          </span>
                          {s.ad}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
            )}
          </>
        }
      />
    </PanoKarti>
  );
}

function UretimHucresiGorunumu({ uretim }: { uretim: UretimHucresi | null }) {
  if (uretim === null) {
    return <span className="text-muted-foreground">Veri yok</span>;
  }
  const { tamamlanan, toplam } = uretim.isSayisi;
  const geride = uretim.ekipDurumu?.durum === "geride";
  return (
    <span className="flex flex-col gap-1.5">
      <span className="flex items-baseline gap-1.5 whitespace-nowrap">
        <span className="font-medium tabular-nums">
          {tamamlanan} / {toplam}
        </span>
        <span
          className={
            geride
              ? "text-body-sm text-foreground nokta-destructive"
              : "text-body-sm text-muted-foreground"
          }
        >
          · {uretim.durumMetni}
        </span>
      </span>
      <span aria-hidden="true" className="h-1.5 overflow-hidden bg-muted">
        <span
          className={`block h-full origin-left motion-safe:animate-dolum ${geride ? "bg-destructive" : uretim.ekipDurumu?.durum === "planinda" ? "bg-success" : "cubuk-marka"}`}
          style={{
            width: `${toplam === 0 ? 0 : (tamamlanan / toplam) * 100}%`,
          }}
        />
      </span>
    </span>
  );
}
