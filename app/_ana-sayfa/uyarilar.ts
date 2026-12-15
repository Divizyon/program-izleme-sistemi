import "server-only";

import { anaSayfaEkipOzeti } from "@/features/ekip-ozeti/ana-sayfa";
import { anaSayfaEtkinlikleri } from "@/features/etkinlikler/ana-sayfa";
import { anaSayfaIlerlemesi } from "@/features/program-ilerlemesi/ana-sayfa";
import type { DegisimYonu } from "@/lib/degisim";
import { DUSUK_KATILIM_ESIGI } from "@/lib/etkinlik-katilim-ozeti";
import { FILTRE_PARAMETRELERI } from "@/lib/ortak-filtre";
import { SUREKLI_DUSUS_ETIKETI } from "@/lib/surekli-dusus";
import { EKRANLAR } from "@/lib/yetki";

import { ekipKisaltmasi } from "./metinler";

// Ana sayfanın dikkat işaretleri (deneme/ui-ux). Yeni kural yok; var olan
// işaretler tek listede:
// - Program İlerlemesi'nin dikkat nedenleri (E6-T05): Katılım: Kritik,
//   Üretim: Geride, Gelişim; seçili (aktif) sprint için.
// - Ekip özetinin sürekli düşüş eğilimi (T-33.1).
// - Bu ay düşük katılımlı etkinlikler (E10-T05, eşik %20).
// Aynı ekibin uyarıları birleşir; kritik olanlar önce. Yalnızca ekip ve
// etkinlik düzeyi. Okumalar istek başına bir kez (cache); kart destesi ve
// liste aynı sonucu kullanır.

export interface Uyari {
  anahtar: string;
  /** Ekip uyarısında ekibin kimliği (ortak.squads); etkinlikte null. */
  ekipId: string | null;
  kisaltma: string;
  baslik: string;
  nedenler: string[];
  /** Sağdaki kısa etiket ve tonu. */
  etiket: string;
  ton: "destructive" | "warning";
  /** Ekibin ortalama devamı ve haftalık değişimi (Ekip özeti); yoksa null. */
  devam: {
    oranMetni: string;
    degisim: { yon: DegisimYonu; ikon: string | null; metin: string } | null;
  } | null;
  /** "Ekibi aç" / "Etkinlikleri aç" bağlantısı. */
  adres: string;
}

export type UyariOkumasi =
  { durum: "yetkisiz" } | { durum: "tamam"; uyarilar: Uyari[]; eksik: boolean };

export async function uyarilariOku(): Promise<UyariOkumasi> {
  const [ilerleme, ekipOzeti, etkinlikler] = await Promise.all([
    anaSayfaIlerlemesi(),
    anaSayfaEkipOzeti(),
    anaSayfaEtkinlikleri(),
  ]);
  const okunabilen = [ilerleme, ekipOzeti, etkinlikler].filter(
    (v) => v.durum !== "yetkisiz",
  );
  if (okunabilen.length === 0) return { durum: "yetkisiz" };

  const satirlar = ekipOzeti.durum === "tamam" ? ekipOzeti.satirlar : [];
  const ekipler = new Map<string, Uyari>();
  const ekle = (
    ekipId: string,
    ad: string,
    neden: string,
    ton: Uyari["ton"],
    etiket: string,
  ) => {
    const mevcut = ekipler.get(ekipId);
    if (mevcut) {
      mevcut.nedenler.push(neden);
      if (ton === "destructive" && mevcut.ton !== "destructive") {
        mevcut.ton = ton;
        mevcut.etiket = etiket;
      }
      return;
    }
    const satir = satirlar.find((s) => s.ekipId === ekipId) ?? null;
    ekipler.set(ekipId, {
      anahtar: `ekip:${ekipId}`,
      ekipId,
      kisaltma: ekipKisaltmasi(ad),
      baslik: ad,
      nedenler: [neden],
      etiket,
      ton,
      devam: satir
        ? {
            oranMetni: satir.oranMetni,
            degisim: satir.degisim
              ? {
                  yon: satir.degisim.yon,
                  ikon: satir.degisimIkonu,
                  metin: satir.degisimMetni,
                }
              : null,
          }
        : null,
      // Katılımcı listesinin ekip filtresi ekip adıyla çalışır.
      adres: `${EKRANLAR.katilimci_listesi.adres}?${FILTRE_PARAMETRELERI.ekip}=${encodeURIComponent(ad)}`,
    });
  };

  if (ilerleme.durum === "tamam") {
    for (const e of ilerleme.ekipler) {
      for (const n of e.nedenler) {
        ekle(
          String(e.id),
          e.ad,
          n.metin,
          n.sutun === "gelisim" ? "warning" : "destructive",
          n.sutun === "katilim"
            ? "Kritik"
            : n.sutun === "uretim"
              ? "Geride"
              : "Gelişim",
        );
      }
    }
  }
  for (const s of satirlar) {
    if (s.surekliDusus) {
      ekle(
        s.ekipId,
        s.ad,
        `${SUREKLI_DUSUS_ETIKETI}${s.surekliDususMetni ? ` (${s.surekliDususMetni})` : ""}`,
        "warning",
        SUREKLI_DUSUS_ETIKETI,
      );
    }
  }

  const uyarilar: Uyari[] = [...ekipler.values()].sort(
    (a, b) => Number(b.ton === "destructive") - Number(a.ton === "destructive"),
  );
  if (etkinlikler.durum === "tamam" && etkinlikler.dusukKatilimli > 0) {
    uyarilar.push({
      anahtar: "etkinlik",
      ekipId: null,
      kisaltma: "ET",
      baslik: "Düşük katılımlı etkinlik",
      nedenler: [
        `Bu ay ${etkinlikler.dusukKatilimli} etkinlikte katılım %${DUSUK_KATILIM_ESIGI}'nin altında`,
      ],
      etiket: "Dikkat",
      ton: "warning",
      devam: null,
      adres: EKRANLAR.etkinlikler.adres,
    });
  }
  return {
    durum: "tamam",
    uyarilar,
    eksik: okunabilen.some((v) => v.durum === "hata"),
  };
}
