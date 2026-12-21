import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  aramaMetniniTemizle,
  aramaSozcukleri,
  ADI_YOK,
  kayitSatiri,
  sayfaAraligi,
  SAYFA_BOYUTU,
  sayfaSayisi,
  sorguMetni,
  suzgecOzeti,
  suzgeciOku,
  TARIH_UYARISI,
  zamanAraligi,
  type HamKayit,
} from "./sorgu";

const KAYIT: HamKayit = {
  id: 7,
  user_id: "u-direktor",
  participant_id: "u-katilimci",
  accessed_at: "2026-12-14T06:30:00Z",
  screen: "degerlendirme_360",
  unmatched_record_id: null,
  event_id: null,
};
const ADLAR = new Map([
  ["u-direktor", "Ayşe Yılmaz"],
  ["u-katilimci", "Mehmet Demir"],
]);

describe("süzgeç (adresten)", () => {
  it("boş adres: süzgeç yok, ilk sayfa", () => {
    expect(suzgeciOku({})).toEqual({
      baslangic: null,
      bitis: null,
      katilimci: "",
      sayfa: 1,
      uyari: null,
    });
  });

  it("geçerli tarih aralığı ve katılımcı okunur", () => {
    const s = suzgeciOku({
      baslangic: "2026-12-01",
      bitis: "2026-12-14",
      katilimci: " Mehmet  Demir ",
      sayfa: "3",
    });
    expect(s).toMatchObject({
      baslangic: "2026-12-01",
      bitis: "2026-12-14",
      katilimci: "Mehmet Demir",
      sayfa: 3,
      uyari: null,
    });
  });

  it("geçersiz gün, olmayan takvim günü ve yanlış biçim yok sayılır", () => {
    const s = suzgeciOku({ baslangic: "2026-02-30", bitis: "14.12.2026" });
    expect(s.baslangic).toBeNull();
    expect(s.bitis).toBeNull();
    expect(s.uyari).toBeNull();
  });

  it("başlangıç bitişten sonraysa tarih süzgeci uygulanmaz ve uyarı verilir", () => {
    const s = suzgeciOku({ baslangic: "2026-12-14", bitis: "2026-12-01" });
    expect(s.baslangic).toBeNull();
    expect(s.bitis).toBeNull();
    expect(s.uyari).toBe(TARIH_UYARISI);
  });

  it("geçersiz sayfa 1'e düşer", () => {
    for (const sayfa of ["0", "-2", "abc", ""]) {
      expect(suzgeciOku({ sayfa }).sayfa, sayfa).toBe(1);
    }
  });

  it("dizi değer ilk elemandan okunur", () => {
    expect(suzgeciOku({ katilimci: ["Ali", "Veli"] }).katilimci).toBe("Ali");
  });
});

describe("arama metni", () => {
  it("süzgeç söz dizimini bozan karakterler atılır", () => {
    expect(aramaMetniniTemizle("a%b,c(d)*e\"f'g;h:i\\j")).toBe(
      "a b c d e f g h i j",
    );
  });

  it("sözcüklere bölünür; boşluk teke iner", () => {
    expect(aramaSozcukleri("  Ali   Veli ")).toEqual(["Ali", "Veli"]);
    expect(aramaSozcukleri("%%")).toEqual([]);
  });

  it("uzunluk sınırlanır", () => {
    expect(aramaMetniniTemizle("a".repeat(500))).toHaveLength(60);
  });
});

describe("zaman aralığı (Türkiye günü)", () => {
  it("başlangıç günü 00:00'dan, bitiş gününden sonraki gün 00:00'a kadar (UTC+3)", () => {
    expect(
      zamanAraligi({ baslangic: "2026-12-01", bitis: "2026-12-14" }),
    ).toEqual({
      alt: "2026-11-30T21:00:00.000Z",
      ust: "2026-12-14T21:00:00.000Z",
    });
  });

  it("gece yarısına yakın kayıt günün sınırına göre içeride ya da dışarıda", () => {
    const { alt, ust } = zamanAraligi({
      baslangic: "2026-12-14",
      bitis: "2026-12-14",
    });
    const icerde = (iso: string) => iso >= alt! && iso < ust!;
    // 14.12.2026 00:30 (Türkiye) = 13.12.2026 21:30 UTC: içeride
    expect(icerde("2026-12-13T21:30:00.000Z")).toBe(true);
    // 14.12.2026 23:59 (Türkiye) = 14.12.2026 20:59 UTC: içeride
    expect(icerde("2026-12-14T20:59:00.000Z")).toBe(true);
    // 15.12.2026 00:00 (Türkiye) = 14.12.2026 21:00 UTC: dışarıda
    expect(icerde("2026-12-14T21:00:00.000Z")).toBe(false);
    // 13.12.2026 23:59 (Türkiye): dışarıda
    expect(icerde("2026-12-13T20:59:00.000Z")).toBe(false);
  });

  it("boş uç sınırsızdır", () => {
    expect(zamanAraligi({ baslangic: null, bitis: null })).toEqual({
      alt: null,
      ust: null,
    });
    expect(
      zamanAraligi({ baslangic: "2026-12-01", bitis: null }).ust,
    ).toBeNull();
  });
});

describe("sayfalama", () => {
  it("sayfa aralığı 0'dan başlar, sayfa boyutu kadardır", () => {
    expect(sayfaAraligi(1)).toEqual({ ilk: 0, son: SAYFA_BOYUTU - 1 });
    expect(sayfaAraligi(3)).toEqual({
      ilk: 2 * SAYFA_BOYUTU,
      son: 3 * SAYFA_BOYUTU - 1,
    });
  });

  it("sayfa sayısı en az 1", () => {
    expect(sayfaSayisi(0)).toBe(1);
    expect(sayfaSayisi(SAYFA_BOYUTU)).toBe(1);
    expect(sayfaSayisi(SAYFA_BOYUTU + 1)).toBe(2);
  });

  it("adres sorgusu yalnızca dolu süzgeçleri taşır; ilk sayfa yazılmaz", () => {
    const bos = { baslangic: null, bitis: null, katilimci: "" };
    expect(sorguMetni(bos, 1)).toBe("");
    expect(
      sorguMetni(
        { baslangic: "2026-12-01", bitis: null, katilimci: "Ali Veli" },
        2,
      ),
    ).toBe("?baslangic=2026-12-01&katilimci=Ali+Veli&sayfa=2");
  });
});

describe("kayıt satırı (US-5.5.3: kim, kimin, ne zaman)", () => {
  it("görüntüleyen, görüntülenen katılımcı, ekran ve Türkiye saatiyle tarih-saat var", () => {
    expect(kayitSatiri(KAYIT, ADLAR)).toEqual({
      id: 7,
      goruntuleyen: "Ayşe Yılmaz",
      katilimci: "Mehmet Demir",
      ekran: "360° değerlendirme",
      zaman: "14.12.2026 09:30",
      zamanIso: "2026-12-14T06:30:00Z",
    });
  });

  it("adı bulunamayan kişi için açık metin", () => {
    const s = kayitSatiri(KAYIT, new Map());
    expect(s.goruntuleyen).toBe(ADI_YOK);
    expect(s.katilimci).toBe(ADI_YOK);
  });

  it("kişi kolonu boş kayıtlar açıklayıcı metin taşır", () => {
    expect(
      kayitSatiri(
        {
          ...KAYIT,
          screen: "eslesmeyen_kayitlar",
          participant_id: null,
          unmatched_record_id: 42,
        },
        ADLAR,
      ).katilimci,
    ).toBe("Eşleşmeyen kayıt");
    expect(
      kayitSatiri(
        {
          ...KAYIT,
          screen: "etkinlik_detayi",
          participant_id: null,
          event_id: 9,
        },
        ADLAR,
      ).katilimci,
    ).toBe("Etkinlik ad listesi");
    for (const [screen, metin, ekran] of [
      ["uyarilar", "Uyarılar listesi", "Uyarılar"],
      ["erisim_kayitlari", "Erişim kayıtları listesi", "Erişim kayıtları"],
    ]) {
      const satir = kayitSatiri(
        { ...KAYIT, screen, participant_id: null },
        ADLAR,
      );
      expect(satir.katilimci).toBe(metin);
      expect(satir.ekran).toBe(ekran);
    }
  });

  it("tanımsız ekran değeri olduğu gibi gösterilir", () => {
    expect(kayitSatiri({ ...KAYIT, screen: "yeni_ekran" }, ADLAR).ekran).toBe(
      "yeni_ekran",
    );
  });
});

describe("süzgeç özeti", () => {
  it("süzgeç yoksa, aralık ve katılımcı varsa", () => {
    expect(suzgecOzeti({ baslangic: null, bitis: null, katilimci: "" })).toBe(
      "Süzgeç yok",
    );
    expect(
      suzgecOzeti({
        baslangic: "2026-12-01",
        bitis: "2026-12-14",
        katilimci: "Ali",
      }),
    ).toBe('01.12.2026 – 14.12.2026 · katılımcı: "Ali"');
  });
});

describe("değiştirme ve silme yok (koşul 7)", () => {
  const oku = (ad: string) =>
    readFileSync(join(process.cwd(), "features/erisim-kayitlari", ad), "utf8");

  it("okuma dosyası yalnızca select kullanır: insert, update, delete, upsert, rpc yok", () => {
    const kod = oku("veri.ts");
    for (const yasak of [
      ".insert(",
      ".update(",
      ".delete(",
      ".upsert(",
      ".rpc(",
    ]) {
      expect(kod, yasak).not.toContain(yasak);
    }
    expect(kod).not.toMatch(/from "@\/lib\/supabase\/servis"/);
  });

  it("ekranda yalnızca süzgeç formu var: değiştirme ya da silme düğmesi yok", () => {
    const kod = oku("ErisimKayitlariEkrani.tsx");
    expect(kod.match(/<button/g)).toHaveLength(1);
    expect(kod).toContain('type="submit"');
    expect(kod).not.toMatch(/method="post"|use server|Sil\b|Düzenle/);
  });
});
