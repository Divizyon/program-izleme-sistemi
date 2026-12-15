import { PanoKarti, PanoMesaji } from "@/components/PanoKarti";
import { anaSayfaEkipOzeti } from "@/features/ekip-ozeti/ana-sayfa";
import {
  anaSayfaIlerlemesi,
  sprintIsOzeti,
} from "@/features/program-ilerlemesi/ana-sayfa";
import type { EkipDurumuTuru } from "@/lib/ekip-durumu";
import { formatKisaGun } from "@/lib/tarih";
import { EKRANLAR } from "@/lib/yetki";

import { ekipKisaltmasi, sprintKalanMetni } from "./metinler";

const SUTUN_RENGI: Partial<Record<EkipDurumuTuru, string>> = {
  geride: "bg-destructive",
  planinda: "bg-success",
};

type Ilerleme = Extract<
  Awaited<ReturnType<typeof anaSayfaIlerlemesi>>,
  { durum: "tamam" }
>;

/**
 * Ana sayfadaki "Sprint özeti" kartı (deneme/ui-ux). Eski Sprint özeti ve
 * Sprint işleri kartları tek kartta; yeni hesap ya da eşik yok:
 * - Sol: seçili (aktif) sprint ve kalan gün; Program İlerlemesi'nin dikkat
 *   nedenlerinden (E6-T05) geride / kritik ekip sayısı, Ekip özetinin
 *   sürekli düşüşü (T-33.1); dikkat işaretli ekiplerin kısaltmaları.
 * - Sağ: Üretim sütunu (E6-T02, iş sayımı T-53.0): toplam ve ekip ekip
 *   tamamlanan / planlanan iş, durum (T-48.1) ve çubuk.
 * Başlığın yanında Geride ekiplerin gecikmiş kart sayısı.
 */
export async function SprintOzetiKarti({ sira = 0 }: { sira?: number }) {
  const [ilerleme, ekipOzeti] = await Promise.all([
    anaSayfaIlerlemesi(),
    anaSayfaEkipOzeti(),
  ]);
  if (ilerleme.durum === "yetkisiz") return null;

  const isler = sprintIsOzeti(
    ilerleme.durum === "tamam" ? ilerleme.ekipler : [],
  );

  return (
    <PanoKarti
      baslik="Sprint özeti"
      adres={EKRANLAR.program_ilerlemesi.adres}
      adresAdi="Program İlerlemesi"
      sira={sira}
      sag={
        isler.gecikmis > 0 ? (
          <span className="bg-destructive-subtle px-2.5 py-0.5 text-body-sm text-foreground tabular-nums nokta-destructive">
            {isler.gecikmis} gecikmiş kart
          </span>
        ) : null
      }
    >
      {ilerleme.durum === "hata" ? (
        <PanoMesaji hata>Sprint verisi alınamadı.</PanoMesaji>
      ) : ilerleme.sprint === null ? (
        <PanoMesaji>Aktif sprint yok.</PanoMesaji>
      ) : (
        <div className="flex flex-col gap-4">
          <Durum
            ilerleme={ilerleme}
            sprint={ilerleme.sprint}
            surekliDusus={
              ekipOzeti.durum === "tamam"
                ? ekipOzeti.satirlar.filter((s) => s.surekliDusus).length
                : null
            }
          />
          <Isler isler={isler} sprintAdi={ilerleme.sprint.ad} />
        </div>
      )}
    </PanoKarti>
  );
}

function Durum({
  ilerleme,
  sprint,
  surekliDusus,
}: {
  ilerleme: Ilerleme;
  sprint: NonNullable<Ilerleme["sprint"]>;
  surekliDusus: number | null;
}) {
  const { ekipler, kritikEsik, bugun } = ilerleme;
  const geride = ekipler.filter((e) =>
    e.nedenler.some((n) => n.sutun === "uretim"),
  ).length;
  const kritik = ekipler.filter((e) =>
    e.nedenler.some((n) => n.sutun === "katilim"),
  ).length;
  const isaretli = ekipler.filter((e) => e.nedenler.length > 0);

  // Her madde bir alan; sorun varsa kritik, yoksa olumlu nokta.
  const maddeler: { anahtar: string; metin: string; sorun: boolean }[] = [
    {
      anahtar: "uretim",
      metin:
        geride > 0
          ? `Üretim: ${geride} / ${ekipler.length} ekip geride`
          : "Üretim: geride ekip yok",
      sorun: geride > 0,
    },
    {
      anahtar: "katilim",
      metin:
        kritik > 0
          ? `Katılım: ${kritik} ekip kritik eşiğin (%${kritikEsik}) altında`
          : `Katılım: kritik eşiğin (%${kritikEsik}) altında ekip yok`,
      sorun: kritik > 0,
    },
  ];
  if (surekliDusus !== null) {
    maddeler.push({
      anahtar: "devam",
      metin:
        surekliDusus > 0
          ? `Devam: ${surekliDusus} ekipte sürekli düşüş`
          : "Devam: sürekli düşen ekip yok",
      sorun: surekliDusus > 0,
    });
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <p className="font-heading text-heading-md text-foreground">
          {sprint.ad} · {sprintKalanMetni(sprint, bugun)}
        </p>
        <p className="text-body-sm text-muted-foreground tabular-nums">
          {formatKisaGun(sprint.baslangic)} – {formatKisaGun(sprint.bitis)}
        </p>
      </div>
      <ul className="flex flex-col gap-1.5 text-body-sm text-foreground">
        {maddeler.map((m) => (
          <li
            key={m.anahtar}
            className={`flex items-center border border-border px-3 py-2 ${m.sorun ? "nokta-destructive" : "nokta-success"}`}
          >
            {m.metin}
          </li>
        ))}
      </ul>
      {isaretli.length > 0 && (
        <ul aria-label="Dikkat gerektiren ekipler" className="flex gap-1.5">
          {isaretli.map((e) => (
            <li
              key={e.id}
              title={e.ad}
              className="flex size-8 items-center justify-center bg-muted font-heading text-label text-foreground"
            >
              <span aria-hidden="true">{ekipKisaltmasi(e.ad)}</span>
              <span className="sr-only">{e.ad}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Isler({
  isler,
  sprintAdi,
}: {
  isler: ReturnType<typeof sprintIsOzeti>;
  sprintAdi: string;
}) {
  const { ekipler, tamamlanan, toplam } = isler;
  if (ekipler.length === 0) {
    return <PanoMesaji>Bu sprintte iş verisi olan ekip yok.</PanoMesaji>;
  }
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-heading text-heading-lg text-foreground tabular-nums">
          {tamamlanan} / {toplam}
        </span>
        <span className="text-body-sm text-muted-foreground">
          iş tamamlandı · {sprintAdi}
        </span>
      </p>
      <ul className="flex flex-col gap-2.5">
        {ekipler.map((e, i) => {
          const pay =
            e.isSayisi.toplam === 0
              ? 0
              : e.isSayisi.tamamlanan / e.isSayisi.toplam;
          const geride = e.ekipDurumu?.durum === "geride";
          return (
            <li key={e.id} className="flex min-w-0 flex-col gap-1">
              <span className="flex items-baseline justify-between gap-3 text-body-sm">
                <span className="truncate font-semibold text-foreground">
                  {e.ad}
                </span>
                <span className="shrink-0 whitespace-nowrap text-muted-foreground">
                  <span className="font-semibold text-foreground tabular-nums">
                    {e.isSayisi.tamamlanan} / {e.isSayisi.toplam}
                  </span>{" "}
                  ·{" "}
                  <span
                    className={
                      geride ? "text-foreground nokta-destructive" : undefined
                    }
                  >
                    {e.durumMetni}
                  </span>
                </span>
              </span>
              <span
                aria-hidden="true"
                className="h-1.5 overflow-hidden bg-muted"
              >
                <span
                  style={{
                    width: `${pay * 100}%`,
                    animationDelay: `${i * 60}ms`,
                  }}
                  className={`block h-full origin-left motion-safe:animate-dolum ${
                    (e.ekipDurumu && SUTUN_RENGI[e.ekipDurumu.durum]) ??
                    "cubuk-marka"
                  }`}
                />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
