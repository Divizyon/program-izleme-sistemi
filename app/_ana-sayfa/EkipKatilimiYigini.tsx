"use client";

import { DosyaYigini } from "@/components/DosyaYigini";
import {
  GELISIM_PROGRAMLARI,
  type GelisimProgrami,
} from "@/lib/gelisim-programi";

import type { EkipKatilimiModeli } from "./ekip-katilimi";
import { EkipKatilimiGrafigi } from "./EkipKatilimiGrafigi";

const DOSYALAR = GELISIM_PROGRAMLARI.map((p) => ({
  kod: p.kod,
  ad: `${p.iyelik} etkinlik katılımı`,
}));

/**
 * Ana sayfa · Programların etkinlik katılımı: her program bir dosya. Sprint
 * görünümü yalnız Yazılım'da (PO, 23 Aralık).
 */
export function EkipKatilimiYigini({
  modeller,
}: {
  modeller: Record<GelisimProgrami, EkipKatilimiModeli>;
}) {
  return (
    <DosyaYigini etiket="Programların etkinlik katılımı" dosyalar={DOSYALAR}>
      {(kod) => (
        <EkipKatilimiGrafigi
          baslik={DOSYALAR.find((d) => d.kod === kod)!.ad}
          model={modeller[kod]}
          sprintSecimi={kod === "yazilim"}
        />
      )}
    </DosyaYigini>
  );
}
