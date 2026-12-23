import { BaslikIpucu } from "@/components/BaslikIpucu";
import { KUTU, SAYFA } from "@/components/gorunum";
import { istanbulGunu } from "@/lib/devam";
import { formatGun } from "@/lib/tarih";
import { EKRANLAR } from "@/lib/yetki";

import { programRaporuErisimi } from "@/features/raporlar/erisim";
import { sprintRaporuVerisiniOku } from "@/features/raporlar/sprint-verisi";
import { sprintAraligiMetni } from "@/features/raporlar/sprint-ozeti";

import { ArsivPenceresi, type ArsivOgesi } from "../_aylik/ArsivPenceresi";
import { ErisimMesaji, erisimMesaji } from "../_aylik/AylikRaporEkrani";
import { RaporSeridi } from "../_aylik/RaporSeridi";
import { YorumSaglayici } from "./DirektorYorumu";
import { sprintRaporuModeli } from "./model";
import { SprintPdfOnizleme } from "./SprintPdfOnizleme";
import { SprintRaporuIcerigi } from "./SprintRaporuIcerigi";

const ACIKLAMA =
  "Seçilen sprintin raporu; geçmiş sprintler Rapor arşivi'nden açılır. Tarih ve saatler Türkiye saatine göredir.";

/**
 * Yazılım Programı · Program Raporu (Sprint raporu V1, PO-S tuvali, 21 Aralık;
 * Raporlar'dan 23 Aralık'ta taşındı, Sıla Aktaş). Rol sunucuda kontrol edilir; yetkisi olmayan role ekran ve veri hiç render edilmez. Sprint
 * adresten (?sprint=) okunur; yoksa bugünkü programın başlamış en son sprinti
 * (programKapsami; Demo/Seed dönemleri girmez). Geçmiş sprintler Rapor
 * arşivi'nden açılır.
 */
export async function SprintRaporuEkrani({
  sprint: sprintParametresi,
}: {
  sprint: string | string[] | undefined;
}) {
  const mesaj = await erisimMesaji(programRaporuErisimi);
  if (mesaj) return <ErisimMesaji metin={mesaj} />;

  const veri = await sprintRaporuVerisiniOku(sprintParametresi);
  const simdi = new Date();
  const bugun = istanbulGunu(simdi);
  const { sprint } = veri;
  const model = sprint ? sprintRaporuModeli({ ...veri, sprint, simdi }) : null;

  // Liste zaten programın başlamış sprintleri, en yenisi önce.
  const arsiv: ArsivOgesi[] = veri.sprintler.map((s) => ({
    anahtar: String(s.id),
    ad: s.ad,
    alt: sprintAraligiMetni(s),
    href: `${EKRANLAR.program_raporu.adres}?sprint=${s.id}`,
    guncel: s.baslangic <= bugun && bugun <= s.bitis,
    secili: s.id === sprint?.id,
  }));

  return (
    <YorumSaglayici>
      <main className={SAYFA}>
        <header className="motion-safe:animate-belir">
          <BaslikIpucu baslik="Program Raporu" aciklama={[ACIKLAMA]} />
        </header>

        <div className="flex flex-col gap-5">
          <RaporSeridi
            donem={
              model && sprint?.id !== veri.sprintler[0]?.id
                ? `${model.baslik} · ${model.aralik}`
                : undefined
            }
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
        </div>
      </main>
    </YorumSaglayici>
  );
}
