import { describe, expect, it } from "vitest";

import type { SprintBaslangicPlani } from "./sprint-baslangic-plani";
import type { SprintKapanisKaydi } from "./sprint-kapanis";
import { devirMetni, KAPANISTA_YOK_METNI, sprintSonucu } from "./sprint-sonucu";

const planKarti = (id: string) => ({
  id,
  ad: `Kart ${id}`,
  ekip: "program-izleme",
  ilkTeslimTarihi: "2026-12-10",
});
const kapanisGorevi = (id: string, durum: "tamamlanan" | "bekleyen") => ({
  id,
  ad: `Kart ${id}`,
  listeId: "L1",
  ekip: "program-izleme",
  durum,
  baslangicTarihi: null,
  bitisTarihi: null,
});

// Sprint 1 planı: a, b, c, d. Kapanışta: a tamamlanan, b bekleyen, e
// (sonradan eklenen) tamamlanan, f (sonradan eklenen) bekleyen; c kapanışta
// sprintte yok; d'nin epic etiketi yok.
const PLAN: SprintBaslangicPlani = {
  sprintId: 1,
  kayitZamani: "2026-11-30T06:00:00.000Z",
  epicler: ["a", "b", "c", "d"].map(planKarti),
};
const KAPANIS: SprintKapanisKaydi = {
  sprint: { id: "1", baslangic: "2026-11-30", bitis: "2026-12-13" },
  kapanisZamani: "2026-12-13T21:05:00.000Z",
  gorevler: [
    kapanisGorevi("a", "tamamlanan"),
    kapanisGorevi("b", "bekleyen"),
    kapanisGorevi("e", "tamamlanan"),
    kapanisGorevi("f", "bekleyen"),
  ],
};
const ETIKETLER = new Map<string, readonly string[]>([
  ["a", ["pi-e2"]],
  ["b", ["pi-e2"]],
  ["c", ["pi-e3"]],
  ["d", ["altyapi"]],
  ["e", ["pi-e3"]],
  ["f", ["pi-e3"]],
]);
// Sprint 2'nin planında b var (devredildi), c yok.
const SONRAKI = {
  ad: "Sprint 2",
  plan: {
    sprintId: 2,
    kayitZamani: "2026-12-14T06:00:00.000Z",
    epicler: [planKarti("b")],
  },
  kapanis: null,
};

const kimlikler = (b: ReturnType<typeof sprintSonucu>[number]) =>
  b.epicler.flatMap((e) => e.kartlar.map((k) => k.id));

describe("sprintSonucu (T-45.2)", () => {
  const [teslim, edilmeyen, sonradan, acik] = sprintSonucu({
    plan: PLAN,
    kapanis: KAPANIS,
    etiketler: ETIKETLER,
    sonraki: SONRAKI,
  });

  it("dört grup sayı ve adlarıyla ayrı; yalnızca epic etiketli kartlar", () => {
    expect([teslim!.ad, teslim!.sayi, kimlikler(teslim!)]).toEqual([
      "Plandan teslim edilen",
      1,
      ["a"],
    ]);
    expect([edilmeyen!.sayi, kimlikler(edilmeyen!)]).toEqual([2, ["b", "c"]]);
    expect([sonradan!.ad, kimlikler(sonradan!)]).toEqual([
      "Sonradan eklenip teslim edilen",
      ["e"],
    ]);
    expect([acik!.ad, acik!.sayi, kimlikler(acik!)]).toEqual([
      "Sonradan eklenip açık kalan",
      1,
      ["f"],
    ]);
    // d'nin epic etiketi yok: hiçbir grupta yok.
    const hepsi = [teslim!, edilmeyen!, sonradan!, acik!].flatMap(kimlikler);
    expect(hepsi).not.toContain("d");
    // Her kart tek grupta.
    expect(new Set(hepsi).size).toBe(hepsi.length);
  });

  it("grupların sırası sabit: mevcut üç grup önce, sonradan eklenip açık kalan en sonda", () => {
    expect(
      sprintSonucu({
        plan: PLAN,
        kapanis: KAPANIS,
        etiketler: ETIKETLER,
        sonraki: null,
      }).map((b) => b.grup),
    ).toEqual([
      "plandan_teslim",
      "plandan_teslim_edilmeyen",
      "sonradan_teslim",
      "sonradan_acik",
    ]);
  });

  it("sonradan eklenip açık kalan: planda yok, kapanışta Bekleyen; devri yazıyor", () => {
    const f = acik!.epicler.flatMap((e) => e.kartlar)[0]!;
    expect(f.kapanisDurumu).toBe("Bekleyen");
    expect(acik!.epicler.map((e) => e.anahtar)).toEqual(["pi-e3"]);
    // Sprint 2'nin planında f yok.
    expect(devirMetni(f.devir!)).toBe("Devredilmedi");

    const [, , , acik2] = sprintSonucu({
      plan: PLAN,
      kapanis: KAPANIS,
      etiketler: ETIKETLER,
      sonraki: {
        ...SONRAKI,
        plan: { ...SONRAKI.plan, epicler: [planKarti("f")] },
      },
    });
    const f2 = acik2!.epicler.flatMap((e) => e.kartlar)[0]!;
    expect(devirMetni(f2.devir!)).toBe("Devredildi: Sprint 2");
  });

  it("plandaki kart kapanışta açıksa sonradan eklenip açık kalan grubuna girmez", () => {
    // b planda ve kapanışta Bekleyen: yalnızca plandan teslim edilmeyende.
    expect(kimlikler(acik!)).not.toContain("b");
    expect(kimlikler(edilmeyen!)).toContain("b");
  });

  it("kartlar epic'e göre gruplu", () => {
    expect(edilmeyen!.epicler.map((e) => e.anahtar)).toEqual([
      "pi-e2",
      "pi-e3",
    ]);
  });

  it("teslim edilmeyen kartın kapanıştaki durumu ve devredildiği sprint yazıyor", () => {
    const kartlar = edilmeyen!.epicler.flatMap((e) => e.kartlar);
    const b = kartlar.find((k) => k.id === "b")!;
    const c = kartlar.find((k) => k.id === "c")!;
    expect(b.kapanisDurumu).toBe("Bekleyen");
    expect(devirMetni(b.devir!)).toBe("Devredildi: Sprint 2");
    expect(c.kapanisDurumu).toBe(KAPANISTA_YOK_METNI);
    expect(devirMetni(c.devir!)).toBe("Devredilmedi");
  });

  it("sonradan kapanan kart kapandığı sprintte teslim, eski sprintte açık kalır", () => {
    // Sprint 2'de b planda ve kapanışta tamamlanan.
    const sprint2 = sprintSonucu({
      plan: SONRAKI.plan,
      kapanis: {
        sprint: { id: "2", baslangic: "2026-12-14", bitis: "2026-12-27" },
        kapanisZamani: "2026-12-27T21:05:00.000Z",
        gorevler: [kapanisGorevi("b", "tamamlanan")],
      },
      etiketler: ETIKETLER,
      sonraki: null,
    });
    expect(kimlikler(sprint2[0]!)).toEqual(["b"]);
    // Sprint 1'in sonucu aynı kayıtlarla değişmez: b hâlâ teslim edilmeyen.
    expect(kimlikler(edilmeyen!)).toContain("b");
  });

  it("sonraki sprintin kaydı yoksa devir bilinmiyor", () => {
    const [, edilmeyen2] = sprintSonucu({
      plan: PLAN,
      kapanis: KAPANIS,
      etiketler: ETIKETLER,
      sonraki: { ad: "Sprint 2", plan: null, kapanis: null },
    });
    expect(
      edilmeyen2!.epicler.flatMap((e) => e.kartlar).map((k) => k.devir?.tur),
    ).toEqual(["bilinmiyor", "bilinmiyor"]);
  });
});
