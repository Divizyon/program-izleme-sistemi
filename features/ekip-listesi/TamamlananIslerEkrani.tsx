import { FiltreFormu } from "@/components/FiltreFormu";
import Link from "next/link";

import { Ikon } from "@/components/Ikon";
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

import { ekipListesiErisimi } from "./erisim";
import { kartDetayiAdresi } from "./kart-detayi";
import {
  programinEkipleri,
  seciliProgram,
  SPRINT_PARAMETRESI,
  SPRINT_SECIMI_VARSAYILAN,
  sprintSecimiOku,
} from "./liste";
import { FiltreKaldir } from "./FiltreKaldir";
import { ListeGecisi } from "./ListeGecisi";
import { ListeIlkYuklemeHatasi } from "./ListeIlkYuklemeHatasi";
import { listeSayilari } from "./sayilar";
import { tamamlananIsler } from "./tamamlanan";
import { TamamlananIslerTablosu } from "./TamamlananIslerTablosu";
import { ekipListesiVerisiniOku } from "./veri";

type Parametre = string | string[] | undefined;

/**
 * Tamamlanan işler listesi (T-54.1, US-54). Ekip listesinin parçasıdır; aynı
 * veriyi okur ve aynı erişim kuralını kullanır (yalnızca Direktörlük). Kişi
 * gösterilmez: atanan kişi / sorumlu saklanmıyor (PO kararı, 6 Aralık 2026).
 */
export async function TamamlananIslerEkrani({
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
  const ekipler = veri && secili ? programinEkipleri(veri, secili.id) : [];
  const sprintSecimi =
    veri && secili
      ? sprintSecimiOku(sprint, veri, secili.id)
      : SPRINT_SECIMI_VARSAYILAN;
  const ekipDegeri = typeof ekip === "string" ? ekip : undefined;
  const liste =
    veri && secili && ekipDegeri
      ? tamamlananIsler(veri, secili.id, ekipDegeri, sprintSecimi)
      : null;
  const sayilar =
    veri && secili && ekipDegeri
      ? listeSayilari(veri, secili.id, ekipDegeri, sprintSecimi)
      : null;
  const sprintSorgusu =
    sprintSecimi.tur === "sprint"
      ? `&${SPRINT_PARAMETRESI}=${sprintSecimi.sprint.id}`
      : "";
  const geriAdres = secili
    ? `/program?program=${secili.id}${sprintSorgusu}`
    : "/program";
  // Arama yalnızca tabloyu süzer; başlıktaki "n tamamlanan iş" özeti değişmez.
  const arama = kartAra(liste?.isler ?? [], aramayiOku(ara));

  return (
    <main className="flex flex-1 flex-col gap-5 p-6">
      <Link
        href={geriAdres}
        className="group/geri inline-flex w-fit items-center gap-1.5 rounded-full py-1 text-body-sm text-muted-foreground transition-colors duration-200 hover:text-foreground motion-reduce:transition-none"
      >
        <Ikon
          ad="ok"
          className="size-4 rotate-180 transition-transform duration-200 ease-out group-hover/geri:-translate-x-0.5 motion-reduce:transition-none"
        />
        Ekip listesine dön
      </Link>

      <header className="flex flex-col gap-2 motion-safe:animate-belir">
        <h1 className="font-heading text-heading-lg text-foreground">
          {liste ? `${liste.ekipAdi} · Tamamlanan işler` : "Tamamlanan işler"}
        </h1>
        {liste?.sprintAdi && (
          <p className="flex flex-wrap items-center gap-2 text-body-sm text-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5">
              <Ikon ad="takvim" className="size-3.5 text-muted-foreground" />
              {liste.sprintAdi}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-krem px-2.5 py-0.5">
              <span className="font-heading text-heading-sm tabular-nums">
                {liste.isler.length}
              </span>
              tamamlanan iş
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
            sutunlar={["Kimlik", "Başlık", "Kapanış tarihi"]}
          />
        }
      >
        {veri === null ? null : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <ListeGecisi
                aktif="tamamlanan"
                programId={secili?.id ?? null}
                ekip={ekipDegeri}
                sprintId={
                  sprintSecimi.tur === "sprint" ? sprintSecimi.sprint.id : null
                }
                sayilar={sayilar}
              />

              <FiltreKaldir
                sekme="tamamlanan"
                programId={secili?.id ?? null}
                ekip={ekipDegeri}
                ekipAdi={liste?.ekipAdi}
                sprintId={
                  sprintSecimi.tur === "sprint" ? sprintSecimi.sprint.id : null
                }
                sprintAdi={
                  sprintSecimi.tur === "sprint" ? sprintSecimi.sprint.ad : null
                }
              />
            </div>

            <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir">
              {liste === null ? (
                ekipler.length > 0 && secili && !ekipDegeri ? (
                  <FiltreFormu className="flex flex-wrap items-end gap-3">
                    <input
                      type="hidden"
                      name="program"
                      value={String(secili.id)}
                    />
                    {sprintSecimi.tur === "sprint" && (
                      <input
                        type="hidden"
                        name={SPRINT_PARAMETRESI}
                        value={String(sprintSecimi.sprint.id)}
                      />
                    )}
                    <label className="flex flex-col gap-1.5 text-label text-muted-foreground">
                      Ekip
                      <select
                        name="ekip"
                        defaultValue=""
                        required
                        className="h-10 rounded-full border border-border bg-card px-4 text-body-md text-foreground transition-colors duration-200 hover:bg-muted focus-visible:border-ring motion-reduce:transition-none"
                      >
                        <option value="" disabled>
                          Ekip seçin
                        </option>
                        {ekipler.map((e) => (
                          <option key={e.anahtar} value={e.anahtar}>
                            {e.ad}
                          </option>
                        ))}
                      </select>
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
                  </FiltreFormu>
                ) : (
                  <p className="text-body-md text-muted-foreground">
                    Ekip bulunamadı. Ekip listesinden bir ekip seçin.
                  </p>
                )
              ) : liste.bosMetni !== null ? (
                <p className="text-body-md text-muted-foreground">
                  {liste.bosMetni}
                </p>
              ) : (
                <>
                  {secili && ekipDegeri && (
                    <KartArama
                      arama={arama.arama}
                      korunan={{
                        program: String(secili.id),
                        ekip: ekipDegeri,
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
                    <TamamlananIslerTablosu
                      isler={arama.eslesen}
                      // Kart detayı (T-54.2) filtreleri ve aramayı taşır; dönüşte arama korunur.
                      detayAdresi={(kartId) =>
                        kartDetayiAdresi(kartId, {
                          liste: "tamamlanan",
                          programId: secili?.id ?? null,
                          ekip: ekipDegeri,
                          sprintId:
                            sprintSecimi.tur === "sprint"
                              ? sprintSecimi.sprint.id
                              : null,
                          ara: arama.arama,
                        })
                      }
                    />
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
