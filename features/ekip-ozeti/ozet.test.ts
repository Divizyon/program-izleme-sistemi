import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  ekipEtkinlikDevami,
  type EtkinlikDevamGirdisi,
  type EtkinlikKaydi,
  type KayitDurumu,
} from "@/lib/devam";

import type { KatilimOkumaSonucu } from "@/lib/gunluk-katilim";

import {
  devamGirdisiniKur,
  girdiyiKur,
  MENTOR_ROLU,
  type HamVeri,
} from "./donusum";
import { ekipOzetiErisimi } from "./erisim";
import { durumluEkipOzeti, ekipOzeti, type EkipOzetiGirdisi } from "./ozet";
import { BOS_MESAJI, OzetTablosu } from "./OzetTablosu";

// 10 etkinlik, 1–10 Aralık; hepsinin senkronu başarılı.
const etkinlikler = Array.from({ length: 10 }, (_, i) => ({
  id: `E${i + 1}`,
  gun: `2026-12-${String(i + 1).padStart(2, "0")}`,
  senkronBasarili: true,
}));

function kayitlar(
  katilimciId: string,
  durumlar: Record<string, KayitDurumu>,
): EtkinlikKaydi[] {
  return Object.entries(durumlar).map(([etkinlikId, durum]) => ({
    katilimciId,
    etkinlikId,
    durum,
  }));
}

function ilkN(n: number, durum: KayitDurumu): Record<string, KayitDurumu> {
  return Object.fromEntries(
    Array.from({ length: n }, (_, i) => [`E${i + 1}`, durum]),
  );
}

const devam: EtkinlikDevamGirdisi = {
  etkinlikler,
  kayitlar: [
    // A ekibi (iki kişilik örnek ekip): a1 10'un 8'ine katıldı; a2 6 Aralık'ta
    // başladı, sonraki 5 etkinliğin 4'üne katıldı (biri Online) → 12 / 15.
    ...kayitlar("a1", ilkN(8, "attended")),
    ...kayitlar("a2", {
      E6: "attended",
      E7: "online",
      E8: "attended",
      E9: "attended",
    }),
    // B ekibi: b1 10'un 5'ine katıldı, 1 Mazeretli → 5 / 10.
    ...kayitlar("b1", { ...ilkN(5, "attended"), E6: "excused" }),
    // Eşleşmemiş kayıt hiçbir yere girmez.
    { katilimciId: null, etkinlikId: "E1", durum: "attended" },
  ],
  bugun: "2026-12-10",
};

const ham: HamVeri = {
  squadlar: [
    { id: 2, name: "Ekip B" },
    { id: 1, name: "Ekip A" },
    { id: 3, name: "Çınar" },
  ],
  uyelikler: [
    uyelik(1, "a1", "2026-12-01"),
    uyelik(1, "a2", "2026-12-06"),
    uyelik(1, "m1", "2026-11-01", MENTOR_ROLU),
    uyelik(1, "m2", "2026-11-01", MENTOR_ROLU),
    uyelik(2, "b1", "2026-12-01"),
    // Ekipten ayrılmış katılımcı sayılmaz.
    uyelik(2, "b2", "2026-12-01", "participant", "2026-12-05"),
    // Ayrılış tarihi gelecekte olan üye hâlâ ekipte.
    uyelik(3, "c1", "2026-12-01", "participant", "2026-12-31"),
    // Bilinmeyen ekibe ait üyelik atlanır.
    uyelik(99, "x1", "2026-12-01"),
  ],
  kullanicilar: [
    { id: "m1", name: "Zeynep", surname: "Ak" },
    { id: "m2", name: "Ali", surname: "Kaya" },
  ],
};

function uyelik(
  squad_id: number,
  user_id: string,
  joined_on: string,
  member_role = "participant",
  left_on: string | null = null,
): HamVeri["uyelikler"][number] {
  return { squad_id, user_id, member_role, joined_on, left_on };
}

const girdi: EkipOzetiGirdisi = girdiyiKur(ham, devam);
const satirlar = ekipOzeti(girdi);
const satir = (ad: string) => satirlar.find((s) => s.ad === ad);

describe("ekipOzeti", () => {
  it("her ekip bir kez, Türkçe alfabeyle ada göre sıralı", () => {
    expect(satirlar.map((s) => s.ad)).toEqual(["Çınar", "Ekip A", "Ekip B"]);
  });

  it("ekip adı, mentor, katılımcı sayısı ve ortalama devam dolu", () => {
    expect(satir("Ekip A")).toEqual({
      ekipId: "1",
      ad: "Ekip A",
      mentorMetni: "Ali Kaya, Zeynep Ak",
      katilimciSayisi: 2,
      oran: 80,
      oranMetni: "%80,0",
      devamsizEtkinlik: 3,
      // Bugün 10 Aralık (Perşembe): son biten hafta 30 Kasım–6 Aralık,
      // önceki hafta 23–29 Kasım; önceki haftada etkinlik yok → değişim yok.
      degisim: null,
      degisimMetni: "—",
      degisimIkonu: null,
      surekliDusus: null,
      surekliDususMetni: null,
    });
  });

  it("sonradan başlayan katılımcının önceki etkinlikleri ortalamayı düşürmüyor", () => {
    // a2 baştan sayılsaydı 12 / 20 = %60 olurdu.
    expect(satir("Ekip A")?.oranMetni).toBe("%80,0");
  });

  it("ortak kuraldaki ekip ortalamasıyla aynı sayı", () => {
    expect(satir("Ekip A")?.oran).toBe(
      ekipEtkinlikDevami(
        [
          { id: "a1", aktif: true, baslangic: "2026-12-01" },
          { id: "a2", aktif: true, baslangic: "2026-12-06" },
        ],
        devam,
      ).oran,
    );
  });

  it("Mazeretli katılmadı sayılıyor", () => {
    expect(satir("Ekip B")?.oranMetni).toBe("%50,0");
  });

  it("ekipten ayrılan katılımcı ve mentor katılımcı sayısına girmiyor", () => {
    expect(satir("Ekip B")?.katilimciSayisi).toBe(1);
    expect(satir("Çınar")?.katilimciSayisi).toBe(1);
  });

  it("mentoru ya da etkinliği olmayan ekipte —", () => {
    expect(satir("Çınar")).toMatchObject({
      mentorMetni: "—",
      oranMetni: "%0,0",
    });
    const bos = ekipOzeti(
      girdiyiKur(ham, { etkinlikler: [], kayitlar: [], bugun: "2026-12-10" }),
    );
    expect(bos.every((s) => s.oranMetni === "—")).toBe(true);
  });

  it("aynı ekip iki kez gelirse bir satır", () => {
    expect(
      ekipOzeti({ ...girdi, ekipler: [...girdi.ekipler, girdi.ekipler[0]] }),
    ).toHaveLength(3);
  });

  it("Ortak Veri'ye eklenen ekip ayrı işlem yapılmadan listede", () => {
    const yeni = ekipOzeti(
      girdiyiKur(
        { ...ham, squadlar: [...ham.squadlar, { id: 4, name: "Yeni Ekip" }] },
        devam,
      ),
    );
    expect(yeni.map((s) => s.ad)).toContain("Yeni Ekip");
  });

  it("satırlarda yalnızca ekip düzeyinde alan var", () => {
    for (const s of satirlar) {
      expect(Object.keys(s).sort()).toEqual(
        [
          "ad",
          "degisim",
          "degisimIkonu",
          "degisimMetni",
          "devamsizEtkinlik",
          "ekipId",
          "katilimciSayisi",
          "mentorMetni",
          "oran",
          "oranMetni",
          "surekliDusus",
          "surekliDususMetni",
        ].sort(),
      );
    }
  });
});

describe("haftalık değişim (T-31.1)", () => {
  // Bugün Çarşamba 16 Aralık. Son biten hafta 7–13 Aralık, önceki 30 Kasım–6 Aralık.
  // A ekibi önceki hafta (E1–E6) a1: 6/6, a2: E6 katıldı 1/1 → 7/7 = %100;
  // son biten hafta (E7–E10) a1: E7, E8 katıldı 2/4, a2: 3/4 → 5/8 = %62,5.
  const haftalik = ekipOzeti(
    girdiyiKur(ham, { ...devam, bugun: "2026-12-16" }),
  );
  const a = haftalik.find((s) => s.ad === "Ekip A");
  const b = haftalik.find((s) => s.ad === "Ekip B");

  it("son biten hafta − önceki hafta, puan olarak; düşüş ikon ve metinle", () => {
    expect(a).toMatchObject({
      degisim: { puan: -37.5, yon: "dusus" },
      degisimMetni: "−37,5 puan, düşüş",
      degisimIkonu: "▼",
    });
  });

  it("artış ve değişmedi de ikon ve metinle", () => {
    // B önceki hafta 5/6 (E6 Mazeretli), son biten hafta 0/4: düşüş.
    expect(b?.degisim?.yon).toBe("dusus");
    const ekipB = (k: EtkinlikKaydi[]) =>
      ekipOzeti(
        girdiyiKur(ham, { etkinlikler, kayitlar: k, bugun: "2026-12-16" }),
      ).find((s) => s.ad === "Ekip B");
    // Önceki hafta 3/6 = %50, son biten hafta 3/4 = %75 → +25.
    expect(
      ekipB(
        kayitlar("b1", {
          E1: "attended",
          E2: "attended",
          E3: "attended",
          E7: "attended",
          E8: "attended",
          E9: "attended",
        }),
      ),
    ).toMatchObject({ degisimMetni: "+25 puan, artış", degisimIkonu: "▲" });
    // Önceki hafta 3/6 = %50, son biten hafta 2/4 = %50 → 0.
    expect(
      ekipB(
        kayitlar("b1", {
          E1: "attended",
          E2: "attended",
          E3: "attended",
          E7: "attended",
          E8: "attended",
        }),
      ),
    ).toMatchObject({ degisimMetni: "0 puan, değişmedi", degisimIkonu: "■" });
  });

  it("devam eden hafta hesaba girmiyor", () => {
    // Bugün 10 Aralık: E7–E10 devam eden haftada; değişim önceki haftalara bakar.
    expect(satir("Ekip A")?.degisim).toBeNull();
  });
});

describe("sürekli düşüş eğilimi (T-33.1)", () => {
  // Program haftaları: 16–22 Kasım (S1–S4), 30 Kasım–6 Aralık (S5–S8),
  // 7–13 Aralık (S9–S12). 23–29 Kasım'da oturum yok, atlanır. Bugün 16 Aralık.
  const gunler = [
    "2026-11-16",
    "2026-11-17",
    "2026-11-18",
    "2026-11-19",
    "2026-11-30",
    "2026-12-01",
    "2026-12-02",
    "2026-12-03",
    "2026-12-07",
    "2026-12-08",
    "2026-12-09",
    "2026-12-10",
  ];
  const oturumlar = gunler.map((gun, i) => ({
    id: `S${i + 1}`,
    gun,
    senkronBasarili: true,
  }));
  const katildi = (...no: number[]) =>
    kayitlar("b1", Object.fromEntries(no.map((n) => [`S${n}`, "attended"])));
  const ekipB = (k: EtkinlikKaydi[], bugun = "2026-12-16") =>
    ekipOzeti(
      girdiyiKur(
        {
          ...ham,
          uyelikler: [uyelik(2, "b1", "2026-11-01")],
        },
        { etkinlikler: oturumlar, kayitlar: k, bugun },
      ),
    ).find((s) => s.ad === "Ekip B");

  it("H1 > H2 > H3 olan ekip etiketli; son iki haftanın oranları yazılı", () => {
    // %100 → %75 → %25
    const b = ekipB(katildi(1, 2, 3, 4, 5, 6, 7, 9));
    expect(b?.surekliDusus?.oranlar).toEqual([100, 75, 25]);
    expect(b?.surekliDususMetni).toBe("Son iki hafta: %75,0 → %25,0");
    const html = renderToStaticMarkup(
      createElement(OzetTablosu, { satirlar: [{ ...b!, durum: null }] }),
    );
    expect(html).toContain("Sürekli Düşüş Eğilimi");
    expect(html).toContain("Son iki hafta: %75,0 → %25,0");
  });

  it("devam eden haftada etiket hesaba girmez; bir sonraki hafta H4 ≥ H3 olunca kalkar", () => {
    const k = katildi(1, 2, 3, 4, 5, 6, 7, 9);
    // 10 Aralık: 7–13 Aralık devam ediyor; yalnız iki program haftası bitmiş.
    expect(ekipB(k, "2026-12-10")?.surekliDusus).toBeNull();
    // 14–20 Aralık'ta %50'lik bir hafta eklenir (H4 = %50 ≥ H3 = %25).
    const ek = [
      ...oturumlar,
      { id: "S13", gun: "2026-12-15", senkronBasarili: true },
      { id: "S14", gun: "2026-12-16", senkronBasarili: true },
    ];
    const sonra = ekipOzeti(
      girdiyiKur(
        { ...ham, uyelikler: [uyelik(2, "b1", "2026-11-01")] },
        {
          etkinlikler: ek,
          kayitlar: [...k, ...kayitlar("b1", { S13: "attended" })],
          bugun: "2026-12-23",
        },
      ),
    ).find((s) => s.ad === "Ekip B");
    expect(sonra?.surekliDusus).toBeNull();
  });

  it("düşüş sürekli değilse etiket yok", () => {
    // %100 → %50 → %75
    expect(
      ekipB(katildi(1, 2, 3, 4, 5, 6, 9, 10, 11))?.surekliDususMetni,
    ).toBeNull();
  });
});

// T-26.1 · Test verisinde oranlar: Ekip A %80, Ekip B %50, Çınar %0.
describe("durumluEkipOzeti", () => {
  const durumlar = (esik: number) =>
    Object.fromEntries(
      durumluEkipOzeti(girdi, esik).map((s) => [s.ad, s.durum]),
    );

  // Task'taki tamamlanma koşulu: üç durumun her biri en az bir ekipte.
  it("eşik 50'de üç durum da görünür: Normal, Sınırda, Kritik", () => {
    expect(durumlar(50)).toEqual({
      "Ekip A": "normal",
      "Ekip B": "sinirda",
      Çınar: "kritik",
    });
  });

  it("her ekibe tek etiket; satır sırası ve diğer alanlar değişmez", () => {
    const durumlu = durumluEkipOzeti(girdi, 50);
    expect(durumlu.map((s) => s.ad)).toEqual(satirlar.map((s) => s.ad));
    expect(durumlu.map(({ durum: _durum, ...s }) => s)).toEqual(satirlar);
  });

  // Task'taki tamamlanma koşulu: eşik değişince etiketler güncelleniyor.
  it("eşik değişince etiketler yeni eşikle hesaplanır (50 → 80)", () => {
    expect(durumlar(80)).toEqual({
      "Ekip A": "sinirda",
      "Ekip B": "kritik",
      Çınar: "kritik",
    });
  });

  it("oranı olmayan ekipte etiket yok", () => {
    const bos = durumluEkipOzeti(
      girdiyiKur(ham, { etkinlikler: [], kayitlar: [], bugun: "2026-12-10" }),
      80,
    );
    expect(bos.every((s) => s.durum === null)).toBe(true);
  });
});

describe("OzetTablosu", () => {
  const render = (s: ReturnType<typeof durumluEkipOzeti>) =>
    renderToStaticMarkup(createElement(OzetTablosu, { satirlar: s }));

  it("Durum sütununda her ekibin etiketi yazılı görünür", () => {
    const html = render(durumluEkipOzeti(girdi, 50));
    expect(html).toContain("Durum");
    for (const metin of ["Normal", "Sınırda", "Kritik"]) {
      expect(html).toContain(metin);
    }
  });

  it("dört sütunu gösterir; katılımcı kimliği ya da bağlantı yok", () => {
    const html = render(durumluEkipOzeti(girdi, 80));
    for (const metin of ["Ekip", "Mentor", "Katılımcı", "Ortalama Devam"]) {
      expect(html).toContain(metin);
    }
    expect(html).toContain("Ali Kaya, Zeynep Ak");
    expect(html).toContain("%80,0");
    for (const kimlik of ["a1", "a2", "b1", "c1"]) {
      expect(html).not.toContain(`>${kimlik}<`);
    }
    expect(html).not.toContain("<a ");
  });

  it("ekip yoksa boş mesajı gösterir", () => {
    expect(render([])).toContain(BOS_MESAJI);
  });
});

describe("ekipOzetiErisimi", () => {
  it("Direktörlük açar, rolsüz 403, oturumsuz 401", () => {
    expect(ekipOzetiErisimi({ kullaniciId: "u-1", rol: "direktor" })).toBe(200);
    expect(ekipOzetiErisimi({ kullaniciId: "u-2", rol: null })).toBe(403);
    expect(ekipOzetiErisimi(null)).toBe(401);
  });
});

describe("devamGirdisiniKur (Dijital Günlük okuması, T-1.1)", () => {
  // gunlukKatiliminiOku()'nun başarılı sonucu: yukarıdaki etkinlikler ve
  // kayıtlar Günlük görünümünden gelmiş gibi. Satırlar kişi düzeyi veridir.
  const tamam: KatilimOkumaSonucu = {
    durum: "tamam",
    etkinlikler: etkinlikler.map((e) => ({
      ...e,
      baslik: null,
      tur: "egitim",
      baslangic: `${e.gun}T06:00:00Z`,
      bitis: null,
    })),
    kayitlar: [...devam.kayitlar],
    satirlar: [],
    hatalar: [],
    eslesmeyenSayisi: 1,
  };

  it("okuma tamamsa etkinlik ve kayıtlar bugünle devam girdisi olur", () => {
    const sonuc = devamGirdisiniKur(tamam, "2026-12-10");
    expect(sonuc?.bugun).toBe("2026-12-10");
    expect(sonuc?.etkinlikler.map((e) => e.id)).toEqual(
      etkinlikler.map((e) => e.id),
    );
    expect(sonuc?.kayitlar).toEqual(devam.kayitlar);
  });

  it("program etkinlikleri verilirse yalnızca onlar sayılır (T-1.1)", () => {
    const programda = new Set(etkinlikler.slice(0, 2).map((e) => e.id));
    const sonuc = devamGirdisiniKur(tamam, "2026-12-10", programda);
    expect(sonuc?.etkinlikler.map((e) => e.id)).toEqual([...programda]);
    expect(sonuc?.kayitlar).toEqual(devam.kayitlar);
    expect(
      devamGirdisiniKur(tamam, "2026-12-10", new Set())?.etkinlikler,
    ).toEqual([]);
  });

  it("kayıtlar kişi kimliğiyle ekiplere eşlenir; oranlar Ortak Veri üyelikleriyle hesaplanır", () => {
    const girdiGunluk = girdiyiKur(
      ham,
      devamGirdisiniKur(tamam, "2026-12-10")!,
    );
    const gunlukSatirlari = ekipOzeti(girdiGunluk);
    const bul = (ad: string) => gunlukSatirlari.find((s) => s.ad === ad);
    // A: (8 + 4) / (10 + 5) = %80; B: 5 / 10 = %50 (Mazeretli katılmadı).
    expect(bul("Ekip A")?.oranMetni).toBe("%80,0");
    expect(bul("Ekip B")?.oranMetni).toBe("%50,0");
    // Doğrudan girdiyle aynı sonuç: okuma katmanı hesabı değiştirmez.
    expect(gunlukSatirlari).toEqual(satirlar);
  });

  it("görünüm henüz yoksa ya da izin yoksa etkinlik yok; ekipler görünür, oran —", () => {
    for (const durum of ["gorunum_yok", "yetkisiz"] as const) {
      const sonuc = devamGirdisiniKur({ durum }, "2026-12-10");
      expect(sonuc).toEqual({
        etkinlikler: [],
        kayitlar: [],
        bugun: "2026-12-10",
      });
      const bos = ekipOzeti(girdiyiKur(ham, sonuc!));
      expect(bos.map((s) => s.ad)).toEqual(["Çınar", "Ekip A", "Ekip B"]);
      expect(bos.every((s) => s.oranMetni === "—")).toBe(true);
    }
  });

  it("okuma hata verirse null; ekran hata mesajı gösterir", () => {
    expect(
      devamGirdisiniKur({ durum: "hata", mesaj: "okunamadı" }, "2026-12-10"),
    ).toBeNull();
  });
});
