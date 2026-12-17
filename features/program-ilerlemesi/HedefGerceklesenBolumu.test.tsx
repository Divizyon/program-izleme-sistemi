import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { HEDEF_GERCEKLESEN_METINLERI as M } from "@/lib/urun-hedef-gerceklesen";

import { HedefGerceklesenBolumu } from "./HedefGerceklesenBolumu";
import type { HedefGerceklesenVerisi } from "@/lib/hedef-gerceklesen-oku";

const DONEM = { baslangic: "2026-11-24", bitis: "2026-12-18" };

const TAMAM: HedefGerceklesenVerisi = {
  durum: "tamam",
  donem: DONEM,
  sonGuncelleme: null,
  bolum: {
    durum: "tamam",
    hedef: 12,
    hedefMetni: "12 ürün",
    gerceklesen: 6,
    tamamlanmaYuzdesi: 50,
    tarihsizUrunSayisi: 1,
    dagilimlar: {
      sprint: [{ anahtar: "3", ad: "Sprint 3", sayi: 6 }],
      ekip: [
        { anahtar: "1", ad: "Kuzey", sayi: 4 },
        { anahtar: "bireysel", ad: M.bireysel, sayi: 2, ek: true },
      ],
      olgunluk: [{ anahtar: "beta", ad: "Beta", sayi: 6 }],
    },
  },
};

const html = (v: HedefGerceklesenVerisi) =>
  renderToStaticMarkup(<HedefGerceklesenBolumu veri={v} />);

describe("Ürün hedefi bölümü (E6-T11)", () => {
  it("hedef, gerçekleşen, yüzde ve dağılımlar görünür", () => {
    const h = html(TAMAM);
    expect(h).toContain("%50");
    expect(h).toContain('aria-valuenow="50"');
    expect(h).toContain("Sprinte göre");
    expect(h).toContain(M.bireysel);
    expect(h).toContain("1 ürünün yayın tarihi eksik");
  });

  it("hedef girilmemişse 'Hedef girilmedi', yüzde çubuğu yok", () => {
    const v = structuredClone(TAMAM);
    if (v.durum === "tamam" && v.bolum.durum === "tamam") {
      v.bolum.hedef = null;
      v.bolum.hedefMetni = M.hedefGirilmedi;
      v.bolum.tamamlanmaYuzdesi = null;
    }
    const h = html(v);
    expect(h).toContain(M.hedefGirilmedi);
    expect(h).not.toContain("progressbar");
  });

  it("Marketplace okunamadıysa yalnızca 'Veri yok'", () => {
    const h = html({
      durum: "tamam",
      donem: DONEM,
      sonGuncelleme: null,
      bolum: { durum: "veri_yok" },
    });
    expect(h).toContain(M.veriYok);
    expect(h).not.toContain("Sprinte göre");
  });

  it("program dönemi yoksa söylenir", () => {
    expect(html({ durum: "program_yok" })).toContain(M.programYok);
  });
});
