import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  ekipEtkinlikDevami,
  type EtkinlikDevamGirdisi,
  type EtkinlikKaydi,
  type KayitDurumu,
} from "@/lib/devam";

import { girdiyiKur, MENTOR_ROLU, type HamVeri } from "./donusum";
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
          "ekipId",
          "katilimciSayisi",
          "mentorMetni",
          "oran",
          "oranMetni",
        ].sort(),
      );
    }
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
