import { describe, expect, it } from "vitest";

import { SPRINTTE_KART_YOK } from "./bekleyen";
import {
  AKTIF_SPRINT_YOK,
  type EkipKarti,
  type EkipListesiGirdisi,
} from "./liste";
import {
  HENUZ_TAMAMLANAN_YOK,
  KAPANIS_TARIHI_YOK,
  tamamlananIsler,
} from "./tamamlanan";

function kart(
  id: string,
  durum: string,
  kapanisZamani: string | null,
  ek: Partial<EkipKarti> = {},
): EkipKarti {
  return {
    id,
    baslik: `Kart ${id}`,
    tur: "us",
    durum,
    hedefTarih: "2026-12-10",
    kapanisZamani,
    ekip: "izleme",
    sprintId: 10,
    ...ek,
  };
}

function girdi(
  kartlar: EkipKarti[],
  ek: Partial<EkipListesiGirdisi> = {},
): EkipListesiGirdisi {
  return {
    programlar: [
      { id: 1, ad: "Program 1", baslangic: "2026-12-01", bitis: "2026-12-31" },
    ],
    ekipler: [
      { anahtar: "izleme", ad: "Program İzleme" },
      { anahtar: "gunluk", ad: "Günlük" },
    ],
    sprintler: [
      {
        id: 10,
        programId: 1,
        ad: "Sprint 1",
        baslangic: "2026-12-01",
        bitis: "2026-12-14",
      },
      {
        id: 11,
        programId: 1,
        ad: "Sprint 2",
        baslangic: "2026-12-15",
        bitis: "2026-12-28",
      },
    ],
    ekipSprintleri: [{ ekip: "izleme", sprintId: 10 }],
    kartlar,
    bugun: "2026-12-09",
    simdi: "2026-12-09T10:00:00Z",
    ...ek,
  };
}

describe("tamamlananIsler (T-54.1)", () => {
  it("yalnızca seçili ekibin sprintindeki CLOSED US kartlarını en son kapanan üstte olacak şekilde döndürür", () => {
    const sonuc = tamamlananIsler(
      girdi([
        kart("US-10", "closed", "2026-12-05T10:00:00Z", { baslik: "Eski iş" }),
        kart("US-20", "CLOSED", "2026-12-08T15:00:00Z", {
          baslik: "En yeni iş",
        }),
        kart("US-15", "in progress", null, { baslik: "Açık iş" }),
        kart("ALT-1", "closed", "2026-12-08T18:00:00Z", { tur: "alt_gorev" }),
        kart("US-99", "closed", "2026-12-08T20:00:00Z", { ekip: "gunluk" }),
        kart("US-88", "closed", "2026-12-08T20:00:00Z", { sprintId: 11 }),
      ]),
      1,
      "izleme",
    );

    expect(sonuc).not.toBeNull();
    expect(sonuc?.ekipAdi).toBe("Program İzleme");
    expect(sonuc?.sprintAdi).toBe("Sprint 1");
    expect(sonuc?.bosMetni).toBeNull();
    expect(sonuc?.isler).toEqual([
      {
        id: "US-20",
        baslik: "En yeni iş",
        kapanisZamani: "2026-12-08T15:00:00Z",
        kapanisTarihiMetni: "8 Aralık 2026",
      },
      {
        id: "US-10",
        baslik: "Eski iş",
        kapanisZamani: "2026-12-05T10:00:00Z",
        kapanisTarihiMetni: "5 Aralık 2026",
      },
    ]);
  });

  it("kapanış zamanı eşitse US kimliği artan sırada sıralar; kapanış tarihi boş olanlar sonda", () => {
    const ayniZaman = "2026-12-07T12:00:00Z";
    const sonuc = tamamlananIsler(
      girdi([
        kart("US-09", "closed", null),
        kart("US-03", "closed", ayniZaman),
        kart("US-01", "closed", ayniZaman),
        kart("US-02", "closed", null),
      ]),
      1,
      "izleme",
    );

    expect(sonuc?.isler.map((i) => [i.id, i.kapanisTarihiMetni])).toEqual([
      ["US-01", "7 Aralık 2026"],
      ["US-03", "7 Aralık 2026"],
      ["US-02", KAPANIS_TARIHI_YOK],
      ["US-09", KAPANIS_TARIHI_YOK],
    ]);
  });

  it("UTC gece yarısına yakın kapanışı Europe/Istanbul gününe çevirir", () => {
    const sonuc = tamamlananIsler(
      girdi([kart("US-1", "closed", "2026-12-07T22:30:00Z")]),
      1,
      "izleme",
    );
    expect(sonuc?.isler[0]?.kapanisTarihiMetni).toBe("8 Aralık 2026");
  });

  it("seçilen sprint parametresiyle o sprintin tamamlanan işlerini döndürür", () => {
    const g = girdi([
      kart("US-1", "closed", "2026-12-04T10:00:00Z", { sprintId: 10 }),
      kart("US-2", "closed", "2026-12-18T10:00:00Z", { sprintId: 11 }),
    ]);
    const sonuc = tamamlananIsler(g, 1, "izleme", {
      tur: "sprint",
      sprint: g.sprintler[1],
    });
    expect(sonuc?.sprintAdi).toBe("Sprint 2");
    expect(sonuc?.isler.map((i) => i.id)).toEqual(["US-2"]);
  });

  it("boş durumlarda doğru mesajı döndürür", () => {
    const sadeceAcik = tamamlananIsler(
      girdi([kart("US-1", "in progress", null)]),
      1,
      "izleme",
    );
    expect(sadeceAcik?.bosMetni).toBe(HENUZ_TAMAMLANAN_YOK);

    const kartsiz = tamamlananIsler(girdi([]), 1, "izleme");
    expect(kartsiz?.bosMetni).toBe(SPRINTTE_KART_YOK);

    const aktifYok = tamamlananIsler(
      girdi([], { bugun: "2026-11-01" }),
      1,
      "izleme",
    );
    expect(aktifYok?.bosMetni).toBe(AKTIF_SPRINT_YOK);

    expect(tamamlananIsler(girdi([]), 1, "yok-ekip")).toBeNull();
  });
});
