import Link from "next/link";

import { oturumuOku } from "@/lib/oturum";

import { ekipListesiErisimi } from "./erisim";
import { ekipListesiAdresi, gecikmisKartlar } from "./gecikmis";
import { seciliProgram } from "./liste";
import { ekipListesiVerisiniOku } from "./veri";

/**
 * Geride ekibin gecikmiş kartları (T-51.1, US-51). Ekip listesinin verisini ve
 * erişim kuralını kullanır; yalnızca Direktörlük görür. Program ve ekip
 * adreste durur (?program=&ekip=); ClickUp kartı yeni sekmede açıldığı için
 * geri dönünce liste aynı kalır. Ekip listesinin seçimleri (sprint, ekip
 * filtresi, Geride filtresi, arama, sıralama) ?geri= ile taşınır; "← Ekipler"
 * listeyi aynı seçimlerle açar.
 */
export async function GecikmisKartlarEkrani({
  program,
  ekip,
  geri,
}: {
  program: string | string[] | undefined;
  ekip: string | string[] | undefined;
  geri?: string | string[] | undefined;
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
  const secili = veri
    ? seciliProgram(program, veri.programlar, veri.bugun)
    : null;
  const sonuc =
    veri && secili && typeof ekip === "string"
      ? gecikmisKartlar(veri, secili.id, ekip)
      : null;

  const geriAdresi = ekipListesiAdresi(geri, secili?.id ?? null);
  const ekipAdi = sonuc && sonuc.durum !== "ekip_yok" ? sonuc.ekip.ad : "Ekip";

  return (
    <main className="flex flex-1 flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <Link
          href={geriAdresi}
          className="text-body-sm text-primary underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          ← Ekipler
        </Link>
        <h1 className="font-heading text-heading-lg">
          {ekipAdi} · Gecikmiş kartlar
        </h1>
        <p className="text-body-md text-muted-foreground">
          Ekibin aktif sprintinde hedef tarihi geçmiş ve kapanmamış kartlar; en
          uzun gecikme en üstte.
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-6">
        {veri === null ? (
          <p className="text-body-md text-muted-foreground">
            Ekip ve sprint verisi okunamadı. Sayfayı yenileyip tekrar deneyin.
          </p>
        ) : sonuc === null || sonuc.durum === "ekip_yok" ? (
          <p className="text-body-md text-muted-foreground">
            Bu programda seçilen ekip bulunamadı.
          </p>
        ) : sonuc.durum === "aktif_sprint_yok" ? (
          <p className="text-body-md text-muted-foreground">
            Aktif sprint yok.
          </p>
        ) : (
          <>
            <p className="text-body-md">
              {sonuc.sprint.ad} ·{" "}
              <span className="tabular-nums">{sonuc.kartlar.length}</span>{" "}
              gecikmiş kart
            </p>
            {sonuc.kartlar.length === 0 ? (
              <p className="text-body-md text-muted-foreground">
                Bu ekipte gecikmiş kart yok.
              </p>
            ) : (
              <table className="w-full text-left text-body-md">
                <thead className="text-label text-muted-foreground">
                  <tr className="border-b border-border">
                    <th scope="col" className="px-3 py-2">
                      Kimlik
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Başlık
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Hedef Tarih
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      Gecikme
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sonuc.kartlar.map((k) => (
                    <tr
                      key={k.id}
                      className="border-b border-border hover:bg-muted"
                    >
                      <td className="px-3 py-2 tabular-nums">
                        <a
                          href={k.adres}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          {k.id}
                          <span className="sr-only">
                            {" "}
                            (ClickUp, yeni sekme)
                          </span>
                        </a>
                      </td>
                      <td className="px-3 py-2">{k.baslik || "—"}</td>
                      <td className="px-3 py-2 tabular-nums">
                        {k.hedefTarihMetni}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {k.gecikmeMetni}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </section>
    </main>
  );
}
