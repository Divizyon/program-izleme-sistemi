import { BaslikIpucu } from "@/components/BaslikIpucu";
import { KUTU, SAYFA } from "@/components/gorunum";
import { istanbulGunu } from "@/lib/devam";
import { formatGun } from "@/lib/tarih";

import { sprintRaporuVerisiniOku } from "@/features/raporlar/sprint-verisi";
import { sprintAraligiMetni } from "@/features/raporlar/sprint-ozeti";

import { ArsivPenceresi, type ArsivOgesi } from "../_aylik/ArsivPenceresi";
import {
  ErisimMesaji,
  RAPORLAR_ACIKLAMASI,
  raporlarErisimMesaji,
} from "../_aylik/AylikRaporEkrani";
import { raporAdresi, RaporSeridi } from "../_aylik/RaporSeridi";
import { RaporGecisi } from "../_aylik/gecis";
import { YorumSaglayici } from "./DirektorYorumu";
import { sprintRaporuModeli } from "./model";
import { SprintPdfOnizleme } from "./SprintPdfOnizleme";
import { SprintRaporuIcerigi } from "./SprintRaporuIcerigi";

/**
 * Raporlar · Sprint raporu V1 (PO-S tuvali, 21 Aralık). Rol sunucuda kontrol
 * edilir; yetkisi olmayan role ekran ve veri hiç render edilmez. Sprint
 * adresten (?sprint=) okunur; yoksa başlamış en son sprint. Geçmiş sprintler
 * Rapor arşivi'nden açılır.
 */
export async function SprintRaporuEkrani({
  sprint: sprintParametresi,
  ay,
}: {
  sprint: string | string[] | undefined;
  /** Aylık rapora dönüşte seçili ay korunur. */
  ay: string | string[] | undefined;
}) {
  const mesaj = await raporlarErisimMesaji();
  if (mesaj) return <ErisimMesaji metin={mesaj} />;

  const veri = await sprintRaporuVerisiniOku(sprintParametresi);
  const simdi = new Date();
  const bugun = istanbulGunu(simdi);
  const seciliAy = typeof ay === "string" ? ay : null;
  const { sprint } = veri;
  const model = sprint ? sprintRaporuModeli({ ...veri, sprint, simdi }) : null;

  const arsiv: ArsivOgesi[] = veri.sprintler
    .filter((s) => s.baslangic <= bugun)
    .sort((a, b) => b.baslangic.localeCompare(a.baslangic) || b.id - a.id)
    .map((s) => ({
      anahtar: String(s.id),
      ad: s.ad,
      alt: sprintAraligiMetni(s),
      href: raporAdresi("sprint", { ay: seciliAy, sprint: s.id }),
      guncel: s.baslangic <= bugun && bugun <= s.bitis,
      secili: s.id === sprint?.id,
    }));

  return (
    <YorumSaglayici>
      <main className={SAYFA}>
        <header className="motion-safe:animate-belir">
          <BaslikIpucu baslik="Raporlar" aciklama={[RAPORLAR_ACIKLAMASI]} />
        </header>

        <RaporGecisi gorunum="sprint">
          <RaporSeridi
            gorunum="sprint"
            ust="Sprint raporu"
            baslik={model?.baslik ?? "Sprint raporu"}
            alt={model?.aralik}
            gecisAdresi={raporAdresi("aylik", {
              ay: seciliAy,
              sprint: sprint?.id ?? null,
            })}
            araclar={
              <>
                <ArsivPenceresi
                  altBaslik="Geçmiş sprintlerin raporları"
                  ogeler={arsiv}
                />
                {model?.veriVar && (
                  <SprintPdfOnizleme
                    model={model}
                    hazirlanma={formatGun(bugun)}
                  />
                )}
              </>
            }
          />
          {model?.veriVar ? (
            <SprintRaporuIcerigi model={model} />
          ) : (
            <section className={`${KUTU} py-16 text-center`}>
              <p className="text-body-md text-muted-foreground">
                {model
                  ? `${model.baslik} için hazırlanmış rapor yok.`
                  : "Henüz başlamış bir sprint yok."}
              </p>
            </section>
          )}
        </RaporGecisi>
      </main>
    </YorumSaglayici>
  );
}
