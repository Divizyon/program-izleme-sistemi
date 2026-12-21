import type { Etkinlik, Gun } from "@/lib/devam";

// Devam sayıları divizyon-veri'den (izleme.gunluk_devam_sayilari, 21 Aralık;
// Selçuk: ekranlar Günlük'ün ham satırlarını okumaz). Hesap kuralı orada,
// lib/devam.ts · bireyselEtkinlikDevami ile birebir.
//
// Ekranların saf hesapları (haftalar, sprintler, aylar, ekip ortalamaları)
// değişmez: bireyselEtkinlikDevami, girdide `sayilar` varsa kişinin
// etkinlik alt kümesindeki sayısını buradan alır. Hangi kişi ve alt
// kümelerin gerektiğini hesabın kendisi söyler: hesapla() hesabı bir kez
// çalıştırıp istenenleri toplar, hepsini (çoğunlukla) tek çağrıda okur ve
// hesabı yeniden çalıştırır.
//
// Fonksiyon alt kümeyi "p_etkinlikler ∩ [bas, bit]" olarak alır. Aynı
// çağrıya giren alt kümeler bu biçimde yazılabiliyorsa birleşir, değilse
// ayrı çağrıya düşer; sonuç her durumda alt kümenin kendisidir.

export interface DevamSayisi {
  katildi: number;
  katilmadi: number;
  online: number;
  mazeretli: number;
  payda: number;
}

export interface DevamSayisiIstegi {
  kisiler: { id: string; baslangic: Gun }[];
  pencereler: { anahtar: string; bas: Gun; bit: Gun }[];
  etkinlikler: string[];
}

/** izleme.gunluk_devam_sayilari'nın bir satırı. */
export interface DevamSayisiSatiri extends DevamSayisi {
  anahtar: string;
  kisi_id: string;
}

export type DevamSayisiOkuyucu = (
  istek: DevamSayisiIstegi,
) => Promise<readonly DevamSayisiSatiri[]>;

const SIFIR: DevamSayisi = {
  katildi: 0,
  katilmadi: 0,
  online: 0,
  mazeretli: 0,
  payda: 0,
};

/** Bir etkinlik alt kümesi: ilk ve son günü, kimlikleri. */
interface Pencere {
  imza: string;
  bas: Gun;
  bit: Gun;
  idler: ReadonlySet<string>;
}

interface Istek extends Pencere {
  anahtar: string;
  kisi: string;
  baslangic: Gun;
}

interface Cagri {
  gunler: Map<string, Gun>;
  pencereler: Map<string, Pencere>;
  kisiler: Map<string, Gun>;
  istekler: Istek[];
}

/** Çağrının etkinlikleri pencerenin aralığında tam olarak onun alt kümesi mi. */
function uyar(gunler: ReadonlyMap<string, Gun>, p: Pencere): boolean {
  let n = 0;
  for (const [id, gun] of gunler) {
    if (gun < p.bas || gun > p.bit) continue;
    if (!p.idler.has(id)) return false;
    n++;
  }
  return n === p.idler.size;
}

export class DevamSayilari {
  private readonly cevaplar = new Map<string, DevamSayisi>();
  private eksikler: Map<string, Istek> | null = null;
  private readonly gunler = new Map<string, Gun>();

  constructor(private readonly okuyucu: DevamSayisiOkuyucu) {}

  /**
   * Kişinin verilen etkinliklerdeki (bugüne kadar, başlangıç gününden
   * itibaren) sayıları. Yalnız hesapla() içinden çağrılır.
   */
  al(
    kisi: string,
    baslangic: Gun,
    etkinlikler: readonly Etkinlik[],
    bugun: Gun,
  ): DevamSayisi {
    const gecmis = etkinlikler.filter((e) => e.gun <= bugun);
    if (gecmis.length === 0) return SIFIR;
    for (const e of gecmis) this.gunler.set(e.id, e.gun);
    const idler = new Set(gecmis.map((e) => e.id));
    const imza = [...idler].sort().join(",");
    const anahtar = `${kisi}|${baslangic}|${imza}`;
    const cevap = this.cevaplar.get(anahtar);
    if (cevap) return cevap;
    if (!this.eksikler)
      throw new Error(
        "Devam sayıları okunmadan hesaplandı; hesap DevamSayilari.hesapla ile çağrılmalı.",
      );
    const gunler = gecmis.map((e) => e.gun).sort();
    this.eksikler.set(anahtar, {
      anahtar,
      kisi,
      baslangic,
      imza,
      bas: gunler[0],
      bit: gunler[gunler.length - 1],
      idler,
    });
    return SIFIR;
  }

  /**
   * Hesabı çalıştırır; eksik sayılar varsa okuyup yeniden çalıştırır. Hesap
   * eşzamanlıdır; aynı nesneyi paylaşan hesaplar birbirinin okuduğunu
   * kullanır.
   */
  async hesapla<T>(hesap: () => T): Promise<T> {
    // Sayıya göre dallanan hesap ikinci turda yeni sayı isteyebilir; üç tur
    // yeter, sonrası hata.
    for (let tur = 0; tur < 3; tur++) {
      const kayit = new Map<string, Istek>();
      this.eksikler = kayit;
      let sonuc: T;
      try {
        sonuc = hesap();
      } finally {
        this.eksikler = null;
      }
      if (kayit.size === 0) return sonuc;
      await Promise.all(
        this.cagrilar([...kayit.values()]).map((c) => this.oku(c)),
      );
    }
    throw new Error("Devam sayıları üç turda tamamlanamadı.");
  }

  /** İstekleri, fonksiyonun tek çağrıda doğru sayacağı gruplara böler. */
  private cagrilar(istekler: readonly Istek[]): Cagri[] {
    const cagrilar: Cagri[] = [];
    const ekle = (gunler: Map<string, Gun>, i: Istek) => {
      for (const id of i.idler) gunler.set(id, this.gunler.get(id)!);
    };
    for (const i of istekler) {
      let c = cagrilar.find((c) => {
        const b = c.kisiler.get(i.kisi);
        if (b !== undefined && b !== i.baslangic) return false;
        const gunler = new Map(c.gunler);
        ekle(gunler, i);
        return [...c.pencereler.values(), i].every((p) => uyar(gunler, p));
      });
      if (!c) {
        c = {
          gunler: new Map(),
          pencereler: new Map(),
          kisiler: new Map(),
          istekler: [],
        };
        cagrilar.push(c);
      }
      ekle(c.gunler, i);
      c.pencereler.set(i.imza, i);
      c.kisiler.set(i.kisi, i.baslangic);
      c.istekler.push(i);
    }
    return cagrilar;
  }

  private async oku(c: Cagri): Promise<void> {
    const adlar = new Map([...c.pencereler.keys()].map((k, n) => [k, `p${n}`]));
    const satirlar = await this.okuyucu({
      kisiler: [...c.kisiler].map(([id, baslangic]) => ({ id, baslangic })),
      pencereler: [...c.pencereler].map(([k, p]) => ({
        anahtar: adlar.get(k)!,
        bas: p.bas,
        bit: p.bit,
      })),
      etkinlikler: [...c.gunler.keys()],
    });
    const bulunan = new Map(
      satirlar.map((s) => [`${s.anahtar}|${s.kisi_id}`, s]),
    );
    for (const i of c.istekler) {
      const s = bulunan.get(`${adlar.get(i.imza)}|${i.kisi}`);
      // Fonksiyonun döndürmediği kişi sıfır sayılır.
      this.cevaplar.set(
        i.anahtar,
        s
          ? {
              katildi: s.katildi,
              katilmadi: s.katilmadi,
              online: s.online,
              mazeretli: s.mazeretli,
              payda: s.payda,
            }
          : SIFIR,
      );
    }
  }
}

/**
 * Devam girdisi taşıyan hesabı çalıştırır: girdide sayılar varsa önce eksik
 * sayılar okunur (DevamSayilari.hesapla), yoksa doğrudan.
 */
export function devamla<T>(
  girdi: { sayilar?: DevamSayilari } | null | undefined,
  hesap: () => T,
): Promise<T> {
  return girdi?.sayilar
    ? girdi.sayilar.hesapla(hesap)
    : Promise.resolve(hesap());
}
