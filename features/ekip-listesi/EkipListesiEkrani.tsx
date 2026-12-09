import Link from "next/link";

import { EkipCokluSecim } from "@/components/EkipCokluSecim";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import { type AdresParametreleri, ortakFiltreyiOku } from "@/lib/ortak-filtre";
import { oturumuOku } from "@/lib/oturum";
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
        <p role="alert" className="text-heading-md text-destructive">
          {erisim === 401
            ? "Bu ekranı görmek için giriş yapın."
            : "403 Yetkisiz Erişim"}
        </p>
      </main>
    );
  }

  // Veri ve son başarılı ClickUp güncellemesi birlikte okunur (T-52.2).
  const [veri, sonGuncelleme] = await Promise.all([
    ekipListesiVerisiniOku(),
    sonBasariliGuncellemeyiOku("clickup"),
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

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">Ekipler</h1>
        <p className="text-body-md text-muted-foreground">
          Seçilen programdaki ekipler, programın aktif sprinti, ekiplerin durumu
          ve aktif sprintteki iş sayıları.
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-6">
        {secenekler.length > 0 && (
          <form method="get" className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-label text-muted-foreground">
              Program
              <select
                name="program"
                defaultValue={secili ? String(secili.id) : ""}
                className="rounded-sm border border-border bg-card px-3 py-2 text-body-md text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {secenekler.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.ad}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-label text-muted-foreground">
              Sprint
              <select
                name={SPRINT_PARAMETRESI}
                defaultValue={tekSprint ? String(sprintSecimi.sprint.id) : ""}
                className="rounded-sm border border-border bg-card px-3 py-2 text-body-md text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <option value="">{AKTIF_SPRINTLER}</option>
                {sprintler.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.ad}
                  </option>
                ))}
              </select>
            </label>
            <EkipCokluSecim
              key={`${secili?.id ?? ""}|${filtre.ekipler.join("|")}`}
              secenekler={ekipAdlari}
              secili={filtre.ekipler}
            />
            <label className="flex flex-col gap-1 text-label text-muted-foreground">
              Ekip ara
              <input
                type="search"
                name={ARA_PARAMETRESI}
                defaultValue={ekipAramasi}
                placeholder="Ekip adı…"
                className="rounded-sm border border-border bg-card px-3 py-2 text-body-md text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1 text-label text-muted-foreground">
              Sırala
              <select
                name={SIRALA_PARAMETRESI}
                defaultValue={sirala}
                className="rounded-sm border border-border bg-card px-3 py-2 text-body-md text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {SIRALAMA_SECENEKLERI.map((secenek) => (
                  <option key={secenek} value={secenek}>
                    {SIRALAMA_ADLARI[secenek]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 rounded-sm border border-border bg-card px-3 py-2 text-body-md text-foreground">
              <input
                type="checkbox"
                name={DURUM_PARAMETRESI}
                value={GERIDE_FILTRE_DEGERI}
                defaultChecked={yalnizcaGeride}
                className="accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              />
              <span>Yalnızca geride ekipleri göster</span>
            </label>
            <button
              type="submit"
              className="rounded-sm bg-primary px-4 py-2 text-body-md text-primary-foreground hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              Göster
            </button>
          </form>
        )}

        <OrtakYenileme
          hata={veri === null}
          sonGuncelleme={sonGuncelleme}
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
              <p className="text-body-md text-muted-foreground">
                Gösterilen:{" "}
                <span className="text-foreground">
                  {kapsamMetni(sprintSecimi, filtre.ekipler)}
                </span>
              </p>
              {!tekSprint && (
                <div className="flex flex-wrap items-center gap-4">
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
              <table className="w-full text-left text-body-md">
                <thead className="text-label text-muted-foreground">
                  <tr className="border-b border-border">
                    <th scope="col" className="px-3 py-2">
                      Ekip
                    </th>
                    <th scope="col" className="px-3 py-2">
                      {tekSprint ? "Sprint" : "Aktif Sprint"}
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Durum
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      Tamamlanan
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      Bekleyen
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      Toplam
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {gorunenSatirlar.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-3 py-4 text-muted-foreground"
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
                              className="inline-flex rounded-sm border border-border bg-card px-3 py-1.5 text-body-sm text-primary hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            >
                              Filtreleri temizle
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                  {gorunenSatirlar.map((s) => (
                    <tr
                      key={s.anahtar}
                      className="border-b border-border hover:bg-muted"
                    >
                      <td className="px-3 py-2">{s.ad}</td>
                      <td
                        className={
                          s.aktifSprint
                            ? "px-3 py-2"
                            : "px-3 py-2 text-muted-foreground"
                        }
                      >
                        {s.sprintMetni}
                        {s.aktifSprint && (
                          <span className="block text-body-sm text-muted-foreground tabular-nums">
                            {s.sprintAraligiMetni}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2">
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
                      <td className="px-3 py-2 text-right tabular-nums">
                        {s.isSayisi ? (
                          <Link
                            href={`/program/tamamlanan?program=${secili.id}&ekip=${encodeURIComponent(s.anahtar)}${tekSprint ? `&${SPRINT_PARAMETRESI}=${sprintSecimi.sprint.id}` : ""}`}
                            aria-label={`${s.ad} ekibinin tamamlanan işleri: ${s.isSayisi.tamamlanan}`}
                            className="text-primary underline hover:text-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            {s.isSayisi.tamamlanan}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {/* Bağlantı seçili sprinti de taşır; liste, sayıyla aynı
                          sprinti gösterir (T-60.1). */}
                        {s.isSayisi ? (
                          <Link
                            href={`/program/bekleyen?program=${secili.id}&ekip=${encodeURIComponent(s.anahtar)}${tekSprint ? `&${SPRINT_PARAMETRESI}=${sprintSecimi.sprint.id}` : ""}`}
                            aria-label={`${s.ad} ekibinin bekleyen işleri: ${s.isSayisi.bekleyen}`}
                            className="text-primary underline hover:text-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            {s.isSayisi.bekleyen}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {s.isSayisi?.toplam ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
    <table className="w-full text-left text-body-md">
      <thead className="text-label text-muted-foreground">
        <tr className="border-b border-border">
          {basliklar.map((b) => (
            <th key={b} scope="col" className="px-3 py-2">
              {b}
            </th>
          ))}
          {sayilar.map((b) => (
            <th key={b} scope="col" className="px-3 py-2 text-right">
              {b}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr className="border-b border-border text-muted-foreground">
          {basliklar.map((b) => (
            <td key={b} className="px-3 py-2">
              {SAYI_YOK}
            </td>
          ))}
          {sayilar.map((b) => (
            <td key={b} className="px-3 py-2 text-right tabular-nums">
              {SAYI_YOK}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}
