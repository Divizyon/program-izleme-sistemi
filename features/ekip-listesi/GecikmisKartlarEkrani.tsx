import Link from "next/link";

import { BaslikIpucu } from "@/components/BaslikIpucu";
import { Ikon } from "@/components/Ikon";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
import { oturumuOku } from "@/lib/oturum";

import { ekipListesiErisimi } from "./erisim";
import { ekipListesiAdresi, gecikmisKartlar } from "./gecikmis";
import { seciliProgram } from "./liste";
import { ekipListesiVerisiniOku } from "./veri";

// Başlık hücresi: krem bant, koyu Montserrat, uçları yuvarlak.
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";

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
    <main className="flex flex-1 flex-col gap-5 p-6">
      <Link
        href={geriAdresi}
        className="group/geri inline-flex w-fit items-center gap-1.5 rounded-full py-1 text-body-sm text-muted-foreground transition-colors duration-200 hover:text-foreground motion-reduce:transition-none"
      >
        <Ikon
          ad="ok"
          className="size-4 rotate-180 transition-transform duration-200 ease-out group-hover/geri:-translate-x-0.5 motion-reduce:transition-none"
        />
        Ekipler
      </Link>

      <header className="motion-safe:animate-belir">
        <BaslikIpucu
          baslik={`${ekipAdi} · Gecikmiş kartlar`}
          aciklama={[
            "Ekibin aktif sprintinde hedef tarihi geçmiş ve kapanmamış kartlar; en uzun gecikme en üstte.",
          ]}
        />
      </header>

      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir">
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
            <p className="flex flex-wrap items-center gap-2 text-body-sm text-foreground">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5">
                <Ikon ad="takvim" className="size-3.5 text-muted-foreground" />
                {sonuc.sprint.ad}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${sonuc.kartlar.length > 0 ? "bg-destructive-subtle nokta-destructive" : "bg-muted"}`}
              >
                <span className="font-heading text-heading-sm tabular-nums">
                  {sonuc.kartlar.length}
                </span>
                gecikmiş kart
              </span>
            </p>
            {sonuc.kartlar.length === 0 ? (
              <p className="text-body-md text-muted-foreground">
                Bu ekipte gecikmiş kart yok.
              </p>
            ) : (
              <div className="-mx-1 overflow-x-auto px-1">
                <table className="w-full border-separate border-spacing-0 text-left text-body-md">
                  <thead>
                    <tr className="bg-krem">
                      <th scope="col" className={BASLIK}>
                        Kimlik
                      </th>
                      <th scope="col" className={BASLIK}>
                        Başlık
                      </th>
                      <th scope="col" className={BASLIK}>
                        Hedef Tarih
                      </th>
                      <th scope="col" className={`${BASLIK} text-right`}>
                        Gecikme
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sonuc.kartlar.map((k, i) => (
                      <tr
                        key={k.id}
                        style={{ animationDelay: `${Math.min(i, 20) * 30}ms` }}
                        className={`${SATIR} motion-safe:animate-belir [&>td]:border-b [&>td]:border-border [&>td]:px-3 [&>td]:py-3`}
                      >
                        <td
                          className={`w-px whitespace-nowrap tabular-nums ${ILK_HUCRE}`}
                        >
                          <span
                            className={`flex items-center gap-2 ${ILK_HUCRE_ICERIK}`}
                          >
                            <a
                              href={k.adres}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-sm font-medium text-foreground underline decoration-primary underline-offset-4 hover:decoration-2"
                            >
                              {k.id}
                              <span className="sr-only">
                                {" "}
                                (ClickUp, yeni sekme)
                              </span>
                            </a>
                          </span>
                        </td>
                        <td className="text-foreground">{k.baslik || "—"}</td>
                        <td className="w-px whitespace-nowrap text-muted-foreground tabular-nums">
                          {k.hedefTarihMetni}
                        </td>
                        <td className="w-px whitespace-nowrap text-right">
                          {k.gecikmeMetni && (
                            <span className="inline-flex items-center rounded-full bg-destructive-subtle px-2.5 py-0.5 text-body-sm font-medium text-foreground tabular-nums nokta-destructive">
                              {k.gecikmeMetni}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
