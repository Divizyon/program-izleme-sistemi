import { describe, expect, it } from "vitest";

import {
  EKRANLAR,
  type Ekran,
  ROLLER,
  type Rol,
  ekranBul,
  ekraniGorebilir,
  erisimDurumu,
  kisiselVeriyiGorebilir,
  programIzlemeyeGirebilir,
  rolCoz,
} from "./yetki";

// docs/kurallar/rol-ve-ekran-yetkileri.md'deki matrisin birebir kopyası.
// Matris değişirse önce belge, sonra bu tablo değişir.
const MATRIS: Record<Ekran, Record<Rol, boolean>> = {
  ekip_ozeti: { program_ekibi: true, direktorluk: true, mentor: false },
  katilimci_listesi: { program_ekibi: true, direktorluk: false, mentor: false },
  katilimci_detayi: { program_ekibi: true, direktorluk: false, mentor: false },
  direktorluk_ozeti: { program_ekibi: true, direktorluk: true, mentor: false },
  kritik_devamsizlik: {
    program_ekibi: true,
    direktorluk: false,
    mentor: false,
  },
  haftalik_grafik: { program_ekibi: true, direktorluk: true, mentor: false },
  ekip_haftalik_degisim: {
    program_ekibi: true,
    direktorluk: true,
    mentor: false,
  },
  katilimci_haftalik_degisim: {
    program_ekibi: true,
    direktorluk: false,
    mentor: false,
  },
  csv_yukleme: { program_ekibi: true, direktorluk: false, mentor: false },
};

const ekranlar = Object.keys(EKRANLAR) as Ekran[];

describe("rolCoz", () => {
  it.each(ROLLER)("'%s' değerini tanır", (rol) => {
    expect(rolCoz(rol)).toBe(rol);
  });

  it.each([
    null,
    undefined,
    "",
    "katilimci",
    "admin",
    "Direktorluk",
    " program_ekibi",
  ])("%j değerini rol saymaz", (deger) => {
    expect(rolCoz(deger)).toBeNull();
  });
});

describe("programIzlemeyeGirebilir (Kural 2)", () => {
  it("program ekibi ve Direktörlük girer", () => {
    expect(programIzlemeyeGirebilir("program_ekibi")).toBe(true);
    expect(programIzlemeyeGirebilir("direktorluk")).toBe(true);
  });

  it("mentor ve rolü olmayan kullanıcı giremez", () => {
    expect(programIzlemeyeGirebilir("mentor")).toBe(false);
    expect(programIzlemeyeGirebilir(null)).toBe(false);
  });
});

describe("ekraniGorebilir: rol × ekran matrisi", () => {
  it("matris bütün ekranları kapsıyor", () => {
    expect(Object.keys(MATRIS).sort()).toEqual([...ekranlar].sort());
  });

  for (const rol of ROLLER) {
    describe(rol, () => {
      it.each(ekranlar)("%s", (ekran) => {
        expect(ekraniGorebilir(rol, ekran)).toBe(MATRIS[ekran][rol]);
      });
    });
  }

  it.each(ekranlar)("rolü olmayan kullanıcı %s ekranını göremez", (ekran) => {
    expect(ekraniGorebilir(null, ekran)).toBe(false);
  });

  it("Direktörlük hiçbir bireysel ekranı göremez (Kural 6)", () => {
    const bireysel = ekranlar.filter((e) => EKRANLAR[e].veri === "bireysel");
    expect(bireysel.length).toBeGreaterThan(0);
    for (const ekran of bireysel)
      expect(ekraniGorebilir("direktorluk", ekran)).toBe(false);
  });

  it("program ekibi her ekranı görür", () => {
    for (const ekran of ekranlar)
      expect(ekraniGorebilir("program_ekibi", ekran)).toBe(true);
  });
});

describe("kisiselVeriyiGorebilir (Kural 5)", () => {
  const menteeIdleri = new Set(["k-1", "k-2"]);

  it("program ekibi herkesin verisini görür", () => {
    expect(
      kisiselVeriyiGorebilir("program_ekibi", { katilimciId: "k-9" }),
    ).toBe(true);
  });

  it("mentor yalnızca kendi mentee'sini görür", () => {
    expect(
      kisiselVeriyiGorebilir("mentor", { katilimciId: "k-1", menteeIdleri }),
    ).toBe(true);
    expect(
      kisiselVeriyiGorebilir("mentor", { katilimciId: "k-9", menteeIdleri }),
    ).toBe(false);
  });

  it("mentee listesi verilmemiş mentor kimseyi görmez", () => {
    expect(kisiselVeriyiGorebilir("mentor", { katilimciId: "k-1" })).toBe(
      false,
    );
  });

  it("Direktörlük ve rolü olmayan kullanıcı kimsenin verisini görmez", () => {
    expect(
      kisiselVeriyiGorebilir("direktorluk", {
        katilimciId: "k-1",
        menteeIdleri,
      }),
    ).toBe(false);
    expect(
      kisiselVeriyiGorebilir(null, { katilimciId: "k-1", menteeIdleri }),
    ).toBe(false);
  });
});

describe("ekranBul", () => {
  it.each([
    ["/katilim", "ekip_ozeti"],
    ["/katilim/", "ekip_ozeti"],
    ["/katilim/katilimcilar", "katilimci_listesi"],
    ["/katilim/katilimcilar/3f2b-uuid", "katilimci_detayi"],
    ["/katilim/katilimcilar/3f2b-uuid?hafta=12", "katilimci_detayi"],
    ["/katilim/toplu", "direktorluk_ozeti"],
    ["/katilim/kritik", "kritik_devamsizlik"],
    ["/katilim/haftalik", "haftalik_grafik"],
    ["/katilim/degisim", "ekip_haftalik_degisim"],
    ["/katilim/degisim/katilimcilar", "katilimci_haftalik_degisim"],
    ["/katilim/csv-yukleme", "csv_yukleme"],
  ] as const)("%s → %s", (adres, ekran) => {
    expect(ekranBul(adres)).toBe(ekran);
  });

  it.each(["/", "/baska", "/katilim/katilimcilar/a/b", "/katilimxyz"])(
    "%s bir ekran değil",
    (adres) => {
      expect(ekranBul(adres)).toBeNull();
    },
  );
});

describe("erisimDurumu (tamamlanma koşulları)", () => {
  const katilimciAdresi = "/katilim/katilimcilar/3f2b-uuid";

  it("Direktörlük rolüyle bireysel katılımcı adresi 403 döner", () => {
    expect(erisimDurumu({ rol: "direktorluk" }, katilimciAdresi)).toBe(403);
    expect(erisimDurumu({ rol: "direktorluk" }, "/katilim/katilimcilar")).toBe(
      403,
    );
    expect(erisimDurumu({ rol: "direktorluk" }, "/katilim/kritik")).toBe(403);
    expect(
      erisimDurumu({ rol: "direktorluk" }, "/katilim/degisim/katilimcilar"),
    ).toBe(403);
  });

  it("Direktörlük toplu ekranları açar", () => {
    expect(erisimDurumu({ rol: "direktorluk" }, "/katilim/toplu")).toBe(200);
    expect(erisimDurumu({ rol: "direktorluk" }, "/katilim/haftalik")).toBe(200);
  });

  it("program ekibi bireysel katılımcı adresini açar", () => {
    expect(erisimDurumu({ rol: "program_ekibi" }, katilimciAdresi)).toBe(200);
  });

  it("yetkisiz roller Program İzleme'yi açamıyor", () => {
    for (const rol of ["mentor", null] as const) {
      for (const { adres } of Object.values(EKRANLAR)) {
        expect(erisimDurumu({ rol }, adres.replace("[id]", "x"))).toBe(403);
      }
    }
  });

  it("rolü olmayan kullanıcı var olmayan adreste de 403 alır", () => {
    expect(erisimDurumu({ rol: null }, "/yok")).toBe(403);
  });

  it("oturum yoksa 401 döner", () => {
    expect(erisimDurumu(null, katilimciAdresi)).toBe(401);
  });

  it("yetkili rol bilinmeyen adreste 404 alır", () => {
    expect(erisimDurumu({ rol: "program_ekibi" }, "/yok")).toBe(404);
  });
});
