import {
  bireyselEtkinlikDevami,
  gunEkle,
  haftaAraligi,
  oranHesapla,
  type EtkinlikDevamGirdisi,
  type Gun,
} from "./devam";
import type { HaftaNoktasi } from "./haftalik-devam";

// Ekiplerin haftalık devamı · T-32.1 (US-32)
//
// Program başından bugüne her hafta için her ekibin devam oranı; ekipler tek
// grafikte karşılaştırılır. Hafta ve oran kuralı T-30.1 ile aynı
// (lib/haftalik-devam.ts): Pazartesi–Pazar, Türkiye saati; oran o haftadaki
// gerçekleşmiş etkinliklerle ortak devam kuralından (lib/devam.ts) çıkar,
// Katıldı toplamı / paydalar toplamıdır. Verisiz hafta %0 değil, null.
//
// Ekip üyeliği etkinliğin gününe göre sayılır (karar: Muzaffer, 10 Aralık):
// katılımcı bir etkinliğin gününde hangi ekipteyse o etkinlik o ekibin
// oranına girer. 1 Kasım'da A'ya katılıp 1 Aralık'ta B'ye geçen katılımcı
// Kasım etkinliklerinde A'da, Aralık etkinliklerinde B'de sayılır; A'nın
// Aralık haftalarına ve B'nin Kasım haftalarına hiç girmez. Üyelik
// joined_on günü başlar, left_on günü biter (o gün artık ekipte değildir;
// ekip özetindeki "left_on > bugün" kuralıyla aynı).
//
// Grafikte yalnızca aktif ekipler çizilir: bugün en az bir aktif katılımcısı
// olan ekip (PO kararı, 7 Aralık; ekip seçicisiyle aynı). Kişi bazlı bilgi
// dönmez.

/** Bir katılımcının bir ekipteki üyeliği (ortak.squad_members, "uye" rolü). */
export interface EkipUyeligi {
  ekipId: string;
  katilimciId: string;
  /** Ekibe katıldığı gün (joined_on); o günkü etkinlik sayılır. */
  giris: Gun;
  /** Ekipten ayrıldığı gün (left_on); o gün ve sonrası sayılmaz. Hâlâ ekipteyse null. */
  cikis: Gun | null;
}

export interface Ekip {
  id: string;
  ad: string;
}

export interface EkipHaftalikGirdisi extends EtkinlikDevamGirdisi {
  /** Programın ilk günü; grafik bu günün haftasından başlar. */
  programBaslangic: Gun;
  /** Ortak Veri'deki ekipler (ortak.squads). */
  ekipler: readonly Ekip[];
  uyelikler: readonly EkipUyeligi[];
  /** Programın sprintleri (ana sayfa sprint görünümü); yoksa boş sayılır. */
  sprintler?: readonly { ad: string; baslangic: Gun; bitis: Gun }[];
}

export interface EkipSerisi extends Ekip {
  /** Program başından bugünün haftasına kadar her hafta için bir nokta. */
  noktalar: HaftaNoktasi[];
}

/** Üyelik o gün geçerli mi? */
function uyelikGecerli(u: EkipUyeligi, gun: Gun): boolean {
  return u.giris <= gun && (u.cikis === null || gun < u.cikis);
}

/** Bugün en az bir aktif katılımcısı olan ekipler (PO kararı, 7 Aralık). */
export function aktifEkipKimlikleri(
  uyelikler: readonly EkipUyeligi[],
  bugun: Gun,
): Set<string> {
  return new Set(
    uyelikler.filter((u) => uyelikGecerli(u, bugun)).map((u) => u.ekipId),
  );
}

/**
 * Ekiplerin haftalık devamı. Yalnızca aktif ekipler döner; sıra ekip
 * kimliğine göredir, böylece bir ekibin grafikteki yeri ve rengi yeni ekip
 * eklendiğinde değişmez (yeni ekip sona eklenir).
 */
export function ekipHaftalikDevam(girdi: EkipHaftalikGirdisi): EkipSerisi[] {
  if (girdi.programBaslangic > girdi.bugun) return [];
  const aktifler = aktifEkipKimlikleri(girdi.uyelikler, girdi.bugun);
  const ekipler = girdi.ekipler
    .filter((e) => aktifler.has(e.id))
    .sort((a, b) => kimlikSirasi(a.id, b.id));

  const sonHafta = haftaAraligi(girdi.bugun).baslangic;
  const haftalar: { no: number; baslangic: Gun; bitis: Gun }[] = [];
  for (
    let baslangic = haftaAraligi(girdi.programBaslangic).baslangic, no = 1;
    baslangic <= sonHafta;
    baslangic = gunEkle(baslangic, 7), no++
  ) {
    haftalar.push({ no, baslangic, bitis: gunEkle(baslangic, 6) });
  }

  return ekipler.map((ekip) => ({
    id: ekip.id,
    ad: ekip.ad,
    noktalar: aralikDevami(
      girdi,
      girdi.uyelikler.filter((u) => u.ekipId === ekip.id),
      haftalar,
    ).map((n) => ({ ...n, devamEdiyor: n.baslangic === sonHafta })),
  }));
}

export interface AralikNoktasi {
  baslangic: Gun;
  bitis: Gun;
  oran: number | null;
  payda: number;
}

/**
 * Verilen üyeliklerdeki katılımcıların her aralıktaki toplu devamı (haftalık
 * hesapla aynı kural). Ekip için o ekibin üyelikleri, program ortalaması için
 * bütün üyelikler verilir; aralık hafta ya da sprint olabilir.
 */
export function aralikDevami<T extends { baslangic: Gun; bitis: Gun }>(
  girdi: EtkinlikDevamGirdisi,
  uyelikler: readonly EkipUyeligi[],
  araliklar: readonly T[],
): (T & { oran: number | null; payda: number })[] {
  const katilimcilar = [...new Set(uyelikler.map((u) => u.katilimciId))];
  return araliklar.map((aralik) => {
    const aralikEtkinlikleri = girdi.etkinlikler.filter(
      (e) => aralik.baslangic <= e.gun && e.gun <= aralik.bitis,
    );
    let katildi = 0;
    let payda = 0;
    for (const katilimciId of katilimcilar) {
      const kendi = uyelikler.filter((u) => u.katilimciId === katilimciId);
      const etkinlikler = aralikEtkinlikleri.filter((e) =>
        kendi.some((u) => uyelikGecerli(u, e.gun)),
      );
      if (etkinlikler.length === 0) continue;
      const ilkGiris = kendi.reduce(
        (en, u) => (u.giris < en ? u.giris : en),
        kendi[0].giris,
      );
      const sonuc = bireyselEtkinlikDevami(katilimciId, ilkGiris, {
        etkinlikler,
        kayitlar: girdi.kayitlar,
        sayilar: girdi.sayilar,
        bugun: girdi.bugun,
      });
      katildi += sonuc.katildi;
      payda += sonuc.payda;
    }
    return { ...aralik, oran: oranHesapla(katildi, payda), payda };
  });
}

/** Sayısal kimlikler sayı olarak, diğerleri metin olarak sıralanır. */
function kimlikSirasi(a: string, b: string): number {
  const x = Number(a);
  const y = Number(b);
  if (Number.isFinite(x) && Number.isFinite(y)) return x - y;
  return a.localeCompare(b, "tr");
}
