import { describe, expect, it } from "vitest";

import { ekipDevami, type DevamGirdisi, type DevamKaydi } from "./devam";
import {
  direktorlukOzeti,
  ekipToplami,
  topluSatirlariDogrula,
  type TopluSatir,
} from "./direktorluk-toplu";
import { EKRANLAR, ekraniGorebilir, erisimDurumu } from "./yetki";

// Sentetik veri: kişi adları ve kimlikler uydurmadır.
const SATIRLAR: TopluSatir[] = [
  { ekip_id: "ek-3", ekip_adi: "Ekip C", katildi: 18, payda: 30 },
  { ekip_id: "ek-1", ekip_adi: "Ekip A", katildi: 24, payda: 30 },
  { ekip_id: "ek-2", ekip_adi: "Ekip B", katildi: 27, payda: 30 },
];

describe("direktorlukOzeti", () => {
  // Tamamlanma koşulu: 'Program Geneli Ortalama Devam' ve 'Squad Bazlı Toplu Oranlar' açılıyor.
  it("program geneli ortalamayı ve ekip (squad) oranlarını verir", () => {
    const ozet = direktorlukOzeti(SATIRLAR);
    expect(ozet.programOraniMetni).toBe("%76,7"); // 69 / 90
    expect(ozet.ekipler.map((s) => [s.ekipAdi, s.oranMetni])).toEqual([
      ["Ekip A", "%80,0"],
      ["Ekip B", "%90,0"],
      ["Ekip C", "%60,0"],
    ]);
  });

  it("program ortalaması ekip oranlarının ortalaması değil, günler üzerinden", () => {
    const ozet = direktorlukOzeti([
      { ekip_id: "a", ekip_adi: "A", katildi: 9, payda: 10 }, // %90
      { ekip_id: "b", ekip_adi: "B", katildi: 30, payda: 60 }, // %50
    ]);
    // Oranların ortalaması %70 olurdu; doğrusu 39 / 70.
    expect(ozet.programOraniMetni).toBe("%55,7");
  });

  it("paydası 0 olan ekip '—' gösterir ve program ortalamasını bozmaz", () => {
    const ozet = direktorlukOzeti([
      ...SATIRLAR,
      { ekip_id: "ek-4", ekip_adi: "Ekip D", katildi: 0, payda: 0 },
    ]);
    const bos = ozet.ekipler.find((s) => s.ekipId === "ek-4");
    expect(bos?.oran).toBeNull();
    expect(bos?.oranMetni).toBe("—");
    expect(ozet.programOraniMetni).toBe("%76,7");
  });

  it("hiç veri yoksa program oranı '—'", () => {
    const ozet = direktorlukOzeti([]);
    expect(ozet.programOrani).toBeNull();
    expect(ozet.programOraniMetni).toBe("—");
    expect(ozet.ekipler).toEqual([]);
  });

  // Tamamlanma koşulu: ekranda kişi adı, bireysel sayı ve kişi bazlı uyarı yok.
  it("çıktıda yalnızca program ve ekip düzeyinde alan var", () => {
    const ozet = direktorlukOzeti(SATIRLAR);
    expect(Object.keys(ozet).sort()).toEqual([
      "ekipler",
      "programOrani",
      "programOraniMetni",
    ]);
    for (const s of ozet.ekipler) {
      expect(Object.keys(s).sort()).toEqual([
        "ekipAdi",
        "ekipId",
        "oran",
        "oranMetni",
      ]);
    }
  });
});

describe("topluSatirlariDogrula", () => {
  it("geçerli görünüm satırlarını kabul eder", () => {
    expect(topluSatirlariDogrula(SATIRLAR)).toEqual(SATIRLAR);
  });

  // Tamamlanma koşulu: görünümde kişi adı, bireysel sayı ve kişi bazlı uyarı yok.
  it.each([
    ["katilimci_id", "k-1"],
    ["ad_soyad", "Örnek Kişi"],
    ["katilimci_oranlari", [62.5, 91]],
    ["kritik_katilimcilar", ["k-1"]],
    ["uyari", "k-1 kritik devamsız"],
  ])("kişiye ait '%s' alanı gelirse reddeder", (alan, deger) => {
    const satir = { ...SATIRLAR[0], [alan]: deger };
    expect(() => topluSatirlariDogrula([satir])).toThrow(alan);
  });

  it("eksik ya da hatalı alanı reddeder", () => {
    expect(() =>
      topluSatirlariDogrula([{ ekip_id: "a", ekip_adi: "A", katildi: 1 }]),
    ).toThrow("payda");
    expect(() =>
      topluSatirlariDogrula([
        { ekip_id: "a", ekip_adi: "A", katildi: 1.5, payda: 2 },
      ]),
    ).toThrow("katildi");
    expect(() => topluSatirlariDogrula(null)).toThrow();
  });

  it("Katıldı paydadan büyükse reddeder", () => {
    expect(() =>
      topluSatirlariDogrula([
        { ekip_id: "a", ekip_adi: "A", katildi: 5, payda: 4 },
      ]),
    ).toThrow("paydadan büyük");
  });

  it("aynı ekip iki kez gelirse reddeder", () => {
    expect(() => topluSatirlariDogrula([SATIRLAR[0], SATIRLAR[0]])).toThrow(
      "birden çok",
    );
  });
});

describe("ekipToplami (görünümün referansı)", () => {
  const gunler = ["2025-12-01", "2025-12-02", "2025-12-03", "2025-12-04"];
  const girdi = (kayitlar: DevamKaydi[]): DevamGirdisi => ({
    programGunleri: gunler,
    basariliSenkronGunleri: new Set(gunler.slice(0, 3)), // 4. gün senkron yok
    kayitlar,
    bugun: "2025-12-04",
  });
  const kayit = (
    katilimciId: string | null,
    gun: string,
    durum: "attended" | "absent" = "attended",
  ): DevamKaydi => ({ katilimciId, gun, durum });

  const uyeler = [
    { id: "k-1", aktif: true },
    { id: "k-2", aktif: true },
    { id: "k-3", aktif: false },
  ];
  const kayitlar = [
    kayit("k-1", "2025-12-01"),
    kayit("k-1", "2025-12-02"),
    kayit("k-1", "2025-12-03"),
    kayit("k-2", "2025-12-01"),
    kayit("k-2", "2025-12-02", "absent"),
    kayit("k-3", "2025-12-01"), // pasif
    kayit(null, "2025-12-02"), // eşleşmemiş
  ];

  it("ortak devam kuralının ekip sayımıyla aynı toplamı verir", () => {
    const satir = ekipToplami(
      { ekipId: "ek-1", ekipAdi: "Ekip A", uyeler },
      girdi(kayitlar),
    );
    const ekip = ekipDevami(uyeler, girdi(kayitlar));
    expect(satir).toEqual({
      ekip_id: "ek-1",
      ekip_adi: "Ekip A",
      katildi: ekip.katildi,
      payda: ekip.payda,
    });
    // k-1: 3/3 · k-2: 1/3 (3. gün kaydı yok, senkron var → Katılmadı) · 4. gün Kayıt eksik
    expect(satir).toMatchObject({ katildi: 4, payda: 6 });
  });

  it("ürettiği satır görünüm şemasından geçer", () => {
    const satir = ekipToplami(
      { ekipId: "ek-1", ekipAdi: "Ekip A", uyeler },
      girdi(kayitlar),
    );
    expect(topluSatirlariDogrula([satir])).toEqual([satir]);
  });
});

describe("Direktörlük erişimi (T-21.0 matrisiyle)", () => {
  it("toplu görünüm Direktörlüğe açık, rolsüz hesaba kapalı", () => {
    expect(ekraniGorebilir("direktor", "direktorluk_ozeti")).toBe(true);
    expect(
      erisimDurumu({ rol: "direktor" }, EKRANLAR.direktorluk_ozeti.adres),
    ).toBe(200);
    expect(erisimDurumu({ rol: null }, EKRANLAR.direktorluk_ozeti.adres)).toBe(
      403,
    );
  });

  it("toplu görünüm 'toplu' veri türünde kalıyor", () => {
    expect(EKRANLAR.direktorluk_ozeti.veri).toBe("toplu");
  });
});
