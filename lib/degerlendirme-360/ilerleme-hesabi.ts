import type { EnvanterIterasyonu } from "@/lib/envanter-ilerlemesi";
import type { IlerlemeVerisi, YetkinlikEsigi } from "@/lib/ilerleme-isareti";
import { ilerlemeIsaretle } from "@/lib/ilerleme-isaretleme";
import { VARSAYILAN_ILERLEME_ESIGI } from "@/lib/yetkinlik-esigi";

import type { Degerlendirme360Verisi } from "./okuma";

// 360 ekranındaki "ilerleme yok" işaretleri · E5-T07 bağlantısı (C yolu,
// Selçuk 16 Aralık)
//
// İşaretler 360 ekranının zaten okuduğu veriden hesaplanır; ikinci bir 360
// okuması yapılmaz. Hesap E5-T06'nın (`ilerlemeIsaretle`), girdiler:
//   - Dönemler: E5-T04'ün puanı olan seçenekleri, eskiden yeniye.
//   - Puanlar: E5-T04'ün katılımcı × yetkinlik kayıtları.
//   - Envanter: sistem döneminin sprintinin envanter iterasyonu (E5-T05).
//     Aynı sprintteki aktarılan dönemler (başlangıç envanteri, akran) envanter
//     işareti almaz; aynı işaret iki kez çıkmasın.
//   - Eşikler: yetkinlik eşikleri (oturumla okunur), yoksa varsayılan.
//
// Karşılaştırma girdisi yalnız kişi düzeyi yetkisinde dolu (karsilastirma
// null): o durumda işaret hesaplanamaz ve null döner; panel "İlerleme
// işaretleri henüz alınmadı." der. Program İlerlemesi (E6-T05) ve E7-T03
// uyarısı da aynı hesabı aynı okumayla kullanır (lib/ilerleme-isareti-oku.ts,
// A yolu A2).

export interface IlerlemeHesabiGirdisi {
  veri: Pick<
    Degerlendirme360Verisi,
    "karsilastirma" | "envanter" | "donemler" | "donemSecenekleri"
  >;
  /** Okunamadıysa null: işaret hesaplanmaz. */
  esikler: readonly YetkinlikEsigi[] | null;
  yetkinlikKimlikleri: ReadonlyMap<string, string>;
}

/** Seçenek anahtarı → envanter iterasyonu, yalnız sistem dönemleri için. */
function envanterDonemleri(
  g: IlerlemeHesabiGirdisi,
): { donem: string; iterasyon: EnvanterIterasyonu }[] {
  const envanter = g.veri.envanter;
  if (envanter === null || envanter === "hata") return [];
  const iterasyonlar = new Map(
    envanter.iterasyonlar.map((i) => [i.iterasyonId, i]),
  );
  const sprintIterasyonu = new Map(
    envanter.sprintIterasyonlari.map((s) => [s.sprintId, s.iterasyonId]),
  );
  const donemler = new Map(g.veri.donemler.map((d) => [d.donemId, d]));

  const sonuc: { donem: string; iterasyon: EnvanterIterasyonu }[] = [];
  for (const s of g.veri.donemSecenekleri) {
    const sistem = s.donemIdleri
      .map((id) => donemler.get(id))
      .find((d) => d?.kaynak === "system" && d.sprintId !== null);
    if (!sistem?.sprintId) continue;
    const iterasyonId = sprintIterasyonu.get(sistem.sprintId);
    const iterasyon =
      iterasyonId === undefined ? undefined : iterasyonlar.get(iterasyonId);
    if (iterasyon) sonuc.push({ donem: s.anahtar, iterasyon });
  }
  return sonuc;
}

/**
 * Kayıtları dönem sırasına göre dizer, eskiden yeniye (A2, Selçuk 16 Aralık).
 * Seçenekler en yeni üstte geldiği için sıra tersinden alınır; listede
 * olmayan dönem sona kalır. Aynı dönemdekiler gelişteki sırasını korur.
 */
function eskidenYeniye<T extends { donem: string }>(
  kayitlar: readonly T[],
  secenekler: readonly { anahtar: string }[],
): T[] {
  const sira = new Map(
    secenekler.map((s, i) => [s.anahtar, secenekler.length - 1 - i]),
  );
  const yer = (d: string) => sira.get(d) ?? secenekler.length;
  return [...kayitlar].sort((a, b) => yer(a.donem) - yer(b.donem));
}

/**
 * 360 ekranının verisinden işaretler ve kırılım, dönemleri eskiden yeniye.
 * Karşılaştırma girdisi yoksa (kişi düzeyi yetkisi yok) ya da eşikler
 * okunamadıysa null.
 */
export function ilerlemeyiHesapla(
  g: IlerlemeHesabiGirdisi,
): IlerlemeVerisi | null {
  const karsilastirma = g.veri.karsilastirma;
  if (karsilastirma === null || g.esikler === null) return null;
  const veri = ilerlemeIsaretle({
    donemler: [...karsilastirma.secenekler].reverse(),
    puanlar: karsilastirma.kayitlar,
    envanter: envanterDonemleri(g),
    esikler: g.esikler,
    varsayilanEsik: VARSAYILAN_ILERLEME_ESIGI,
    yetkinlikKimlikleri: g.yetkinlikKimlikleri,
  });
  return {
    isaretler: eskidenYeniye(veri.isaretler, g.veri.donemSecenekleri),
    kirilim: eskidenYeniye(veri.kirilim, g.veri.donemSecenekleri),
  };
}
