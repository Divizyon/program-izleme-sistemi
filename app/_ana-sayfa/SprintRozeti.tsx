import { anaSayfaIlerlemesi } from "@/features/program-ilerlemesi/ana-sayfa";
import { formatKisaGun } from "@/lib/tarih";

import { sprintGecenPayi, sprintKalanMetni } from "./metinler";

/**
 * Sayfa başlığının sağındaki sprint rozeti (deneme/ui-ux): aktif sprintin
 * adı, tarihleri, geçen günlerin çubuğu ve kalan gün. Program İlerlemesi'nin
 * seçili (aktif) sprinti; yetki yoksa ya da sprint yoksa çizilmez.
 */
export async function SprintRozeti() {
  const veri = await anaSayfaIlerlemesi();
  if (veri.durum !== "tamam" || veri.sprint === null) return null;
  const { sprint, bugun } = veri;
  const gecen = sprintGecenPayi(sprint, bugun);

  return (
    <div className="cerceve-pano flex items-center gap-4 bg-card py-2 ps-5 pe-2 motion-safe:animate-belir">
      <div className="flex min-w-52 flex-col gap-1.5">
        <p className="flex items-baseline justify-between gap-3 text-body-sm">
          <span className="font-heading font-semibold text-foreground">
            {sprint.ad}
          </span>
          <span className="text-muted-foreground tabular-nums">
            {formatKisaGun(sprint.baslangic)} – {formatKisaGun(sprint.bitis)}
          </span>
        </p>
        <span aria-hidden="true" className="h-1.5 overflow-hidden bg-krem">
          <span
            className="block h-full origin-left cubuk-marka motion-safe:animate-dolum"
            style={{ width: `${gecen * 100}%` }}
          />
        </span>
      </div>
      <span className="flex h-10 items-center bg-siyah px-4 text-body-sm font-semibold whitespace-nowrap text-page-acik">
        {sprintKalanMetni(sprint, bugun)}
      </span>
    </div>
  );
}
