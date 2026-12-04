import { describe, expect, it } from "vitest";

import {
  KRITIK_ESIK_UYARISI,
  VARSAYILAN_KRITIK_ESIK,
  gecerliKritikEsik,
  kritikEsigiDuzenleyebilir,
  kritikEsikDogrula,
  kritikEsikSemasi,
} from "./kritik-esik";
import { ROLLER } from "./yetki";

describe("kritikEsikDogrula (form girdisi)", () => {
  it.each([
    ["0", 0],
    ["80", 80],
    ["100", 100],
    [" 75 ", 75],
    ["007", 7],
  ])("%j kabul edilir → %d", (girdi, beklenen) => {
    expect(kritikEsikDogrula(girdi)).toEqual({
      basarili: true,
      deger: beklenen,
    });
  });

  // Tamamlanma koşulu: 101, -1 ve 85,5 reddediliyor ve aralığı belirten uyarı çıkıyor.
  it.each(["101", "-1", "85,5"])(
    "%j reddedilir ve geçerli aralığı söyleyen uyarı döner",
    (girdi) => {
      const sonuc = kritikEsikDogrula(girdi);
      expect(sonuc).toEqual({ basarili: false, uyari: KRITIK_ESIK_UYARISI });
      expect(KRITIK_ESIK_UYARISI).toContain("0 ile 100 arasında");
      expect(KRITIK_ESIK_UYARISI).toContain("tam sayı");
    },
  );

  it.each(["85.5", "", "   ", "abc", "1e2", "%80", "1000", "+5", "8 0"])(
    "%j reddedilir",
    (girdi) => {
      expect(kritikEsikDogrula(girdi).basarili).toBe(false);
    },
  );

  it.each([null, undefined, 80, {}])("metin olmayan %j reddedilir", (girdi) => {
    expect(kritikEsikDogrula(girdi).basarili).toBe(false);
  });
});

describe("kritikEsikSemasi (kayıtlı değer)", () => {
  it.each([0, 50, 100])("%d geçerli", (deger) => {
    expect(kritikEsikSemasi.safeParse(deger).success).toBe(true);
  });

  it.each([101, -1, 85.5, Number.NaN, Infinity])("%d geçersiz", (deger) => {
    expect(kritikEsikSemasi.safeParse(deger).success).toBe(false);
  });
});

describe("gecerliKritikEsik", () => {
  // Tamamlanma koşulu: ilk açılışta varsayılan değer geliyor.
  it("kayıt yoksa varsayılanı döner", () => {
    expect(gecerliKritikEsik(null)).toBe(VARSAYILAN_KRITIK_ESIK);
    expect(gecerliKritikEsik(undefined)).toBe(VARSAYILAN_KRITIK_ESIK);
  });

  it("varsayılan değer kendisi de geçerli bir eşik", () => {
    expect(kritikEsikSemasi.safeParse(VARSAYILAN_KRITIK_ESIK).success).toBe(
      true,
    );
  });

  // Tamamlanma koşulu: kaydedilen değer yeni oturumda aynı (okuma tarafı).
  it("kayıtlı değeri olduğu gibi döner", () => {
    expect(gecerliKritikEsik(65)).toBe(65);
    expect(gecerliKritikEsik(0)).toBe(0);
  });

  it("bozuk kayıtta varsayılana düşer", () => {
    expect(gecerliKritikEsik(150)).toBe(VARSAYILAN_KRITIK_ESIK);
    expect(gecerliKritikEsik("70")).toBe(VARSAYILAN_KRITIK_ESIK);
  });
});

describe("kritikEsigiDuzenleyebilir", () => {
  it("yalnızca Direktörlük düzenler", () => {
    const duzenleyenler = ROLLER.filter(kritikEsigiDuzenleyebilir);
    expect(duzenleyenler).toEqual(["direktorluk"]);
  });

  it("rolü olmayan kullanıcı düzenleyemez", () => {
    expect(kritikEsigiDuzenleyebilir(null)).toBe(false);
  });
});
