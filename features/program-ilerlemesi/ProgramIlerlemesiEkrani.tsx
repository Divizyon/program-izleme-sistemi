import { Suspense } from "react";
import { FiltreFormu } from "@/components/FiltreFormu";
import Link from "next/link";

import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { GosterSatiri } from "@/components/GosterSatiri";
import { Ikon } from "@/components/Ikon";
import { SonGuncellemeBilgisi } from "@/components/SonGuncellemeBilgisi";
import { TekliSecimListesi } from "@/components/TekliSecimListesi";
import {
  ILK_HUCRE,
  ILK_HUCRE_ICERIK,
  SATIR,
  TABLO_BASLIK,
} from "@/components/tablo";
import {
  donemSprintHaritasi,
  ekipGelisimIsaretleri,
  GELISIM_ISARETI_VERI_YOK,
  gelisimDegisimleri,
  gelisimIsaretSprinti,
  gelisimNedeni,
  isaretlilerUstte,
  katilimNedeni,
  oncekiSprint,
  uretimNedeni,
  type DikkatNedeni,
  type GelisimDegisimi,
} from "@/lib/dikkat-isaretleri";
import {
  gelisimHucresi,
  gelisimOrtalamalari,
  VERI_YOK,
} from "@/lib/gelisim-sutunu";
import { ilerlemeIsaretleriniOku } from "@/lib/ilerleme-isareti-oku";
import { kritikEsigiOku } from "@/lib/kritik-esik-oku";
import type { AdresParametreleri } from "@/lib/ortak-filtre";
import { gelisimDonemleriniGetir } from "@/lib/supabase/gelisim-deposu";
import { oturumuOku } from "@/lib/oturum";
import {
  ekipDetayiBaglantisi,
  ekipSutunlari,
  katilimBaglantisi,
  uretimBaglantisi,
  type EkipSutunlari,
  type IlerlemeEkibi,
} from "@/lib/program-ilerlemesi";
import { ilerlemeKaynaklariniOku } from "@/lib/program-ilerlemesi-oku";
import type { Sprint } from "@/lib/program-secimi";
import { SAYI_YOK } from "@/lib/yenileme";

import { programIlerlemesiErisimi } from "./erisim";
import {
  AKTIF_SPRINT_YOK,
  BUGUN_EKIP_YOK_METNI,
  EKIP_YOK_METNI,
  PROGRAM_YOK_METNI,
  programIlerlemesi,
  SPRINT_PARAMETRESI,
  sprintMetni,
} from "@/lib/program-ilerlemesi-secimi";

import { HedefGerceklesenBolumu } from "./HedefGerceklesenBolumu";
import { hedefGerceklesenVerisiniOku } from "@/lib/hedef-gerceklesen-oku";
import { KontrolListesi } from "./KontrolListesi";
import { TalepOzeti } from "./TalepOzeti";
import { programIlerlemesiVerisiniOku } from "@/lib/program-ilerlemesi-secimi-oku";
import { KUTU, SAYFA } from "@/components/gorunum";
import { PanoIskeleti } from "@/components/PanoKarti";

/** Ekip satırındaki sütunlar; Katılım ve Üretim E6-T02'de, Gelişim E6-T03'te bağlı. */
export const SUTUNLAR = ["Katılım", "Üretim", "Gelişim"] as const;

/** Dikkat sütunu (E6-T05): işaret ve nedeni (hangi sütun). */
export const DIKKAT_SUTUNU = "Dikkat";

/** Sayfa başlığı ve açıklaması; ekran ve iskeleti ortak. */
export const PROGRAM_ILERLEMESI_BASLIGI = {
  baslik: "Program İlerlemesi",
  aciklama: [
    "Seçili sprintte aktif ekiplerin katılım, üretim ve gelişim durumu.",
  ],
} as const;

// Bağlantıların altı yalnızca üzerine gelince (ya da klavyeyle odaklanınca)
// çizilir (deneme/ui-ux, 16 Aralık).
const BAGLANTI =
  "text-foreground decoration-gri-dolgu underline-offset-4 hover:underline hover:decoration-2 focus-visible:underline";

export const TABLO =
  "w-full border-separate border-spacing-0 text-left text-body-md";

// Başlık hücresi: krem bant, koyu Montserrat, uçları yuvarlak (Ekip özeti
// tablosuyla aynı). globals.css'teki thead taban stilinin yerine geçer.
const BASLIK = TABLO_BASLIK;

/**
 * Katılım ve Üretim hücreleri (E6-T02). Kaynak yoksa yalnızca o hücrede
 * "Veri yok" (AC-04); değer varsa hücre ilgili epicin görünümünü aynı ekip ve
 * sprint seçili açar.
 */
function KatilimHucresi({
  ekip,
  sprint,
  hucre,
}: {
  ekip: IlerlemeEkibi;
  sprint: Sprint;
  hucre: EkipSutunlari["katilim"];
}) {
  if (hucre.durum === "veri_yok") {
    return <span className="text-muted-foreground">{hucre.metin}</span>;
  }
  return (
    <Link
      prefetch={false}
      href={katilimBaglantisi(ekip, sprint)}
      className={`${BAGLANTI} font-heading text-heading-sm`}
      aria-label={`${ekip.ad} katılım ${hucre.oranMetni}: katılımcı listesini aç`}
    >
      {hucre.oranMetni}
    </Link>
  );
}

function UretimHucresi({
  ekip,
  sprint,
  hucre,
}: {
  ekip: IlerlemeEkibi;
  sprint: Sprint;
  hucre: EkipSutunlari["uretim"];
}) {
  if (hucre.durum === "veri_yok") {
    return <span className="text-muted-foreground">{hucre.metin}</span>;
  }
  const { tamamlanan, toplam } = hucre.isSayisi;
  return (
    <Link
      prefetch={false}
      href={uretimBaglantisi(ekip, sprint)}
      className={`${BAGLANTI} flex flex-col gap-0.5 whitespace-nowrap`}
      aria-label={`${ekip.ad} üretim: planlanan ${toplam}, tamamlanan ${tamamlanan}, durum ${hucre.durumMetni}. Ekip listesini aç`}
    >
      <span>
        {tamamlanan} / {toplam} iş tamamlandı
      </span>
      <span className="text-body-sm text-muted-foreground">
        {hucre.durumMetni}
      </span>
    </Link>
  );
}

/**
 * Program İlerlemesi ekranı (E6-T01 · F6.1 AC-01, AC-05). Rol sunucuda
 * kontrol edilir; Direktörlük dışındaki hesaplara ekran ve veri hiç render
 * edilmez. Varsayılan olarak aktif sprint seçilidir; sprint adresteki
 * ?sprint= ile değişir.
 */
export async function ProgramIlerlemesiEkrani({
  parametreler,
}: {
  parametreler: AdresParametreleri;
}) {
  const erisim = programIlerlemesiErisimi(await oturumuOku());

  if (erisim !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {erisim === 401
            ? "Bu ekranı görmek için giriş yapın."
            : "403 Yetkisiz Erişim"}
        </p>
      </main>
    );
  }

  const [veri, { kaynaklar, sonGuncelleme }, kritikEsik, ilerlemeVerisi] =
    await Promise.all([
      programIlerlemesiVerisiniOku(),
      ilerlemeKaynaklariniOku(),
      kritikEsigiOku(),
      // E5-T06'nın işaretleri; veri bağlanana kadar null (E5-T04).
      ilerlemeIsaretleriniOku(),
    ]);
  const ilerleme = veri
    ? programIlerlemesi(veri, parametreler[SPRINT_PARAMETRESI])
    : null;
  const sprint = ilerleme?.sprint ?? null;
  const onceki =
    ilerleme && sprint ? oncekiSprint(ilerleme.sprintler, sprint) : null;
  // Gelişim sütunu (E6-T03) ve değişimi (E6-T05): seçili sprint ve ondan önce
  // başlamış sprintler tek okumada (önceki sprint, son yayımlanmış dönem).
  const gelisim =
    ilerleme && ilerleme.satirlar.length > 0
      ? await gelisimDonemleriniGetir(
          sprint
            ? ilerleme.sprintler
                .filter((s) => s.baslangic <= sprint.baslangic)
                .map((s) => s.id)
            : [],
        )
      : null;
  const ortalamalar =
    gelisim?.durum === "tamam"
      ? gelisimOrtalamalari(gelisim.satirlar, sprint?.id ?? null)
      : null;
  /** Gelişim hücresinin metni; okunamadıysa null ("—"). */
  const gelisimMetni = (ekipId: number): string | null => {
    if (ortalamalar) return gelisimHucresi(ortalamalar, ekipId);
    return gelisim?.durum === "gorunum_yok" ? VERI_YOK : null;
  };
  const degisim =
    gelisim?.durum === "tamam" && sprint
      ? gelisimDegisimleri(gelisim.satirlar, sprint.id, onceki?.id ?? null)
      : null;

  // Gelişim işareti (E6-T05): E5-T06'nın ekip düzeyi işaretleri, ekip adı ve
  // 360 dönemi eşlenerek. Eşleşmeyenler işaretsiz kalır ve sayısı loglanır.
  const gelisimIsaretleri =
    ilerleme && sprint && ilerlemeVerisi && gelisim?.durum === "tamam"
      ? ekipGelisimIsaretleri(
          ilerlemeVerisi,
          gelisimIsaretSprinti(
            sprint,
            ilerleme.aktifSprintMi,
            ilerleme.sprintler,
            gelisim.satirlar,
          ),
          ilerleme.satirlar,
          donemSprintHaritasi(gelisim.satirlar),
        )
      : null;
  if (
    gelisimIsaretleri &&
    gelisimIsaretleri.eslesmeyen.ekip + gelisimIsaretleri.eslesmeyen.donem > 0
  ) {
    console.warn("[dikkat-isaretleri] eşleşmeyen gelişim işaretleri", {
      sprintId: sprint?.id,
      ...gelisimIsaretleri.eslesmeyen,
    });
  }

  // Satırların hücreleri ve dikkat nedenleri; işaretli ekipler üstte (AC-02).
  const hucreler = new Map(
    (ilerleme?.satirlar ?? []).map((e) => [
      e.id,
      sprint ? ekipSutunlari(kaynaklar, e, sprint) : null,
    ]),
  );
  const nedenler = new Map<number, DikkatNedeni[]>();
  for (const [ekipId, sutunlar] of hucreler) {
    const liste = [
      sutunlar?.katilim.durum === "var"
        ? katilimNedeni(sutunlar.katilim.oran, kritikEsik)
        : null,
      sutunlar?.uretim.durum === "var"
        ? uretimNedeni(sutunlar.uretim.ekipDurumu)
        : null,
      gelisimNedeni(gelisimIsaretleri?.sayimlar.get(ekipId)),
    ].filter((n): n is DikkatNedeni => n !== null);
    nedenler.set(ekipId, liste);
  }
  const satirlar = ilerleme
    ? isaretlilerUstte(ilerleme.satirlar, nedenler)
    : [];

  return (
    <main className={SAYFA}>
      <header className="flex flex-wrap items-center justify-between gap-3 motion-safe:animate-belir">
        <BaslikIpucu {...PROGRAM_ILERLEMESI_BASLIGI} />
      </header>

      <section className={`${KUTU} flex flex-col gap-4`}>
        {ilerleme === null ? (
          <p role="alert" className="text-body-md text-foreground">
            Veri alınamadı. Sayfayı yenileyip tekrar deneyin.
          </p>
        ) : !ilerleme.programVar ? (
          <p className="text-body-md text-muted-foreground">
            {PROGRAM_YOK_METNI}
          </p>
        ) : (
          <>
            {ilerleme.sprintler.length > 0 ? (
              <FiltreFormu>
                <AcilirFiltre
                  etkinSayisi={ilerleme.aktifSprintMi ? 0 : 1}
                  sol={
                    <p className="inline-flex flex-wrap items-center gap-2 text-body-md text-muted-foreground">
                      Gösterilen:{" "}
                      <span className="inline-flex items-center gap-1.5 py-1 text-body-sm font-medium text-foreground">
                        <Ikon
                          ad="takvim"
                          className="size-3.5 text-muted-foreground"
                        />
                        {ilerleme.sprint
                          ? `${sprintMetni(ilerleme.sprint)}${ilerleme.aktifSprintMi ? " (aktif sprint)" : ""}`
                          : AKTIF_SPRINT_YOK}
                      </span>
                    </p>
                  }
                >
                  <div className="flex flex-col gap-2">
                    <fieldset className="flex flex-col gap-2">
                      <legend className="flex w-full items-center justify-between px-2 pb-2 font-heading text-heading-sm text-foreground">
                        Sprint
                        <span className="font-sans text-body-sm font-normal text-muted-foreground">
                          {ilerleme.sprintler.length} sprint
                        </span>
                      </legend>
                      <TekliSecimListesi
                        name={SPRINT_PARAMETRESI}
                        secili={
                          ilerleme.sprint ? String(ilerleme.sprint.id) : ""
                        }
                        secenekler={[
                          ...(ilerleme.sprint === null
                            ? [{ deger: "", etiket: AKTIF_SPRINT_YOK }]
                            : []),
                          ...ilerleme.sprintler.map((s) => ({
                            deger: String(s.id),
                            etiket: sprintMetni(s),
                          })),
                        ]}
                      />
                    </fieldset>
                    <GosterSatiri />
                  </div>
                </AcilirFiltre>
              </FiltreFormu>
            ) : (
              <p className="inline-flex flex-wrap items-center gap-2 text-body-md text-muted-foreground">
                Gösterilen:{" "}
                <span className="inline-flex items-center gap-1.5 py-1 text-body-sm font-medium text-foreground">
                  <Ikon
                    ad="takvim"
                    className="size-3.5 text-muted-foreground"
                  />
                  {ilerleme.sprint
                    ? `${sprintMetni(ilerleme.sprint)}${ilerleme.aktifSprintMi ? " (aktif sprint)" : ""}`
                    : AKTIF_SPRINT_YOK}
                </span>
              </p>
            )}

            {ilerleme.satirlar.length === 0 ? (
              <p className="text-body-md text-muted-foreground">
                {ilerleme.sprint ? EKIP_YOK_METNI : BUGUN_EKIP_YOK_METNI}
              </p>
            ) : (
              <div className="-mx-1 overflow-x-auto px-1">
                <table className={TABLO}>
                  <caption className="sr-only">
                    Aktif ekipler ve ilerleme sütunları
                  </caption>
                  <thead>
                    <tr className="bg-krem">
                      <th scope="col" className={`${BASLIK} align-bottom`}>
                        Ekip
                      </th>
                      <th scope="col" className={`${BASLIK} align-bottom`}>
                        {DIKKAT_SUTUNU}
                      </th>
                      {SUTUNLAR.map((s) => (
                        <th
                          key={s}
                          scope="col"
                          className={`${BASLIK} align-bottom`}
                        >
                          {s}
                          {s === "Katılım" && (
                            <div className="mt-1 font-sans font-normal">
                              <SonGuncellemeBilgisi
                                bilgi={sonGuncelleme.katilim}
                              />
                            </div>
                          )}
                          {s === "Üretim" && (
                            <div className="mt-1 font-sans font-normal">
                              <SonGuncellemeBilgisi
                                bilgi={sonGuncelleme.uretim}
                                etiket="Son başarılı güncelleme"
                              />
                            </div>
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {satirlar.map((e, i) => {
                      const sutunlar = hucreler.get(e.id) ?? null;
                      const gelisimDegeri = gelisimMetni(e.id);
                      return (
                        <tr
                          key={e.id}
                          style={{
                            animationDelay: `${Math.min(i, 20) * 30}ms`,
                          }}
                          className={`${SATIR} align-top motion-safe:animate-belir [&>td]:border-b [&>td]:border-border [&>td]:px-3 [&>td]:py-3 [&>th]:border-b [&>th]:border-border [&>th]:px-3 [&>th]:py-3`}
                        >
                          <th
                            scope="row"
                            className={`font-normal ${ILK_HUCRE}`}
                          >
                            <span
                              className={`flex items-center gap-3 ${ILK_HUCRE_ICERIK}`}
                            >
                              <span
                                aria-hidden="true"
                                className="flex size-8 shrink-0 items-center justify-center bg-muted font-heading text-heading-sm text-foreground transition-colors duration-200 group-hover/satir:bg-secili group-hover/satir:text-secili-yazi"
                              >
                                {e.ad.charAt(0).toLocaleUpperCase("tr")}
                              </span>
                              <span className="font-medium whitespace-nowrap text-foreground">
                                {/* E6-T04: ekip açılınca üyeler ve 360 puanları. */}
                                {sprint ? (
                                  <Link
                                    href={ekipDetayiBaglantisi(e, sprint)}
                                    className={BAGLANTI}
                                  >
                                    {e.ad}
                                  </Link>
                                ) : (
                                  e.ad
                                )}
                              </span>
                            </span>
                          </th>
                          <td>
                            <DikkatHucresi
                              nedenler={nedenler.get(e.id) ?? []}
                            />
                          </td>
                          <td className="tabular-nums">
                            {sprint && sutunlar ? (
                              <KatilimHucresi
                                ekip={e}
                                sprint={sprint}
                                hucre={sutunlar.katilim}
                              />
                            ) : (
                              <BosHucre />
                            )}
                          </td>
                          <td className="tabular-nums">
                            {sprint && sutunlar ? (
                              <UretimHucresi
                                ekip={e}
                                sprint={sprint}
                                hucre={sutunlar.uretim}
                              />
                            ) : (
                              <BosHucre />
                            )}
                          </td>
                          <td
                            className={`tabular-nums ${gelisimDegeri === null || gelisimDegeri === VERI_YOK ? "text-muted-foreground" : "font-heading text-heading-sm text-foreground"}`}
                          >
                            {gelisimDegeri ?? <BosHucre />}
                            {degisim && (
                              <DegisimSatiri degisim={degisim(e.id)} />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {gelisim?.durum === "hata" && (
              <p
                role="alert"
                className="text-body-sm text-foreground nokta-destructive"
              >
                {gelisim.mesaj}
              </p>
            )}
            {ilerleme.satirlar.length > 0 && (
              <p className="flex items-start gap-2 text-body-sm text-muted-foreground">
                <Ikon ad="bilgi" className="mt-0.5 size-4 shrink-0" />
                <span>
                  Gelişim: 360°&apos;ın genel dönem puanına göre ekip ortalaması
                  (1–5). Sonuç yayımlanana kadar “{VERI_YOK}” yazar. Altındaki
                  satır önceki sprinte göre değişimdir.
                </span>
              </p>
            )}
            {ilerleme.satirlar.length > 0 && ilerlemeVerisi === null && (
              <p className="text-body-sm text-muted-foreground">
                {GELISIM_ISARETI_VERI_YOK}
              </p>
            )}
          </>
        )}
      </section>

      {/* E6-T08: ekip tablosunun altında, aynı sprint ve ekip sırasıyla. */}
      {ilerleme?.programVar && ilerleme.satirlar.length > 0 && (
        <Suspense fallback={<PanoIskeleti yukseklik="h-48" />}>
          <TalepOzeti ekipler={satirlar} sprint={ilerleme.sprint} />
        </Suspense>
      )}

      {/* E6-T06: açık "İlerleme yok" uyarıları ve karar notu (Epic 7). */}
      {ilerleme?.programVar && (
        <Suspense fallback={<PanoIskeleti yukseklik="h-32" />}>
          <KontrolListesi ekipler={satirlar} />
        </Suspense>
      )}

      {/* E6-T11: program dönemi geneli; sprint seçiminden bağımsız. */}
      <Suspense fallback={<PanoIskeleti yukseklik="h-64" />}>
        <HedefGerceklesen />
      </Suspense>
    </main>
  );
}

/** Ürün hedefi bölümü (E6-T11): kendi okumasıyla, diğer bölümlerden bağımsız. */
async function HedefGerceklesen() {
  return <HedefGerceklesenBolumu veri={await hedefGerceklesenVerisiniOku()} />;
}

/**
 * Dikkat hücresi (E6-T05): her neden ayrı satırda, sütun adıyla. Renk tek
 * başına anlam taşımaz; nedenin metni her zaman yazılır.
 */
function DikkatHucresi({ nedenler }: { nedenler: readonly DikkatNedeni[] }) {
  if (nedenler.length === 0) {
    return (
      <>
        <span aria-hidden="true" className="text-muted-foreground">
          {SAYI_YOK}
        </span>
        <span className="sr-only">İşaret yok</span>
      </>
    );
  }
  return (
    <ul className="flex flex-col items-start gap-1">
      {nedenler.map((n) => (
        <li
          key={n.sutun}
          className="inline-flex items-center text-body-sm text-foreground nokta-destructive"
        >
          {n.metin}
        </li>
      ))}
    </ul>
  );
}

/** Gelişim hücresinin altında önceki sprinte göre değişim (AC-03). */
function DegisimSatiri({ degisim }: { degisim: GelisimDegisimi }) {
  if (degisim.durum === "yok") return null;
  return (
    <span className="mt-0.5 block font-sans text-body-sm font-normal text-muted-foreground">
      Önceki sprint: {degisim.metin}
    </span>
  );
}

/** Değeri olmayan hücre: sprint seçili değil ya da kaynak okunamadı. */
function BosHucre() {
  return (
    <>
      <span aria-hidden="true" className="text-muted-foreground">
        {SAYI_YOK}
      </span>
      <span className="sr-only">Veri henüz yok</span>
    </>
  );
}
