import { FiltreFormu } from "@/components/FiltreFormu";
import Link from "next/link";

import { SonGuncellemeBilgisi } from "@/components/SonGuncellemeBilgisi";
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
} from "./liste";
import { TalepOzeti } from "./TalepOzeti";
import { programIlerlemesiVerisiniOku } from "./veri";

/** Ekip satırındaki sütunlar; Katılım ve Üretim E6-T02'de, Gelişim E6-T03'te bağlı. */
export const SUTUNLAR = ["Katılım", "Üretim", "Gelişim"] as const;

/** Dikkat sütunu (E6-T05): işaret ve nedeni (hangi sütun). */
export const DIKKAT_SUTUNU = "Dikkat";

const BAGLANTI =
  "text-foreground underline decoration-primary underline-offset-2 hover:decoration-2";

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
      className={BAGLANTI}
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
      className={`${BAGLANTI} flex flex-col`}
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
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Program İlerlemesi</h1>
        <p className="text-body-md text-muted-foreground">
          Seçili sprintte aktif ekiplerin katılım, üretim ve gelişim durumu.
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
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
            {ilerleme.sprintler.length > 0 && (
              <FiltreFormu className="flex flex-wrap items-end gap-3">
                <label className="flex flex-col gap-1 text-label text-muted-foreground">
                  Sprint
                  <select
                    name={SPRINT_PARAMETRESI}
                    defaultValue={
                      ilerleme.sprint ? String(ilerleme.sprint.id) : ""
                    }
                    className="rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring"
                  >
                    {ilerleme.sprint === null && (
                      <option value="">{AKTIF_SPRINT_YOK}</option>
                    )}
                    {ilerleme.sprintler.map((s) => (
                      <option key={s.id} value={String(s.id)}>
                        {sprintMetni(s)}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="submit"
                  className="inline-flex h-8 items-center justify-center rounded-sm bg-primary px-3 text-body-md font-medium text-primary-foreground hover:bg-primary-hover"
                >
                  Göster
                </button>
              </FiltreFormu>
            )}

            <p className="text-body-md text-muted-foreground">
              Gösterilen:{" "}
              <span className="text-foreground">
                {ilerleme.sprint
                  ? `${sprintMetni(ilerleme.sprint)}${ilerleme.aktifSprintMi ? " (aktif sprint)" : ""}`
                  : AKTIF_SPRINT_YOK}
              </span>
            </p>

            {ilerleme.satirlar.length === 0 ? (
              <p className="text-body-md text-muted-foreground">
                {ilerleme.sprint ? EKIP_YOK_METNI : BUGUN_EKIP_YOK_METNI}
              </p>
            ) : (
              <table className="w-full text-left text-body-md">
                <caption className="sr-only">
                  Aktif ekipler ve ilerleme sütunları
                </caption>
                <thead className="text-label text-muted-foreground">
                  <tr className="border-b border-border">
                    <th scope="col" className="px-3 py-2">
                      Ekip
                    </th>
                    <th scope="col" className="px-3 py-2 align-bottom">
                      {DIKKAT_SUTUNU}
                    </th>
                    {SUTUNLAR.map((s) => (
                      <th
                        key={s}
                        scope="col"
                        className="px-3 py-2 align-bottom"
                      >
                        {s}
                        {s === "Katılım" && (
                          <SonGuncellemeBilgisi bilgi={sonGuncelleme.katilim} />
                        )}
                        {s === "Üretim" && (
                          <SonGuncellemeBilgisi
                            bilgi={sonGuncelleme.uretim}
                            etiket="Son başarılı güncelleme"
                          />
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {satirlar.map((e) => {
                    const sutunlar = hucreler.get(e.id) ?? null;
                    const gelisimDegeri = gelisimMetni(e.id);
                    return (
                      <tr
                        key={e.id}
                        className="border-b border-border hover:bg-muted"
                      >
                        <th scope="row" className="px-3 py-2 font-normal">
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
                        </th>
                        <td className="px-3 py-2">
                          <DikkatHucresi nedenler={nedenler.get(e.id) ?? []} />
                        </td>
                        <td className="px-3 py-2 tabular-nums">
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
                        <td className="px-3 py-2 tabular-nums">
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
                          className={`px-3 py-2 tabular-nums ${gelisimDegeri === null || gelisimDegeri === VERI_YOK ? "text-muted-foreground" : "text-foreground"}`}
                        >
                          {gelisimDegeri ?? <BosHucre />}
                          {degisim && <DegisimSatiri degisim={degisim(e.id)} />}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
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
              <p className="text-body-sm text-muted-foreground">
                Gelişim: 360°&apos;ın genel dönem puanına göre ekip ortalaması
                (1–5). Sonuç yayımlanana kadar “{VERI_YOK}” yazar. Altındaki
                satır önceki sprinte göre değişimdir.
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
        <TalepOzeti ekipler={satirlar} sprint={ilerleme.sprint} />
      )}
    </main>
  );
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
    <ul className="flex flex-col gap-1">
      {nedenler.map((n) => (
        <li key={n.sutun} className="text-body-sm nokta-destructive">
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
    <span className="block text-body-sm text-muted-foreground">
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
