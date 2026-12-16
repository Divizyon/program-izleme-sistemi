import { describe, expect, it } from "vitest";

import { bugunuKapsayanSprint } from "./aktif-sprint";
import { istanbulGunu } from "./devam";
import {
  donemKisayollari,
  kisayolTarihi,
  type KisayolGirdisi,
} from "./donem-kisayollari";
import { ortakFiltreyiOku } from "./ortak-filtre";

// 2026-12-09 Çarşamba; bu hafta 7–13 Aralık, geçen hafta 30 Kasım–6 Aralık.
const GIRDI: KisayolGirdisi = {
  bugun: "2026-12-09",
  aktifSprint: { baslangic: "2026-12-07", bitis: "2026-12-20" },
  sinir: null,
};

function oku(parametreler: Record<string, string | string[]>) {
  return ortakFiltreyiOku(parametreler, {
    ekipler: ["Ekip 1", "Ekip 2"],
    siralamaAlanlari: ["ad"],
  });
}

const aralik = (baslangic: string, bitis: string) => ({
  tur: "aralik",
  baslangic,
  bitis,
});

describe("kisayolTarihi", () => {
  it("Bu Hafta: Pazartesi–Pazar", () => {
    expect(kisayolTarihi("bu-hafta", GIRDI)).toEqual(
      aralik("2026-12-07", "2026-12-13"),
    );
  });

  it("Geçen Hafta: bir önceki Pazartesi–Pazar", () => {
    expect(kisayolTarihi("gecen-hafta", GIRDI)).toEqual(
      aralik("2026-11-30", "2026-12-06"),
    );
  });

  it("Son 2 Hafta: geçen haftanın Pazartesi'si – bu haftanın Pazar'ı", () => {
    expect(kisayolTarihi("son-2-hafta", GIRDI)).toEqual(
      aralik("2026-11-30", "2026-12-13"),
    );
  });

  it("Tüm Program", () => {
    expect(kisayolTarihi("tum-program", GIRDI)).toEqual({
      tur: "tum-program",
    });
  });

  it("ay ve yıl geçişinde haftalar doğru", () => {
    const girdi = { ...GIRDI, bugun: "2027-01-01" }; // Cuma
    expect(kisayolTarihi("bu-hafta", girdi)).toEqual(
      aralik("2026-12-28", "2027-01-03"),
    );
    expect(kisayolTarihi("gecen-hafta", girdi)).toEqual(
      aralik("2026-12-21", "2026-12-27"),
    );
  });
});

describe("Pazartesi 00:00 (TR) geçişi (AC-37.2)", () => {
  it("Pazar 23:59'da Bu Hafta eski hafta, Pazartesi 00:00'da yeni hafta", () => {
    // TR = UTC+3: Pazartesi 7 Aralık 00:00 TR = 6 Aralık 21:00 UTC.
    const pazarGecesi = istanbulGunu(new Date("2026-12-06T20:59:59Z"));
    const pazartesi = istanbulGunu(new Date("2026-12-06T21:00:00Z"));
    expect(kisayolTarihi("bu-hafta", { ...GIRDI, bugun: pazarGecesi })).toEqual(
      aralik("2026-11-30", "2026-12-06"),
    );
    expect(kisayolTarihi("bu-hafta", { ...GIRDI, bugun: pazartesi })).toEqual(
      aralik("2026-12-07", "2026-12-13"),
    );
  });
});

describe("Aktif Sprint (AC-37.3)", () => {
  it("Ortak Veri'deki güncel sprintin tarihlerini seçiyor", () => {
    expect(kisayolTarihi("aktif-sprint", GIRDI)).toEqual(
      aralik("2026-12-07", "2026-12-20"),
    );
  });

  it("aktif sprint yoksa seçilemiyor", () => {
    expect(
      kisayolTarihi("aktif-sprint", { ...GIRDI, aktifSprint: null }),
    ).toBeNull();
  });

  it("bugünü kapsayan sprint seçiliyor; birden çoksa en son başlayan", () => {
    const sprintler = [
      { baslangic: "2026-11-23", bitis: "2026-12-06" },
      { baslangic: "2026-12-07", bitis: "2026-12-20" },
      { baslangic: "2026-12-09", bitis: "2026-12-12" },
    ];
    expect(bugunuKapsayanSprint(sprintler, "2026-12-08")).toEqual(sprintler[1]);
    expect(bugunuKapsayanSprint(sprintler, "2026-12-10")).toEqual(sprintler[2]);
    expect(bugunuKapsayanSprint(sprintler, "2026-12-21")).toBeNull();
  });
});

describe("program sınırı (PO kararı, 7 Aralık 2026)", () => {
  const sinir = { ilk: "2026-12-02", son: "2026-12-11" };

  it("program geçen haftanın ortasında başladıysa Son 2 Hafta programın ilk gününden başlıyor", () => {
    // Program 2 Aralık Çarşamba başladı; bugün 9 Aralık Çarşamba.
    expect(kisayolTarihi("son-2-hafta", { ...GIRDI, sinir })).toEqual(
      aralik("2026-12-02", "2026-12-11"),
    );
  });

  it("aralık program sınırına kırpılıyor", () => {
    const girdi = { ...GIRDI, sinir };
    expect(kisayolTarihi("bu-hafta", girdi)).toEqual(
      aralik("2026-12-07", "2026-12-11"),
    );
    expect(kisayolTarihi("gecen-hafta", girdi)).toEqual(
      aralik("2026-12-02", "2026-12-06"),
    );
    expect(kisayolTarihi("aktif-sprint", girdi)).toEqual(
      aralik("2026-12-07", "2026-12-11"),
    );
  });

  it("programla kesişmeyen kısayol seçilemiyor", () => {
    const girdi = { ...GIRDI, bugun: "2026-12-23", sinir };
    expect(kisayolTarihi("bu-hafta", girdi)).toBeNull();
    expect(kisayolTarihi("tum-program", girdi)).toEqual({
      tur: "tum-program",
    });
  });
});

describe("donemKisayollari (AC-37.1)", () => {
  it("kısayol yalnızca tarihi değiştiriyor; ekip, devam ve sıralama korunuyor", () => {
    const filtre = oku({ ekip: "Ekip 1", devam: "kritik", sirala: "ad" });
    const buHafta = donemKisayollari(filtre, GIRDI).find(
      (k) => k.kod === "bu-hafta",
    );
    const sorgu = new URLSearchParams(buHafta?.sorgu ?? "");
    expect(Object.fromEntries(sorgu)).toEqual({
      ekip: "Ekip 1",
      baslangic: "2026-12-07",
      bitis: "2026-12-13",
      devam: "kritik",
      sirala: "ad",
    });
    // Adres okununca tarih filtresi doğrudan kısayolun aralığı; 'Uygula' yok.
    expect(oku(Object.fromEntries(sorgu)).tarih).toEqual(
      aralik("2026-12-07", "2026-12-13"),
    );
  });

  it("şu anki aralığa denk gelen kısayol seçili görünüyor", () => {
    const secili = (p: Record<string, string>) =>
      donemKisayollari(oku(p), GIRDI)
        .filter((k) => k.secili)
        .map((k) => k.kod);
    expect(secili({})).toEqual(["tum-program"]);
    expect(secili({ baslangic: "2026-11-30", bitis: "2026-12-06" })).toEqual([
      "gecen-hafta",
    ]);
    expect(secili({ baslangic: "2026-12-01", bitis: "2026-12-03" })).toEqual(
      [],
    );
  });

  it("seçilemeyen kısayolun sorgusu yok", () => {
    const kisayollar = donemKisayollari(oku({}), {
      ...GIRDI,
      aktifSprint: null,
    });
    expect(kisayollar.find((k) => k.kod === "aktif-sprint")).toMatchObject({
      sorgu: null,
      secili: false,
    });
  });

  it("aktif sprint bu haftanın içindeyse ayrıca gösterilmiyor, Bu Hafta'da birleşiyor", () => {
    const kodlar = donemKisayollari(oku({}), {
      ...GIRDI,
      aktifSprint: { baslangic: "2026-12-07", bitis: "2026-12-11" },
    }).map((k) => k.kod);
    expect(kodlar).toEqual([
      "bu-hafta",
      "gecen-hafta",
      "son-2-hafta",
      "tum-program",
    ]);
  });

  it("beş kısayol, kartın sırasıyla (iki haftalık sprint)", () => {
    expect(donemKisayollari(oku({}), GIRDI).map((k) => k.ad)).toEqual([
      "Bu Hafta",
      "Geçen Hafta",
      "Son 2 Hafta",
      "Aktif Sprint",
      "Tüm Program",
    ]);
  });
});
