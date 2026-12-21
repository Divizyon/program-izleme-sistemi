import { describe, expect, it } from "vitest";

import {
  ekipListesiGirdisiniKur as girdiyiKur,
  type EkipListesiHamVerisi as HamVeri,
} from "@/lib/ekip-listesi-girdisi";
import { gecikmisKartlar } from "./gecikmis";
import { gerideEkipSayisi } from "./geride-filtresi";
import { ekipListesi } from "./liste";

// T-52.1 · Ekip durumları yenilemede yeniden hesaplanır (US-52; AC-52.1, 52.2).
//
// Ekran her açılışta ve "Yenile"de izleme.tasks'ı yeniden okur (veri.ts,
// önbellek yok); durum saklanmaz. Bu testler aynı okumanın iki ardışık
// hâlini (ör. kart CLOSED yapılmadan önce ve sonra) aynı hesap zincirinden
// geçirir: veri.ts → girdiyiKur → ekipListesi / gerideEkipSayisi /
// gecikmisKartlar. Kural belgesi: docs/kurallar/yenilemede-yeniden-hesap.md.

const BUGUN = "2026-12-10";
const SIMDI = "2026-12-10T09:00:00Z";

type Gorev = HamVeri["gorevler"][number];

function kart(id: string, ek: Partial<Gorev> = {}): Gorev {
  return {
    source_record_id: id,
    name: `Kart ${id}`,
    parent_task_id: null,
    status_name: "in progress",
    due_date: "2026-12-12",
    clickup_closed_at: null,
    team: "pizle",
    sprint_list_id: null,
    sprint_id: 7,
    ...ek,
  };
}

function ham(gorevler: Gorev[]): HamVeri {
  return {
    iterasyonlar: [
      {
        id: 5,
        name: "İterasyon 3",
        starts_on: "2026-11-30",
        ends_on: "2026-12-06",
      },
      {
        id: 6,
        name: "İterasyon 4",
        starts_on: "2026-12-07",
        ends_on: "2026-12-13",
      },
    ],
    squadlar: [
      { app_id: "pizle", name: "Program İzleme" },
      { app_id: "gunluk", name: "Divizyon Günlüğü" },
    ],
    sprintler: [
      {
        id: 6,
        iteration_id: 5,
        name: "Sprint 3",
        starts_on: "2026-11-30",
        ends_on: "2026-12-06",
      },
      {
        id: 7,
        iteration_id: 6,
        name: "Sprint 4",
        starts_on: "2026-12-07",
        ends_on: "2026-12-13",
      },
    ],
    sprintListeleri: [],
    gorevler,
  };
}

/** Ekranın üç yerindeki sayılar, aynı okumadan. */
function ekran(gorevler: Gorev[]) {
  const girdi = girdiyiKur(ham(gorevler), BUGUN, SIMDI);
  const satirlar = ekipListesi(girdi, 6);
  const pizle = satirlar.find((s) => s.anahtar === "pizle")!;
  const detay = gecikmisKartlar(girdi, 6, "pizle");
  return {
    gosterge: gerideEkipSayisi(satirlar),
    satirDurumu: pizle.durumMetni,
    satirGecikmis:
      pizle.durum?.durum === "geride" ? pizle.durum.gecikmisKartlar.length : 0,
    detay: detay.durum === "liste" ? detay.kartlar.map((k) => k.id) : null,
  };
}

describe("yenilemede yeniden hesap (T-52.1)", () => {
  it("gecikmiş son kart CLOSED yapılıp ekran yenilenince ekip Geride'den çıkar", () => {
    const once = ekran([
      kart("A", { due_date: "2026-12-08" }), // 2 gün gecikmiş
      kart("B"),
    ]);
    expect(once).toEqual({
      gosterge: 1,
      satirDurumu: "Geride",
      satirGecikmis: 1,
      detay: ["A"],
    });

    const sonra = ekran([
      kart("A", {
        due_date: "2026-12-08",
        status_name: "Closed",
        clickup_closed_at: "2026-12-10T08:30:00Z",
      }),
      kart("B"),
    ]);
    expect(sonra).toEqual({
      gosterge: 0,
      satirDurumu: "Planında",
      satirGecikmis: 0,
      detay: [],
    });
  });

  it("yeniden açılan ve hedefi geçmiş kart tekrar gecikmiş sayılır", () => {
    const kapali = ekran([
      kart("A", { due_date: "2026-12-08", status_name: "Closed" }),
    ]);
    expect(kapali.satirDurumu).toBe("Planında");

    // Kart ClickUp'ta yeniden açıldı; senkron clickup_closed_at'i boşalttı.
    const acik = ekran([
      kart("A", { due_date: "2026-12-08", status_name: "Open" }),
    ]);
    expect(acik).toEqual({
      gosterge: 1,
      satirDurumu: "Geride",
      satirGecikmis: 1,
      detay: ["A"],
    });
  });

  it("gösterge, ekip satırı ve detay aynı sayıyı gösterir", () => {
    const s = ekran([
      kart("A", { due_date: "2026-12-01" }),
      kart("B", { due_date: "2026-12-09" }),
      kart("C", { due_date: null }), // tarihi eksik: gecikmiş sayılmaz
      kart("D", { due_date: "2026-12-05", status_name: "Closed" }),
      kart("E", { due_date: "2026-12-02", parent_task_id: "A" }), // alt görev
    ]);
    expect(s.gosterge).toBe(1);
    expect(s.satirGecikmis).toBe(2);
    expect(s.detay).toEqual(["A", "B"]);
  });

  it("kapsamdan çıkarılan kart hesaba girmez", () => {
    // Kapsam dışı listeye taşınan ya da silinen kart is_active = false olur ve
    // veri.ts okumaz; bir sonraki okumada kart yoktur.
    const once = ekran([kart("A", { due_date: "2026-12-08" }), kart("B")]);
    expect(once.satirDurumu).toBe("Geride");
    const sonra = ekran([kart("B")]);
    expect(sonra).toEqual({
      gosterge: 0,
      satirDurumu: "Planında",
      satirGecikmis: 0,
      detay: [],
    });
  });

  it("kapanan sprintin kartları hesaba girmez", () => {
    // Sprint 3 (30 Kasım–6 Aralık) kapandı; kartı açık ve gecikmiş kalsa da
    // aktif sprint (Sprint 4) hesabına girmez.
    const s = ekran([
      kart("ESKI", { sprint_id: 6, due_date: "2026-12-04" }),
      kart("B"),
    ]);
    expect(s).toEqual({
      gosterge: 0,
      satirDurumu: "Planında",
      satirGecikmis: 0,
      detay: [],
    });
  });

  it("yeni güne geçilince hedefi geçen kart gecikmiş olur", () => {
    const g = [kart("A", { due_date: "2026-12-10" })];
    const bugun = girdiyiKur(ham(g), "2026-12-10", "2026-12-10T20:00:00Z");
    const yarin = girdiyiKur(ham(g), "2026-12-11", "2026-12-11T06:00:00Z");
    expect(
      ekipListesi(bugun, 6).find((s) => s.anahtar === "pizle")?.durumMetni,
    ).toBe("Planında");
    expect(
      ekipListesi(yarin, 6).find((s) => s.anahtar === "pizle")?.durumMetni,
    ).toBe("Geride");
  });
});
