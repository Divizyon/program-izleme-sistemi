import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  ekipEtkinlikDevami,
  type EtkinlikDevamGirdisi,
  type EtkinlikKaydi,
  type KayitDurumu,
} from "@/lib/devam";

import { ekipOzetiErisimi } from "./erisim";
import { ekipOzeti, type EkipOzetiGirdisi } from "./ozet";
import { BOS_MESAJI, OzetTablosu } from "./OzetTablosu";

// 10 etkinlik, 1–10 Aralık; hepsinin senkronu başarılı. Bugün 10 Aralık.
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
    // A ekibi: a1 10'da 8, a2 6. etkinlikten sonra başlıyor, 5'in 4'ü → 12 / 15
    ...kayitlar("a1", ilkN(8, "attended")),
    ...kayitlar("a2", {
      E6: "attended",
      E7: "online",
      E8: "attended",
      E9: "attended",
    }),
    // a3 pasif: hesaba girmez
    ...kayitlar("a3", ilkN(10, "attended")),
    // B ekibi: b1 10'da 5 → %50
    ...kayitlar("b1", ilkN(5, "attended")),
    // Eşleşmemiş kayıt hiçbir yere girmez
    { katilimciId: null, etkinlikId: "E1", durum: "attended" },
  ],
  bugun: "2026-12-10",
};

const girdi: EkipOzetiGirdisi = {
  ekipler: [
    {
      id: "s-b",
      ad: "Ekip B",
      uyeler: [{ id: "b1", aktif: true, baslangic: "2026-12-01" }],
    },
    {
      id: "s-a",
      ad: "Ekip A",
      uyeler: [
        { id: "a1", aktif: true, baslangic: "2026-12-01" },
        { id: "a2", aktif: true, baslangic: "2026-12-06" },
        { id: "a3", aktif: false, baslangic: "2026-12-01" },
      ],
    },
    { id: "s-c", ad: "Çınar", uyeler: [] },
  ],
  devam,
};

describe("ekipOzeti", () => {
  const satirlar = ekipOzeti(girdi);

  it("her ekip bir satır, Türkçe alfabeyle ada göre sıralı", () => {
    expect(satirlar.map((s) => s.ad)).toEqual(["Çınar", "Ekip A", "Ekip B"]);
  });

  it("ekip ortalaması etkinlikler üzerinden; pasif üye ve eşleşmemiş kayıt sayılmaz", () => {
    const a = satirlar.find((s) => s.ekipId === "s-a");
    expect(a).toMatchObject({ aktifUyeSayisi: 2, oranMetni: "%80,0" });
    expect(a?.oran).toBeCloseTo(80);
    expect(satirlar.find((s) => s.ekipId === "s-b")?.oranMetni).toBe("%50,0");
  });

  it("ortak kuraldaki ekip ortalamasıyla aynı sayı", () => {
    const a = satirlar.find((s) => s.ekipId === "s-a");
    expect(a?.oran).toBe(
      ekipEtkinlikDevami(girdi.ekipler[1].uyeler, devam).oran,
    );
  });

  it("aktif üyesi olmayan ekipte oran —", () => {
    expect(satirlar.find((s) => s.ekipId === "s-c")).toMatchObject({
      aktifUyeSayisi: 0,
      oran: null,
      oranMetni: "—",
    });
  });

  it("aynı ekip iki kez gelirse bir satır", () => {
    const tekrar = ekipOzeti({
      ...girdi,
      ekipler: [...girdi.ekipler, girdi.ekipler[0]],
    });
    expect(tekrar).toHaveLength(3);
  });

  it("satırlarda yalnızca ekip düzeyinde alan var", () => {
    for (const s of satirlar) {
      expect(Object.keys(s).sort()).toEqual(
        ["ad", "aktifUyeSayisi", "ekipId", "oran", "oranMetni"].sort(),
      );
    }
  });
});

describe("OzetTablosu", () => {
  const render = (s: ReturnType<typeof ekipOzeti>) =>
    renderToStaticMarkup(createElement(OzetTablosu, { satirlar: s }));

  it("ekip adı, aktif üye ve oranı gösterir; kişi kimliği ya da bağlantı yok", () => {
    const html = render(ekipOzeti(girdi));
    expect(html).toContain("Ekip A");
    expect(html).toContain("%80,0");
    expect(html).toContain("—");
    for (const kimlik of ["a1", "a2", "a3", "b1"]) {
      expect(html).not.toContain(`>${kimlik}<`);
    }
    expect(html).not.toContain("<a ");
  });

  it("veri yoksa boş mesajı gösterir", () => {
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
