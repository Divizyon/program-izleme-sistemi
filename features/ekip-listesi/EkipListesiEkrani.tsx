import Link from "next/link";

import { EkipCokluSecim } from "@/components/EkipCokluSecim";
import { type AdresParametreleri, ortakFiltreyiOku } from "@/lib/ortak-filtre";
import { oturumuOku } from "@/lib/oturum";

import { EkipDurumuHucresi, EkipDurumuOzeti } from "./EkipDurumu";
import { ekipListesiErisimi } from "./erisim";
import { gecikmisKartlarAdresi } from "./gecikmis";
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

  const veri = await ekipListesiVerisiniOku();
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
  const tekSprint = sprintSecimi.tur === "sprint";

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-serif text-heading-lg">Ekipler</h1>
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
            <button
              type="submit"
              className="rounded-sm bg-primary px-4 py-2 text-body-md text-primary-foreground hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              Göster
            </button>
          </form>
        )}

        {veri === null ? (
          <p className="text-body-md text-muted-foreground">
            Ekip ve sprint verisi okunamadı. Sayfayı yenileyip tekrar deneyin.
          </p>
        ) : secili === null ? (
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
              <EkipDurumuOzeti
                durumlar={satirlar.flatMap((s) => (s.durum ? [s.durum] : []))}
              />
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
                {satirlar.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-2 text-muted-foreground">
                      Bu sprintte işi olan ekip yok.
                    </td>
                  </tr>
                )}
                {satirlar.map((s) => (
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
                          gecikmisAdresi={
                            secili
                              ? gecikmisKartlarAdresi(secili.id, s.anahtar)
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
      </section>
    </main>
  );
}
