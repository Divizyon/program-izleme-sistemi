import Link from "next/link";

import { KartArama } from "@/components/KartArama";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import {
  aramaOzeti,
  aramayiOku,
  bosAramaMetni,
  kartAra,
} from "@/lib/kart-arama";
import { oturumuOku } from "@/lib/oturum";
import { clickupUyarisiniOku } from "@/lib/clickup-guncelleme-uyarisi-oku";
import { sonBasariliGuncellemeyiOku } from "@/lib/son-guncelleme-oku";

import { bekleyenIsler, GECIKMIS } from "./bekleyen";
import { ekipListesiErisimi } from "./erisim";
import { kartDetayiAdresi } from "./kart-detayi";
import {
  seciliProgram,
  SPRINT_PARAMETRESI,
  SPRINT_SECIMI_VARSAYILAN,
  sprintSecimiOku,
} from "./liste";
import { ClickUpBaglantisi } from "./ClickUpBaglantisi";
import { FiltreKaldir } from "./FiltreKaldir";
import { ListeGecisi } from "./ListeGecisi";
import { ListeIlkYuklemeHatasi } from "./ListeIlkYuklemeHatasi";
import { listeSayilari } from "./sayilar";
import { ekipListesiVerisiniOku } from "./veri";

type Parametre = string | string[] | undefined;

/**
 * Bekleyen işler listesi (T-55.1, US-55). Ekip listesinin parçasıdır; aynı
 * veriyi okur ve aynı erişim kuralını kullanır (yalnızca Direktörlük). Kişi
 * gösterilmez: sorumlu ClickUp kişisi tutulmuyor (PO kararı, 6 Aralık 2026).
 */
export async function BekleyenIslerEkrani({
  program,
  ekip,
  sprint,
  ara,
}: {
  program: Parametre;
  ekip: Parametre;
  /** Seçili sprint (T-60.1); yoksa aktif sprint. */
  sprint: Parametre;
  /** Arama (T-56.1): US kimliği ya da başlığın bir parçası. */
  ara?: Parametre;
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

  // Veri ve son başarılı ClickUp güncellemesi birlikte okunur (T-58.1).
  const [veri, sonGuncelleme, kaynakUyarisi] = await Promise.all([
    ekipListesiVerisiniOku(),
    sonBasariliGuncellemeyiOku("clickup"),
    clickupUyarisiniOku(),
  ]);
  const secili = veri
    ? seciliProgram(program, veri.programlar, veri.bugun)
    : null;
  const sprintSecimi =
    veri && secili
      ? sprintSecimiOku(sprint, veri, secili.id)
      : SPRINT_SECIMI_VARSAYILAN;
  const liste =
    veri && secili && typeof ekip === "string"
      ? bekleyenIsler(veri, secili.id, ekip, sprintSecimi)
      : null;
  const sayilar =
    veri && secili && typeof ekip === "string"
      ? listeSayilari(veri, secili.id, ekip, sprintSecimi)
      : null;
  const sprintSorgusu =
    sprintSecimi.tur === "sprint"
      ? `&${SPRINT_PARAMETRESI}=${sprintSecimi.sprint.id}`
      : "";
  const geriAdres = secili
    ? `/program?program=${secili.id}${sprintSorgusu}`
    : "/program";
  // Arama yalnızca tabloyu süzer; başlıktaki "n bekleyen iş" özeti değişmez.
  const arama = kartAra(liste?.isler ?? [], aramayiOku(ara));

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <Link
          href={geriAdres}
          className="text-body-sm text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
        >
          ← Ekip listesine dön
        </Link>
        <h1 className="font-heading text-heading-lg">
          {liste ? `${liste.ekipAdi} · Bekleyen işler` : "Bekleyen işler"}
        </h1>
        {liste?.sprintAdi && (
          <p className="text-body-md text-muted-foreground">
            {liste.sprintAdi} · {liste.isler.length} bekleyen iş
          </p>
        )}
      </header>

      {/* Yenileme (T-58.1, AC-58.4): kart durumu ya da sprint kapsamı
          değişince liste ve sayılar sunucudan yeniden okunur; ekip ve sprint
          seçimi adreste kaldığı için korunur. */}
      <OrtakYenileme
        hata={veri === null}
        sonGuncelleme={sonGuncelleme}
        kaynakUyarisi={kaynakUyarisi}
        bos={
          <ListeIlkYuklemeHatasi
            sutunlar={["Kimlik", "Başlık", "Hedef tarih"]}
          />
        }
      >
        {veri === null ? null : (
          <>
            <ListeGecisi
              aktif="bekleyen"
              programId={secili?.id ?? null}
              ekip={typeof ekip === "string" ? ekip : undefined}
              sprintId={
                sprintSecimi.tur === "sprint" ? sprintSecimi.sprint.id : null
              }
              sayilar={sayilar}
            />

            <FiltreKaldir
              sekme="bekleyen"
              programId={secili?.id ?? null}
              ekip={typeof ekip === "string" ? ekip : undefined}
              ekipAdi={liste?.ekipAdi}
              sprintId={
                sprintSecimi.tur === "sprint" ? sprintSecimi.sprint.id : null
              }
              sprintAdi={
                sprintSecimi.tur === "sprint" ? sprintSecimi.sprint.ad : null
              }
            />

            <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
              {liste === null ? (
                <p className="text-body-md text-muted-foreground">
                  Ekip bulunamadı. Ekip listesinden bir ekip seçin.
                </p>
              ) : liste.bosMetni !== null ? (
                <p className="text-body-md text-muted-foreground">
                  {liste.bosMetni}
                </p>
              ) : (
                <>
                  {secili && typeof ekip === "string" && (
                    <KartArama
                      arama={arama.arama}
                      // Seçili sprint (T-60.1) aramayla birlikte adreste kalır.
                      korunan={{
                        program: String(secili.id),
                        ekip,
                        ...(sprintSecimi.tur === "sprint"
                          ? {
                              [SPRINT_PARAMETRESI]: String(
                                sprintSecimi.sprint.id,
                              ),
                            }
                          : {}),
                      }}
                    />
                  )}
                  {arama.arama !== "" && (
                    <p className="text-body-md text-muted-foreground tabular-nums">
                      {aramaOzeti(arama)}
                    </p>
                  )}
                  {arama.eslesen.length === 0 ? (
                    <p className="text-body-md text-muted-foreground">
                      {bosAramaMetni(arama.arama)}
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
                            Hedef tarih
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {arama.eslesen.map((is) => (
                          <tr
                            key={is.id}
                            className="border-b border-border hover:bg-muted"
                          >
                            <td className="px-3 py-2 font-mono text-body-sm">
                              {is.id}
                            </td>
                            <td className="px-3 py-2">
                              {/* Kart detayı (T-54.2): filtreler ve arama adreste taşınır. */}
                              <Link
                                prefetch={false}
                                href={kartDetayiAdresi(is.id, {
                                  liste: "bekleyen",
                                  programId: secili?.id ?? null,
                                  ekip:
                                    typeof ekip === "string" ? ekip : undefined,
                                  sprintId:
                                    sprintSecimi.tur === "sprint"
                                      ? sprintSecimi.sprint.id
                                      : null,
                                  ara: arama.arama,
                                })}
                                className="text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
                              >
                                {is.baslik}
                              </Link>
                              <ClickUpBaglantisi kartId={is.id} />
                            </td>
                            <td className="px-3 py-2 tabular-nums">
                              {is.hedefTarihMetni}
                              {is.gecikmis && (
                                <span className="inline-flex items-center ml-2 rounded-sm bg-destructive-subtle px-2 py-0.5 text-label text-foreground nokta-destructive">
                                  {GECIKMIS}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </>
              )}
            </section>
          </>
        )}
      </OrtakYenileme>
    </main>
  );
}
