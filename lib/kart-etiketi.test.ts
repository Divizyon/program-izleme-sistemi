import { describe, expect, it } from "vitest";

import {
  etiketleriGorevlereGoreTopla,
  kartEtiketiniAyristir,
  kartEtiketiniOku,
  type KartEtiketi,
} from "./kart-etiketi";

function sonuc(ek: Partial<KartEtiketi>): KartEtiketi {
  return {
    squad: null,
    epic: null,
    us: null,
    altyapi: false,
    bilinmeyen: [],
    sorunlar: [],
    ...ek,
  };
}

describe("kartEtiketiniAyristir · dört squad", () => {
  it.each([
    [["pi-e2", "pi-us-31"], sonuc({ squad: "pi", epic: 2, us: "31" })],
    [["gnl-e2", "gnl-us-2-1"], sonuc({ squad: "gnl", epic: 2, us: "2-1" })],
    [["mkt-e2", "mkt-us-2-1"], sonuc({ squad: "mkt", epic: 2, us: "2-1" })],
    [
      ["d360-e3", "d360-us-3-4-6"],
      sonuc({ squad: "d360", epic: 3, us: "3-4-6" }),
    ],
  ])("%j", (etiketler, beklenen) => {
    expect(kartEtiketiniAyristir(etiketler)).toEqual(beklenen);
  });
});

describe("kartEtiketiniAyristir · Program İzleme'nin iki epic biçimi", () => {
  it("pi-epic-N epic olarak okunur", () => {
    expect(kartEtiketiniAyristir(["pi-epic-3", "pi-us-42"])).toEqual(
      sonuc({ squad: "pi", epic: 3, us: "42" }),
    );
  });

  it("pi-eN epic olarak okunur", () => {
    expect(kartEtiketiniAyristir(["pi-e3", "pi-us-42"])).toEqual(
      sonuc({ squad: "pi", epic: 3, us: "42" }),
    );
  });

  it("geçiş sırasında aynı epic iki biçimde de varsa çakışma sayılmaz", () => {
    expect(kartEtiketiniAyristir(["pi-epic-3", "pi-e3", "pi-us-42"])).toEqual(
      sonuc({ squad: "pi", epic: 3, us: "42" }),
    );
  });

  it("geçiş biçimi yalnızca pi için: gnl-epic-1 tanınmaz", () => {
    const s = kartEtiketiniAyristir(["gnl-epic-1", "gnl-us-1-1"]);
    expect(s.epic).toBeNull();
    expect(s.bilinmeyen).toEqual(["gnl-epic-1"]);
    expect(s.sorunlar).toEqual(["epic-yok"]);
  });
});

describe("kartEtiketiniAyristir · yazım toleransı", () => {
  it("büyük/küçük harf ve baş/son boşluk etkilemez", () => {
    expect(
      kartEtiketiniAyristir(["  PI-Epic-2 ", "Pi-Us-31", " ALTYAPI"]).epic,
    ).toBe(2);
    expect(kartEtiketiniAyristir([" GNL-E1", "gnl-US-2-1  "])).toEqual(
      sonuc({ squad: "gnl", epic: 1, us: "2-1" }),
    );
  });

  it("boş etiket yok sayılır", () => {
    expect(kartEtiketiniAyristir(["", "   ", "pi-e1", "pi-us-5"])).toEqual(
      sonuc({ squad: "pi", epic: 1, us: "5" }),
    );
  });

  it("noktalı US kodu standarda girmez, bilinmeyen sayılır", () => {
    const s = kartEtiketiniAyristir(["gnl-e2", "gnl-us-2.1"]);
    expect(s.us).toBeNull();
    expect(s.bilinmeyen).toEqual(["gnl-us-2.1"]);
  });
});

describe("kartEtiketiniAyristir · bilinmeyen etiketler", () => {
  it("sonucu bozmaz, kartta yazıldığı gibi listelenir", () => {
    expect(
      kartEtiketiniAyristir([
        "mobil",
        "gnl-e1",
        "Web ",
        "gnl-us-1-2",
        "adim-2a",
      ]),
    ).toEqual(
      sonuc({
        squad: "gnl",
        epic: 1,
        us: "1-2",
        bilinmeyen: ["mobil", "Web ", "adim-2a"],
      }),
    );
  });

  it("standart dışı benzer etiketler tanınmaz", () => {
    const s = kartEtiketiniAyristir([
      "teknik_altyapi",
      "mkt-f1.1",
      "epic-03",
      "xyz-e1",
      "pi-e",
      "pi-us-",
    ]);
    expect(s.bilinmeyen).toHaveLength(6);
    expect(s.squad).toBeNull();
    expect(s.sorunlar).toEqual(["epic-yok", "us-yok"]);
  });
});

describe("kartEtiketiniAyristir · altyapi", () => {
  it("yalnızca altyapi olan kartta sorun yok", () => {
    expect(kartEtiketiniAyristir(["altyapi"])).toEqual(
      sonuc({ altyapi: true }),
    );
  });

  it("altyapi ve epic birlikte olabilir", () => {
    expect(kartEtiketiniAyristir(["pi-epic-3", "altyapi"])).toEqual(
      sonuc({ squad: "pi", epic: 3, altyapi: true }),
    );
  });

  it("altyapi ile US birlikteyse sorun raporlanır", () => {
    expect(
      kartEtiketiniAyristir(["pi-e1", "pi-us-3", "altyapi"]).sorunlar,
    ).toEqual(["altyapi-ve-us"]);
  });
});

describe("kartEtiketiniAyristir · eksik ve çakışan etiketler", () => {
  it("etiketsiz kartta epic ve US eksik", () => {
    expect(kartEtiketiniAyristir([])).toEqual(
      sonuc({ sorunlar: ["epic-yok", "us-yok"] }),
    );
  });

  it("yalnızca epic varsa US eksik", () => {
    expect(kartEtiketiniAyristir(["mkt-e2"])).toEqual(
      sonuc({ squad: "mkt", epic: 2, sorunlar: ["us-yok"] }),
    );
  });

  it("yalnızca US varsa epic eksik", () => {
    expect(kartEtiketiniAyristir(["d360-us-3-4-6"])).toEqual(
      sonuc({ squad: "d360", us: "3-4-6", sorunlar: ["epic-yok"] }),
    );
  });

  it("birden çok epic varsa epic boş kalır ve çakışma raporlanır", () => {
    expect(kartEtiketiniAyristir(["mkt-e2", "mkt-e3", "mkt-us-2-1"])).toEqual(
      sonuc({ squad: "mkt", us: "2-1", sorunlar: ["birden-cok-epic"] }),
    );
  });

  it("pi-epic-1 ile pi-e2 farklı epic'tir", () => {
    expect(
      kartEtiketiniAyristir(["pi-epic-1", "pi-e2", "pi-us-21"]).sorunlar,
    ).toEqual(["birden-cok-epic"]);
  });

  it("birden çok US varsa US boş kalır ve çakışma raporlanır", () => {
    expect(kartEtiketiniAyristir(["pi-e1", "pi-us-21", "pi-us-22"])).toEqual(
      sonuc({ squad: "pi", epic: 1, sorunlar: ["birden-cok-us"] }),
    );
  });

  it("farklı squad'ların etiketleri birlikteyse squad boş kalır", () => {
    expect(kartEtiketiniAyristir(["pi-e1", "gnl-us-2-1"])).toEqual(
      sonuc({ epic: 1, us: "2-1", sorunlar: ["birden-cok-squad"] }),
    );
  });

  it("sorunların sırası sabittir", () => {
    expect(
      kartEtiketiniAyristir([
        "altyapi",
        "pi-us-1",
        "gnl-us-2",
        "pi-e1",
        "gnl-e2",
      ]).sorunlar,
    ).toEqual([
      "birden-cok-epic",
      "birden-cok-us",
      "birden-cok-squad",
      "altyapi-ve-us",
    ]);
  });
});

describe("kartEtiketiniAyristir · saflık", () => {
  it("girdiyi değiştirmez ve etiket sırası sonucu etkilemez", () => {
    const etiketler = Object.freeze(["pi-us-31", "mobil", "PI-EPIC-2"]);
    const once = kartEtiketiniAyristir(etiketler);
    const ters = kartEtiketiniAyristir([...etiketler].reverse());
    expect(etiketler).toEqual(["pi-us-31", "mobil", "PI-EPIC-2"]);
    expect(ters).toEqual(once);
    expect(kartEtiketiniAyristir(etiketler)).toEqual(once);
  });
});

describe("kartEtiketiniOku", () => {
  it("üst kartın etiketini ayrıştırır", () => {
    expect(
      kartEtiketiniOku({ ustGorevId: null, etiketler: ["pi-e3", "pi-us-42"] }),
    ).toEqual(sonuc({ squad: "pi", epic: 3, us: "42" }));
  });

  it("alt görevi değerlendirmez, etiketi olsa da null döner", () => {
    expect(
      kartEtiketiniOku({ ustGorevId: "z8r3fe99m8", etiketler: ["pi-epic-1"] }),
    ).toBeNull();
  });
});

describe("etiketleriGorevlereGoreTopla", () => {
  it("task_tags satırlarını görev kimliğine göre toplar", () => {
    const toplam = etiketleriGorevlereGoreTopla([
      { clickup_task_id: "a", tag: "pi-epic-3" },
      { clickup_task_id: "b", tag: "altyapi" },
      { clickup_task_id: "a", tag: "pi-us-42" },
    ]);
    expect(toplam).toEqual(
      new Map([
        ["a", ["pi-epic-3", "pi-us-42"]],
        ["b", ["altyapi"]],
      ]),
    );
  });

  it("satır yoksa boş döner", () => {
    expect(etiketleriGorevlereGoreTopla([]).size).toBe(0);
  });
});
