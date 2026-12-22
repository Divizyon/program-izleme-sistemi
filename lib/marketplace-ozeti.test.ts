import { describe, expect, it } from "vitest";

import { gerceklesenOzeti, urunEkipleri } from "./marketplace-ozeti";

describe("urunEkipleri", () => {
  it("dört türü çevirir; silinmiş ekibin adı haritaya girmez", () => {
    const s = urunEkipleri([
      { urun_id: "a", tur: "ekip", ekip_id: 1, ekip_adi: "Kuzey" },
      { urun_id: "b", tur: "ekip", ekip_id: 9, ekip_adi: null },
      { urun_id: "c", tur: "bireysel", ekip_id: null, ekip_adi: null },
      { urun_id: "d", tur: "birden_fazla_ekip", ekip_id: null, ekip_adi: null },
      {
        urun_id: "e",
        tur: "ekibi_belirlenemeyen",
        ekip_id: null,
        ekip_adi: null,
      },
    ]);
    expect([...s.ekipler.values()]).toEqual([
      { tur: "ekip", ekipId: 1 },
      { tur: "ekip", ekipId: 9 },
      { tur: "bireysel" },
      { tur: "birdenFazlaEkip" },
      { tur: "ekibiBelirlenemeyen" },
    ]);
    expect([...s.adlar]).toEqual([[1, "Kuzey"]]);
  });

  it("bilinmeyen tür hata verir", () => {
    expect(() => urunEkipleri([{ urun_id: "a", tur: "x" }])).toThrow();
  });
});

describe("gerceklesenOzeti", () => {
  const ham = {
    satir: 12,
    toplam: 5,
    sprint_bazinda: [{ sprint_id: 3, sayi: 4 }],
    sprint_eslesmeyen: 1,
    sprintsiz: 0,
    olgunluk_bazinda: { demo: 1, beta: 2, live: 1, discontinued: 0 },
    olgunluksuz: 1,
    tarihsiz_sayi: 2,
    ekip_bazinda: [
      { ekip_id: 1, ekip_adi: "Kuzey", sayi: 2 },
      { ekip_id: 9, ekip_adi: null, sayi: 1 },
    ],
    bireysel: 1,
    birden_fazla_ekip: 1,
    ekibi_belirlenemeyen: 0,
  };

  it("sayıları ekran biçimine çevirir", () => {
    const o = gerceklesenOzeti(ham);
    expect(o.sayim).toMatchObject({
      toplam: 5,
      sprintBazinda: [{ sprintId: "3", sayi: 4 }],
      tarihsizUrunSayisi: 2,
    });
    expect(o.sayim.olgunlukBazinda.map((s) => [s.kod, s.sayi])).toEqual([
      ["demo", 1],
      ["beta", 2],
      ["live", 1],
      ["discontinued", 0],
    ]);
    expect(o.ekip).toEqual({
      ekipBazinda: [
        { ekipId: 1, sayi: 2 },
        { ekipId: 9, sayi: 1 },
      ],
      bireysel: 1,
      birdenFazlaEkip: 1,
      ekibiBelirlenemeyen: 0,
    });
    expect([...o.ekipAdlari]).toEqual([[1, "Kuzey"]]);
  });

  it("eksik alan hata verir, 0 sayılmaz", () => {
    expect(() => gerceklesenOzeti({ ...ham, toplam: undefined })).toThrow();
  });
});
