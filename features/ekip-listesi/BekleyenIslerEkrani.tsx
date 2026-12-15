import Link from "next/link";

import { UstSeritBasligi } from "@/components/UstSeritBasligi";
import { Ikon } from "@/components/Ikon";
import { KartArama } from "@/components/KartArama";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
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

// Başlık hücresi: krem bant, koyu Montserrat, uçları yuvarlak.
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground";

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
    <main className="flex flex-1 flex-col gap-5 p-6">
      <Link
        href={geriAdres}
        className="group/geri inline-flex w-fit items-center gap-1.5 py-1 text-body-sm text-muted-foreground transition-colors duration-200 hover:text-foreground motion-reduce:transition-none"
      >
        <Ikon
          ad="ok"
          className="size-4 rotate-180 transition-transform duration-200 ease-out group-hover/geri:-translate-x-0.5 motion-reduce:transition-none"
        />
        Ekip listesine dön
      </Link>

      <header className="flex flex-col gap-2 motion-safe:animate-belir">
        {/* Sayfa başlığı üst şeritte (deneme/ui-ux). */}
        <UstSeritBasligi>
          <h1 className="font-heading text-heading-sm text-baslik">
            {liste ? `${liste.ekipAdi} · Bekleyen işler` : "Bekleyen işler"}
          </h1>
        </UstSeritBasligi>
        {liste?.sprintAdi && (
          <p className="flex flex-wrap items-center gap-2 text-body-sm text-foreground">
            <span className="inline-flex items-center gap-1.5 bg-muted px-2.5 py-0.5">
              <Ikon ad="takvim" className="size-3.5 text-muted-foreground" />
              {liste.sprintAdi}
            </span>
            <span className="inline-flex items-center gap-1 bg-krem px-2.5 py-0.5">
              <span className="font-heading text-heading-sm tabular-nums">
                {liste.isler.length}
              </span>
              bekleyen iş
            </span>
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
            <div className="flex flex-wrap items-center justify-between gap-3">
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
            </div>

            <section className="kart flex flex-col gap-4 border border-border bg-card p-5 shadow-card motion-safe:animate-belir">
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
                              Hedef tarih
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {arama.eslesen.map((is, i) => (
                            <tr
                              key={is.id}
                              style={{
                                animationDelay: `${Math.min(i, 20) * 30}ms`,
                              }}
                              className={`${SATIR} motion-safe:animate-belir [&>td]:border-b [&>td]:border-border [&>td]:px-3 [&>td]:py-3`}
                            >
                              <td
                                className={`w-px whitespace-nowrap ${ILK_HUCRE}`}
                              >
                                <span
                                  className={`flex items-center gap-2 font-mono text-body-sm text-muted-foreground ${ILK_HUCRE_ICERIK}`}
                                >
                                  {is.id}
                                </span>
                              </td>
                              <td>
                                {/* Kart detayı (T-54.2): filtreler ve arama adreste taşınır. */}
                                <Link
                                  prefetch={false}
                                  href={kartDetayiAdresi(is.id, {
                                    liste: "bekleyen",
                                    programId: secili?.id ?? null,
                                    ekip:
                                      typeof ekip === "string"
                                        ? ekip
                                        : undefined,
                                    sprintId:
                                      sprintSecimi.tur === "sprint"
                                        ? sprintSecimi.sprint.id
                                        : null,
                                    ara: arama.arama,
                                  })}
                                  className="font-medium text-foreground underline decoration-primary underline-offset-4 hover:decoration-2"
                                >
                                  {is.baslik}
                                </Link>
                                <ClickUpBaglantisi kartId={is.id} />
                              </td>
                              <td className="w-px whitespace-nowrap tabular-nums">
                                <span className="inline-flex items-center gap-2">
                                  <span
                                    className={
                                      is.gecikmis
                                        ? "text-foreground"
                                        : "text-muted-foreground"
                                    }
                                  >
                                    {is.hedefTarihMetni}
                                  </span>
                                  {is.gecikmis && (
                                    <span className="inline-flex items-center bg-destructive-subtle px-2.5 py-0.5 text-body-sm font-medium text-foreground nokta-destructive">
                                      {GECIKMIS}
                                    </span>
                                  )}
                                </span>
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
          </>
        )}
      </OrtakYenileme>
    </main>
  );
}
