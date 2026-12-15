import Link from "next/link";

import { Ikon } from "@/components/Ikon";
import { PanoKarti, PanoMesaji } from "@/components/PanoKarti";
import { anaSayfaEkipOzeti } from "@/features/ekip-ozeti/ana-sayfa";
import { anaSayfaIlerlemesi } from "@/features/program-ilerlemesi/ana-sayfa";
import { formatKisaGun } from "@/lib/tarih";
import { EKRANLAR } from "@/lib/yetki";

import { ekipKisaltmasi, sprintKalanMetni } from "./metinler";

/**
 * Ana sayfadaki "Sprint özeti" kartı (deneme/ui-ux). Yeni hesap ya da eşik
 * yok; var olan durumlardan derlenmiş kısa bir özet:
 * - Sprint ve kalan gün: Program İlerlemesi'nin seçili (aktif) sprinti.
 * - Geride / kritik ekip sayısı: Program İlerlemesi'nin dikkat nedenleri
 *   (E6-T05; Üretim: Geride, Katılım: Kritik, sprint içi oran).
 * - Sürekli düşüş: Ekip özetinin sürekli düşüş eğilimi (T-33.1).
 * Maddeler halinde gösterilir; altta dikkat işaretli ekiplerin kısaltmaları.
 */
export async function SprintOzetiKarti({ sira = 0 }: { sira?: number }) {
  const [ilerleme, ekipOzeti] = await Promise.all([
    anaSayfaIlerlemesi(),
    anaSayfaEkipOzeti(),
  ]);
  if (ilerleme.durum === "yetkisiz") return null;

  return (
    <PanoKarti baslik="Sprint özeti" sira={sira}>
      {ilerleme.durum === "hata" ? (
        <PanoMesaji hata>Sprint verisi alınamadı.</PanoMesaji>
      ) : ilerleme.sprint === null ? (
        <PanoMesaji>Aktif sprint yok.</PanoMesaji>
      ) : (
        <Ozet
          sprint={ilerleme.sprint}
          bugun={ilerleme.bugun}
          kritikEsik={ilerleme.kritikEsik}
          ekipler={ilerleme.ekipler}
          surekliDusus={
            ekipOzeti.durum === "tamam"
              ? ekipOzeti.satirlar.filter((s) => s.surekliDusus).length
              : null
          }
        />
      )}
    </PanoKarti>
  );
}

function Ozet({
  sprint,
  bugun,
  kritikEsik,
  ekipler,
  surekliDusus,
}: {
  sprint: { ad: string; baslangic: string; bitis: string };
  bugun: string;
  kritikEsik: number;
  ekipler: readonly {
    id: number;
    ad: string;
    nedenler: readonly { sutun: string }[];
  }[];
  surekliDusus: number | null;
}) {
  const geride = ekipler.filter((e) =>
    e.nedenler.some((n) => n.sutun === "uretim"),
  ).length;
  const kritik = ekipler.filter((e) =>
    e.nedenler.some((n) => n.sutun === "katilim"),
  ).length;
  const isaretli = ekipler.filter((e) => e.nedenler.length > 0);

  // Maddeler: her biri bir alan; sorun varsa kırmızı, yoksa yeşil nokta.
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
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-heading text-heading-md text-foreground">
          {sprint.ad} · {sprintKalanMetni(sprint, bugun)}
        </p>
        <p className="text-body-sm text-muted-foreground tabular-nums">
          {formatKisaGun(sprint.baslangic)} – {formatKisaGun(sprint.bitis)}
        </p>
      </div>
      <ul className="flex flex-col gap-2 text-body-md text-foreground">
        {maddeler.map((m) => (
          <li
            key={m.anahtar}
            className={`flex items-center ${m.sorun ? "nokta-destructive" : "nokta-success"}`}
          >
            {m.metin}
          </li>
        ))}
      </ul>

      {isaretli.length > 0 && (
        <ul aria-label="Dikkat gerektiren ekipler" className="flex -space-x-2">
          {isaretli.map((e) => (
            <li
              key={e.id}
              title={e.ad}
              className="flex size-9 items-center justify-center rounded-full border-2 border-card bg-foreground font-heading text-label text-background"
            >
              <span aria-hidden="true">{ekipKisaltmasi(e.ad)}</span>
              <span className="sr-only">{e.ad}</span>
            </li>
          ))}
        </ul>
      )}

      <Link
        href={EKRANLAR.program_ilerlemesi.adres}
        prefetch={false}
        className="group/ac mt-auto inline-flex h-10 items-center justify-center gap-2 rounded-full bg-muted px-5 text-body-md font-medium text-foreground transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-muted-hover motion-reduce:transition-none"
      >
        Program ilerlemesini aç
        <Ikon
          ad="ok"
          className="size-4 transition-transform duration-200 ease-out group-hover/ac:translate-x-0.5 motion-reduce:transition-none"
        />
      </Link>
    </div>
  );
}
