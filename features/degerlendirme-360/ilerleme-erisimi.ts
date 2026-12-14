import type { ErisimKaydi, TopluErisimKaydiDeposu } from "@/lib/erisim-kaydi";
import { kisiselVeriyiGorebilir, type Oturum } from "@/lib/yetki";

import type { IlerlemeVerisi } from "./ilerlemeyen-yetkinlikler";

// İlerlemeyen yetkinliklerde kişi düzeyi veri ve erişim kaydı · E5-T07
// (#195 incelemesi, Selçuk 13 Aralık). Katılımcı adları görünen her açılışta
// gösterilen her katılımcı için erişim kaydı yazılır; ekran değeri
// "degerlendirme_360" (360° sonuçlarıyla aynı, dv tarafında değişiklik yok).
// Kişisel veriyi göremeyen role katılımcı düzeyi hiç gönderilmez.
// Kayıt yazılamazsa kişi düzeyi gösterilmez (360° okumasıyla aynı: yarım
// kayıtla ekran gösterilmez).

/** Verideki katılımcılar (katılımcı düzeyi işaretler ve kırılım), tekil. */
export function gosterilenKatilimcilar(v: IlerlemeVerisi): string[] {
  const kimlikler = new Set<string>();
  for (const i of v.isaretler)
    if (i.duzey === "katilimci" && i.katilimciId) kimlikler.add(i.katilimciId);
  for (const k of v.kirilim)
    if (k.duzey === "katilimci" && k.katilimciId) kimlikler.add(k.katilimciId);
  return [...kimlikler].sort();
}

/** Katılımcı düzeyi işaretler ve kırılım çıkarılmış veri. */
export function katilimcisiz(v: IlerlemeVerisi): IlerlemeVerisi {
  return {
    isaretler: v.isaretler.filter((i) => i.duzey !== "katilimci"),
    kirilim: v.kirilim.filter((k) => k.duzey !== "katilimci"),
  };
}

/**
 * Ekrana gidecek veri. Kişisel veriyi görebilen rolde erişim kayıtları yazılır
 * ve veri olduğu gibi döner; göremeyen rolde ya da kayıt yazılamazsa
 * katılımcı düzeyi çıkarılır. Veri yoksa (E5-T06 gelmedi) null.
 */
export async function ilerlemeyiHazirla(
  veri: IlerlemeVerisi | null,
  girdi: {
    oturum: Oturum;
    erisimDeposu: TopluErisimKaydiDeposu;
    simdi?: () => Date;
  },
): Promise<IlerlemeVerisi | null> {
  if (veri === null || girdi.oturum === null) return null;
  const { oturum, simdi = () => new Date() } = girdi;
  if (!kisiselVeriyiGorebilir(oturum.rol)) return katilimcisiz(veri);

  const kisiler = gosterilenKatilimcilar(veri);
  if (kisiler.length === 0) return veri;
  const zaman = simdi();
  const kayitlar: ErisimKaydi[] = kisiler.map((katilimciId) => ({
    kullaniciId: oturum.kullaniciId,
    katilimciId,
    ekran: "degerlendirme_360",
    zaman,
  }));
  try {
    await girdi.erisimDeposu.ekleHepsi(kayitlar);
    return veri;
  } catch {
    return katilimcisiz(veri);
  }
}
