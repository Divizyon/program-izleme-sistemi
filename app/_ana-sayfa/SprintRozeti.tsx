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
    <div className="flex items-center gap-3 motion-safe:animate-belir">
      <div className="flex min-w-44 flex-col gap-1">
        <p className="flex items-baseline justify-between gap-3 text-body-sm">
          <span className="font-heading font-semibold text-foreground">
            {sprint.ad}
          </span>
          <span className="text-muted-foreground tabular-nums">
            {formatKisaGun(sprint.baslangic)} – {formatKisaGun(sprint.bitis)}
          </span>
        </p>
        <span aria-hidden="true" className="h-1 overflow-hidden bg-krem">
          <span
            className="block h-full origin-left cubuk-marka motion-safe:animate-dolum"
            style={{ width: `${gecen * 100}%` }}
          />
        </span>
      </div>
      <span className="flex h-8 items-center bg-secili px-3 text-body-sm font-semibold whitespace-nowrap text-secili-yazi">
        {sprintKalanMetni(sprint, bugun)}
      </span>
    </div>
  );
}
