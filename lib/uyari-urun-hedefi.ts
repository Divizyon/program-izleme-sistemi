import type { Gun } from "@/lib/devam";
import {
  EPIC7_ESIKLERI,
  type UyariDurumu,
  type UyariKurali,
} from "@/lib/uyari";

// "Ürün hedefinin gerisinde" uyarısı · E6-T12 (F6.4)
//
// Saf kural. Programın yarısı geçmişse ve gerçekleşen ürün sayısı hedefin
// eşik yüzdesinin (Epic 7 eşiği, varsayılan %50) altındaysa açılır.
// Kararlar (Selçuk ve PO Ayşegül Kocabaş, 14–15 Aralık):
//   - Hedef program dönemi için tek (E6-T09, #226); anahtarı zincirin ilk
//     iterasyonu. Karşılaştırma program dönemi hedefi ile program dönemi
//     boyunca gerçekleşen (E6-T10, lib/gerceklesen-urun-sayimi.ts).
//   - "Programın yarısı" program döneminin yarısı. Program dönemi zincirin
//     son iterasyonunun bitişinde biter; showcase günü sayılmaz.
//   - Konu türü "program" (divizyon-veri#266); kimlik program döneminin
//     anahtarı. Ekip yok (squad_ref boş).
//   - Hedef girilmemişse karşılaştırma yapılmaz, uyarı yok.

export const URUN_HEDEFI_GERISINDE = "urun_hedefi_gerisinde";

/** Uyarının kaynak ekranı: ürün hedefi (E6-T09). */
export const URUN_HEDEFI_BAGLANTISI = "/program/urun-hedefi";

const GUN_MS = 24 * 60 * 60 * 1000;

function gunSayisi(bas: Gun, son: Gun): number {
  return Math.round((Date.parse(son) - Date.parse(bas)) / GUN_MS) + 1;
}

/**
 * Programın yarısı geçti mi: bugüne kadar geçen gün (bugün dahil) program
 * döneminin gün sayısının yarısından fazla. Dönem dışındaysa false.
 */
export function programYarisiGectiMi(
  donem: { baslangic: Gun; bitis: Gun },
  bugun: Gun,
): boolean {
  if (bugun < donem.baslangic || bugun > donem.bitis) return false;
  return (
    gunSayisi(donem.baslangic, bugun) * 2 >
    gunSayisi(donem.baslangic, donem.bitis)
  );
}

export interface UrunHedefiGirdisi {
  /** Program döneminin anahtarı (zincirin ilk iterasyonu). */
  programAnahtari: number;
  donem: { baslangic: Gun; bitis: Gun };
  bugun: Gun;
  /** Geçerli hedef; girilmemişse null. */
  hedef: number | null;
  /** Program dönemi boyunca gerçekleşen ürün sayısı. */
  gerceklesen: number;
  /** Eşik (hedefin yüzdesi). */
  esikYuzde: number;
}

/** "%" metni: tam sayıysa ondalıksız, değilse bir ondalık (tr-TR). */
function yuzdeMetni(n: number): string {
  return n.toLocaleString("tr-TR", { maximumFractionDigits: 1 });
}

/** Hedefin gerisindeyse tek durum (konu program); değilse boş. */
export function urunHedefiDurumlari(g: UrunHedefiGirdisi): UyariDurumu[] {
  if (g.hedef === null || g.hedef <= 0) return [];
  if (!programYarisiGectiMi(g.donem, g.bugun)) return [];
  const oran = (g.gerceklesen / g.hedef) * 100;
  if (oran >= g.esikYuzde) return [];
  const deger = Math.round(oran * 10) / 10;
  return [
    {
      tur: URUN_HEDEFI_GERISINDE,
      konu: { tur: "program", id: String(g.programAnahtari) },
      ekipRef: null,
      aciklama: `Gerçekleşen ${g.gerceklesen} ürün, hedef ${g.hedef} (%${yuzdeMetni(deger)}); eşik %${yuzdeMetni(g.esikYuzde)}.`,
      deger,
      esik: g.esikYuzde,
      baglanti: URUN_HEDEFI_BAGLANTISI,
    },
  ];
}

/**
 * Kural (UyariKurali). `oku` program yoksa null döner (uyarı yok); veri
 * okunamazsa hata fırlatır. Eşik tabloda yoksa varsayılan %50.
 */
export function urunHedefiKurali(b: {
  oku(): Promise<Omit<UrunHedefiGirdisi, "esikYuzde"> | null>;
  esik(): Promise<number | null>;
}): UyariKurali {
  return {
    tur: URUN_HEDEFI_GERISINDE,
    async hesapla() {
      const [g, esik] = await Promise.all([b.oku(), b.esik()]);
      if (!g) return [];
      return urunHedefiDurumlari({
        ...g,
        esikYuzde: esik ?? EPIC7_ESIKLERI.urun_hedefi_yuzde.varsayilan,
      });
    },
  };
}
