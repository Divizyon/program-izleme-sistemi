import { FiltreFormu } from "@/components/FiltreFormu";
import Link from "next/link";

import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { EkipCokluSecim } from "@/components/EkipCokluSecim";
import { Ikon } from "@/components/Ikon";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
import { type AdresParametreleri, ortakFiltreyiOku } from "@/lib/ortak-filtre";
import { oturumuOku } from "@/lib/oturum";
import { clickupUyarisiniOku } from "@/lib/clickup-guncelleme-uyarisi-oku";
import { sonBasariliGuncellemeyiOku } from "@/lib/son-guncelleme-oku";
import { SAYI_YOK } from "@/lib/yenileme";

import {
  EkipDurumuHucresi,
  EkipDurumuOzeti,
  GerideGostergesi,
} from "./EkipDurumu";
import { ekipListesiErisimi } from "./erisim";
import { gecikmisKartlarAdresi, listeSorgusu } from "./gecikmis";
import {
  ARA_PARAMETRESI,
  DURUM_PARAMETRESI,
  ekipAra,
  ekipAramasiOku,
  ekipleriSirala,
  FILTRE_ESLESME_YOK_METNI,
  GERIDE_EKIP_YOK_METNI,
  GERIDE_FILTRE_DEGERI,
  gerideFiltrele,
  SIRALA_PARAMETRESI,
  SIRALAMA_ADLARI,
  SIRALAMA_SECENEKLERI,
  siralamaOku,
  yalnizcaGerideOku,
} from "./geride-filtresi";
import {
  AKTIF_SPRINTLER,
  ekipListesi,
  kapsamMetni,
  kapsamSatirlari,
  programSecenekleri,
  SPRINT_PARAMETRESI,
  SPRINT_SECIMI_VARSAYILAN,
  seciliProgram,
  sprintSecenekleri,
  sprintSecimiOku,
} from "./liste";
import { ekipListesiVerisiniOku } from "./veri";

const TABLO = "w-full border-separate border-spacing-0 text-left text-body-md";

// Başlık hücresi: krem bant, koyu Montserrat, uçları yuvarlak (Ekip özeti
// tablosuyla aynı). globals.css'teki thead taban stilinin yerine geçer.
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";

// Filtre alanı etiketi ve hap biçimli girdi.
const ETIKET = "flex flex-col gap-1.5 text-label text-muted-foreground";
const ALAN =
  "h-10 rounded-full border border-border bg-card px-4 text-body-md text-foreground transition-colors duration-200 hover:bg-muted focus-visible:border-ring motion-reduce:transition-none";

// Tablodaki iş sayısı bağlantısı: tonlu zeminde küçük hap.
const SAYI_BAGLANTISI =
  "inline-flex min-w-9 items-center justify-center rounded-full px-2.5 py-0.5 font-medium text-foreground underline decoration-primary underline-offset-4 transition-transform duration-200 ease-out hover:-translate-y-px hover:decoration-2 motion-reduce:transition-none";

/**
 * Ekip listesi ve aktif sprintleri ekranı (T-46.1, US-46). Rol sunucuda kontrol
 * edilir; Direktörlük dışındaki hesaplara ekran hiç render edilmez.
 *
 * Yenileme (T-52.2, US-52): son başarılı ClickUp güncellemesi, "Yenile";
 * veri alınamazsa hata ve "Tekrar dene", önceki veri ekranda kalır, ilk
 * yükleme hatasında sayılar "—" (components/OrtakYenileme.tsx).
 *
 * Sprint ve Ekip filtresi (T-59.1, US-59): ilk açılışta "Aktif sprintler" ve
 * "Tüm ekipler"; tablonun üstünde sayıların kapsamı yazar. Durum özeti
 * filtreden sonra görünen satırlardan hesaplanır.
 */
export async function EkipListesiEkrani({
  parametreler,
}: {
  parametreler: AdresParametreleri;
}) {
  const erisim = ekipListesiErisimi(await oturumuOku());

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

  // Veri ve son başarılı ClickUp güncellemesi birlikte okunur (T-52.2).
  const [veri, sonGuncelleme, kaynakUyarisi] = await Promise.all([
    ekipListesiVerisiniOku(),
    sonBasariliGuncellemeyiOku("clickup"),
    clickupUyarisiniOku(),
  ]);
  const secenekler = veri ? programSecenekleri(veri.programlar) : [];
  const secili = veri
    ? seciliProgram(parametreler.program, veri.programlar, veri.bugun)
    : null;
  const sprintler = veri && secili ? sprintSecenekleri(veri, secili.id) : [];
  const sprintSecimi =
    veri && secili
      ? sprintSecimiOku(parametreler[SPRINT_PARAMETRESI], veri, secili.id)
      : SPRINT_SECIMI_VARSAYILAN;
  const programSatirlari =
    veri && secili ? ekipListesi(veri, secili.id, sprintSecimi) : [];
  // Ekip seçimi ortak filtreden; seçenekler programdaki ekiplerin adları.
  const ekipAdlari = programSatirlari.map((s) => s.ad);
  const filtre = ortakFiltreyiOku(parametreler, { ekipler: ekipAdlari });
  const satirlar = veri
    ? kapsamSatirlari(veri, programSatirlari, sprintSecimi, filtre.ekipler)
    : [];
  const yalnizcaGeride = yalnizcaGerideOku(parametreler[DURUM_PARAMETRESI]);
  const ekipAramasi = ekipAramasiOku(parametreler[ARA_PARAMETRESI]);
  const sirala = siralamaOku(parametreler[SIRALA_PARAMETRESI]);
  const gorunenSatirlar = ekipleriSirala(
    ekipAra(gerideFiltrele(satirlar, yalnizcaGeride), ekipAramasi),
    sirala,
  );
  const tekSprint = sprintSecimi.tur === "sprint";
  const filtreAktif =
    yalnizcaGeride ||
    ekipAramasi !== "" ||
    filtre.ekipler.length > 0 ||
    tekSprint ||
    sirala !== "ad";
  const temizleAdresi = secili ? `/program?program=${secili.id}` : "/program";

  // "Filtrele" kutusundaki etkin filtreler (program seçimi sayılmaz).
  const etkinFiltre =
    (tekSprint ? 1 : 0) +
    (filtre.ekipler.length > 0 ? 1 : 0) +
    (ekipAramasi !== "" ? 1 : 0) +
    (sirala !== "ad" ? 1 : 0) +
    (yalnizcaGeride ? 1 : 0);
  const kapsamVar =
    veri !== null && secili !== null && programSatirlari.length > 0;

  return (
    <main className="flex flex-1 flex-col gap-5 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 motion-safe:animate-belir">
        <BaslikIpucu
          baslik="Ekipler"
          aciklama={[
            "Seçilen programdaki ekipler, programın aktif sprinti, ekiplerin durumu ve aktif sprintteki iş sayıları.",
          ]}
        />
      </header>

      {secenekler.length > 0 && (
        <section
          aria-label="Filtreler"
          className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir"
        >
          <AcilirFiltre
            sol={
              kapsamVar ? (
                <p className="inline-flex flex-wrap items-center gap-2 text-body-md text-muted-foreground">
                  Gösterilen:{" "}
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-body-sm font-medium text-foreground">
                    <Ikon
                      ad="takvim"
                      className="size-3.5 text-muted-foreground"
                    />
                    {kapsamMetni(sprintSecimi, filtre.ekipler)}
                  </span>
                </p>
              ) : (
                <span />
              )
            }
            etkinSayisi={etkinFiltre}
          >
            <FiltreFormu className="flex flex-col gap-5">
              <div className="flex flex-wrap items-end gap-x-6 gap-y-5">
                <label className={ETIKET}>
                  Program
                  <select
                    name="program"
                    defaultValue={secili ? String(secili.id) : ""}
                    className={ALAN}
                  >
                    {secenekler.map((p) => (
                      <option key={p.id} value={String(p.id)}>
                        {p.ad}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={ETIKET}>
                  Sprint
                  <select
                    name={SPRINT_PARAMETRESI}
                    defaultValue={
                      tekSprint ? String(sprintSecimi.sprint.id) : ""
                    }
                    className={ALAN}
                  >
                    <option value="">{AKTIF_SPRINTLER}</option>
                    {sprintler.map((s) => (
                      <option key={s.id} value={String(s.id)}>
                        {s.ad}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={ETIKET}>
                  Ekip ara
                  <span className="relative block">
                    <span className="pointer-events-none absolute inset-y-0 start-3.5 flex items-center text-muted-foreground">
                      <Ikon ad="arama" className="size-4" />
                    </span>
                    <input
                      type="search"
                      name={ARA_PARAMETRESI}
                      defaultValue={ekipAramasi}
                      placeholder="Ekip adı…"
                      className={`${ALAN} w-full ps-10 placeholder:text-muted-foreground`}
                    />
                  </span>
                </label>
                <label className={ETIKET}>
                  Sırala
                  <select
                    name={SIRALA_PARAMETRESI}
                    defaultValue={sirala}
                    className={ALAN}
                  >
                    {SIRALAMA_SECENEKLERI.map((secenek) => (
                      <option key={secenek} value={secenek}>
                        {SIRALAMA_ADLARI[secenek]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <EkipCokluSecim
                key={`${secili?.id ?? ""}|${filtre.ekipler.join("|")}`}
                secenekler={ekipAdlari}
                secili={filtre.ekipler}
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-4 text-body-md text-foreground transition-colors duration-200 hover:bg-muted has-checked:border-primary has-checked:bg-nav-active motion-reduce:transition-none">
                  <input
                    type="checkbox"
                    name={DURUM_PARAMETRESI}
                    value={GERIDE_FILTRE_DEGERI}
                    defaultChecked={yalnizcaGeride}
                    className="accent-primary"
                  />
                  <span>Yalnızca geride ekipleri göster</span>
                </label>
                <button
                  type="submit"
                  className="group/goster inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand ps-5 pe-4 text-body-md font-medium text-primary-foreground shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover active:translate-y-0 motion-reduce:transition-none"
                >
                  Göster
                  <span className="transition-transform duration-200 ease-out group-hover/goster:translate-x-0.5 motion-reduce:transition-none">
                    <Ikon ad="ok" />
                  </span>
                </button>
              </div>
            </FiltreFormu>
          </AcilirFiltre>
        </section>
      )}

      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir">
        <OrtakYenileme
          hata={veri === null}
          sonGuncelleme={sonGuncelleme}
          kaynakUyarisi={kaynakUyarisi}
          bos={<IlkYuklemeHatasi />}
        >
          {veri === null ? null : secili === null ? (
            <p className="text-body-md text-muted-foreground">
              Henüz program yok.
            </p>
          ) : programSatirlari.length === 0 ? (
            <p className="text-body-md text-muted-foreground">
              Bu programda ekip yok.
            </p>
          ) : (
            <>
              {secenekler.length === 0 && (
                <p className="text-body-md text-muted-foreground">
                  Gösterilen:{" "}
                  <span className="text-foreground">
                    {kapsamMetni(sprintSecimi, filtre.ekipler)}
                  </span>
                </p>
              )}
              {!tekSprint && (
                <div className="flex flex-wrap items-center gap-3">
                  <GerideGostergesi
                    durumlar={satirlar.flatMap((s) =>
                      s.durum ? [s.durum] : [],
                    )}
                  />
                  <EkipDurumuOzeti
                    durumlar={satirlar.flatMap((s) =>
                      s.durum ? [s.durum] : [],
                    )}
                  />
                </div>
              )}
              <div className="-mx-1 overflow-x-auto px-1">
                <table className={TABLO}>
                  <thead>
                    <tr className="bg-krem">
                      <th scope="col" className={BASLIK}>
                        Ekip
                      </th>
                      <th scope="col" className={BASLIK}>
                        {tekSprint ? "Sprint" : "Aktif Sprint"}
                      </th>
                      <th scope="col" className={BASLIK}>
                        Durum
                      </th>
                      <th scope="col" className={`${BASLIK} text-right`}>
                        Tamamlanan
                      </th>
                      <th scope="col" className={`${BASLIK} text-right`}>
                        Bekleyen
                      </th>
                      <th scope="col" className={`${BASLIK} text-right`}>
                        Toplam
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {gorunenSatirlar.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="border-b border-border px-3 py-4 text-muted-foreground"
                        >
                          <div className="flex flex-wrap items-center gap-3">
                            <span>
                              {ekipAramasi !== "" || filtre.ekipler.length > 0
                                ? FILTRE_ESLESME_YOK_METNI
                                : yalnizcaGeride
                                  ? GERIDE_EKIP_YOK_METNI
                                  : "Bu sprintte işi olan ekip yok."}
                            </span>
                            {filtreAktif && (
                              <Link
                                href={temizleAdresi}
                                className="group/sifirla inline-flex h-9 items-center justify-center gap-2 rounded-full border border-border bg-card ps-3 pe-4 text-body-sm font-medium text-foreground transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-muted motion-reduce:transition-none"
                              >
                                <Ikon ad="kapat" className="size-3.5" />
                                Filtreleri temizle
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                    {gorunenSatirlar.map((s, i) => (
                      <tr
                        key={s.anahtar}
                        style={{ animationDelay: `${Math.min(i, 20) * 30}ms` }}
                        className={`${SATIR} align-top motion-safe:animate-belir [&>td]:border-b [&>td]:border-border [&>td]:px-3 [&>td]:py-3`}
                      >
                        <td className={ILK_HUCRE}>
                          <span
                            className={`flex items-center gap-3 ${ILK_HUCRE_ICERIK}`}
                          >
                            <span
                              aria-hidden="true"
                              className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-muted font-heading text-heading-sm text-foreground transition-colors duration-200 group-hover/satir:bg-primary group-hover/satir:text-primary-foreground"
                            >
                              {s.ad.charAt(0).toLocaleUpperCase("tr")}
                            </span>
                            <span className="font-medium whitespace-nowrap text-foreground">
                              {s.ad}
                            </span>
                          </span>
                        </td>
                        <td
                          className={
                            s.aktifSprint
                              ? "whitespace-nowrap text-foreground"
                              : "whitespace-nowrap text-muted-foreground"
                          }
                        >
                          {s.sprintMetni}
                          {s.aktifSprint && (
                            <span className="block text-body-sm text-muted-foreground tabular-nums">
                              {s.sprintAraligiMetni}
                            </span>
                          )}
                        </td>
                        <td>
                          {s.durum ? (
                            <EkipDurumuHucresi
                              durum={s.durum}
                              metin={s.durumMetni}
                              enUzunGecikmeGunu={s.enUzunGecikmeGunu}
                              gecikmisAdresi={
                                secili
                                  ? gecikmisKartlarAdresi(
                                      secili.id,
                                      s.anahtar,
                                      listeSorgusu(parametreler),
                                    )
                                  : undefined
                              }
                            />
                          ) : (
                            <span className="text-muted-foreground">
                              {s.durumMetni}
                            </span>
                          )}
                        </td>
                        <td className="text-right tabular-nums">
                          {s.isSayisi ? (
                            <Link
                              prefetch={false}
                              href={`/program/tamamlanan?program=${secili.id}&ekip=${encodeURIComponent(s.anahtar)}${tekSprint ? `&${SPRINT_PARAMETRESI}=${sprintSecimi.sprint.id}` : ""}`}
                              aria-label={`${s.ad} ekibinin tamamlanan işleri: ${s.isSayisi.tamamlanan}`}
                              className={`${SAYI_BAGLANTISI} bg-success-subtle`}
                            >
                              {s.isSayisi.tamamlanan}
                            </Link>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="text-right tabular-nums">
                          {/* Bağlantı seçili sprinti de taşır; liste, sayıyla aynı
                          sprinti gösterir (T-60.1). */}
                          {s.isSayisi ? (
                            <Link
                              prefetch={false}
                              href={`/program/bekleyen?program=${secili.id}&ekip=${encodeURIComponent(s.anahtar)}${tekSprint ? `&${SPRINT_PARAMETRESI}=${sprintSecimi.sprint.id}` : ""}`}
                              aria-label={`${s.ad} ekibinin bekleyen işleri: ${s.isSayisi.bekleyen}`}
                              className={`${SAYI_BAGLANTISI} bg-muted`}
                            >
                              {s.isSayisi.bekleyen}
                            </Link>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="text-right font-heading text-heading-sm text-foreground tabular-nums">
                          {s.isSayisi?.toplam ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </OrtakYenileme>
      </section>
    </main>
  );
}

/**
 * İlk yükleme hatasında (önceki veri yok) tablo sayılar "—" ile görünür
 * (T-52.2, AC-52.3).
 */
function IlkYuklemeHatasi() {
  const basliklar = ["Ekip", "Aktif Sprint", "Durum"];
  const sayilar = ["Tamamlanan", "Bekleyen", "Toplam"];
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className={TABLO}>
        <thead>
          <tr className="bg-krem">
            {basliklar.map((b) => (
              <th key={b} scope="col" className={BASLIK}>
                {b}
              </th>
            ))}
            {sayilar.map((b) => (
              <th key={b} scope="col" className={`${BASLIK} text-right`}>
                {b}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="text-muted-foreground [&>td]:border-b [&>td]:border-border [&>td]:px-3 [&>td]:py-3">
            {basliklar.map((b) => (
              <td key={b}>{SAYI_YOK}</td>
            ))}
            {sayilar.map((b) => (
              <td key={b} className="text-right tabular-nums">
                {SAYI_YOK}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
