import { describe, expect, it } from "vitest";

import type { ErisimKaydi } from "@/lib/erisim-kaydi";

import {
  ADI_GIRILMEMIS,
  degerlendirmeyiOku,
  satirlariDogrula,
  type AktarimLogu,
  type Degerlendirme360Verisi,
  type EslesmeyenAnahtari,
  type EslesmeyenKayit,
  type HamVeri,
  type Izinler,
  type Kisi,
  type OkumaGirdisi,
} from "./okuma";

// Sahte veri: üç dönem kaynağı, iki sistem dönemi (biri yayımlanmamış).
const D1 = "d0000000-0000-4000-8000-000000000001"; // sistem, yayımlanmış
const D2 = "d0000000-0000-4000-8000-000000000002"; // başlangıç envanteri
const D3 = "d0000000-0000-4000-8000-000000000003"; // aktarılan akran
const D4 = "d0000000-0000-4000-8000-000000000004"; // onaylanmış, yayımlanmamış

const ALI = "a0000000-0000-4000-8000-000000000001";
const BUSE = "a0000000-0000-4000-8000-000000000002";
const CEM = "a0000000-0000-4000-8000-000000000003";
const PASIF = "a0000000-0000-4000-8000-000000000004";
const YABANCI = "a0000000-0000-4000-8000-000000000005";
const ADSIZ = "a0000000-0000-4000-8000-000000000006";

const KISILER = new Map<string, Kisi>([
  [ALI, { ad: "Ali Kaya", aktif: true }],
  [BUSE, { ad: "Buse Öztürk", aktif: true }],
  [CEM, { ad: "Cem Şahin", aktif: true }],
  [PASIF, { ad: "Pasif Kişi", aktif: false }],
  [ADSIZ, { ad: "", aktif: true }],
]);

const SEVIYELER = [D1, D2, D3, D4].flatMap((period_id) => [
  { period_id, level_label: "Gelişmeli", level_rank: 1 },
  { period_id, level_label: "Yeterli", level_rank: 2 },
  { period_id, level_label: "Güçlü", level_rank: 3 },
]);

function sonuc(ek: Record<string, unknown>): Record<string, unknown> {
  return {
    period_id: D1,
    period_title: "Sprint 2 · 360",
    period_source: "system",
    result_status: "published",
    team_id: 1,
    team_name: "Kuzey",
    participant_id: null,
    competency_name: "İletişim",
    indicator: "level",
    level_label: "Yeterli",
    level_rank: 2,
    source_updated_at: "2026-12-05T10:00:00Z",
    ...ek,
  };
}

const SONUCLAR = [
  sonuc({}), // ekip
  sonuc({ participant_id: ALI, level_label: "Güçlü", level_rank: 3 }),
  sonuc({ participant_id: BUSE }),
  sonuc({
    period_id: D2,
    period_title: "Başlangıç envanteri",
    period_source: "baseline_inventory",
    participant_id: ALI,
    level_label: "Gelişmeli",
  }),
  sonuc({
    period_id: D3,
    period_title: "Eski akran değerlendirmesi",
    period_source: "peer_import",
    team_name: "Güney",
  }),
  sonuc({
    period_id: D4,
    period_title: "Sprint 3 · 360",
    result_status: "approved",
    participant_id: CEM,
  }),
  sonuc({
    indicator: "completion_rate",
    level_label: null,
    level_rank: null,
    competency_name: null,
    completion_rate: 0.75,
  }),
];

const ILISKILER = [
  {
    period_id: D1,
    period_source: "system",
    rater_id: BUSE,
    ratee_id: ALI,
    rater_type: "teammate",
  },
  {
    period_id: D1,
    period_source: "system",
    rater_id: ALI,
    ratee_id: ALI,
    rater_type: "self",
  },
  {
    period_id: D4,
    period_source: "system",
    rater_id: CEM,
    ratee_id: BUSE,
    rater_type: "teammate",
  },
];

const HAM: HamVeri = {
  sonuclar: SONUCLAR,
  iliskiler: ILISKILER,
  seviyeler: SEVIYELER,
};

const DIREKTOR = { kullaniciId: "u-direktor", rol: "direktor" as const };
const TUM_IZINLER: Izinler = {
  sonucOkur: true,
  kisiOkur: true,
  iliskiOkur: true,
};
const SIMDI = new Date("2026-12-06T12:00:00Z");

function bagimliliklar(
  secenekler: {
    ham?: HamVeri | (() => HamVeri);
    okumaHatasi?: boolean;
    izinler?: Izinler;
    erisimHatasi?: boolean;
    logHatasi?: boolean;
    eslesmeyenHatasi?: boolean;
    acikEslesmeyenler?: EslesmeyenAnahtari[];
    isaretlemeHatasi?: boolean;
  } = {},
) {
  const loglar: AktarimLogu[] = [];
  const eslesmeyenler: EslesmeyenKayit[] = [];
  const isaretlenenler: EslesmeyenAnahtari[] = [];
  let acikOkumaSayisi = 0;
  const erisimler: ErisimKaydi[] = [];
  let okumaSayisi = 0;
  const girdi: Omit<OkumaGirdisi, "oturum"> = {
    async oku() {
      okumaSayisi++;
      if (secenekler.okumaHatasi) throw new Error("okunamadı");
      const ham = secenekler.ham ?? HAM;
      return typeof ham === "function" ? ham() : ham;
    },
    async kisiler(kimlikler) {
      return new Map(
        kimlikler.flatMap((id) => {
          const kisi = KISILER.get(id);
          return kisi ? [[id, kisi] as const] : [];
        }),
      );
    },
    async izinler() {
      return secenekler.izinler ?? TUM_IZINLER;
    },
    async eslesmeyenleriYaz(kayitlar) {
      if (secenekler.eslesmeyenHatasi) throw new Error("yazılamadı");
      eslesmeyenler.push(...kayitlar);
    },
    async acikEslesmeyenler() {
      acikOkumaSayisi++;
      return secenekler.acikEslesmeyenler ?? [];
    },
    async eslesenleriIsaretle(kayitlar) {
      if (secenekler.isaretlemeHatasi) throw new Error("yazılamadı");
      isaretlenenler.push(...kayitlar);
    },
    async logYaz(log) {
      if (secenekler.logHatasi) throw new Error("yazılamadı");
      loglar.push(log);
    },
    erisimDeposu: {
      async ekleHepsi(kayitlar) {
        if (secenekler.erisimHatasi) throw new Error("yazılamadı");
        erisimler.push(...kayitlar);
      },
    },
    simdi: () => SIMDI,
  };
  return {
    girdi,
    loglar,
    eslesmeyenler,
    isaretlenenler,
    erisimler,
    okumaSayisi: () => okumaSayisi,
    acikOkumaSayisi: () => acikOkumaSayisi,
  };
}

async function oku(
  secenekler: Parameters<typeof bagimliliklar>[0] = {},
  oturum: OkumaGirdisi["oturum"] = DIREKTOR,
) {
  const b = bagimliliklar(secenekler);
  const sonuc = await degerlendirmeyiOku({ ...b.girdi, oturum });
  return { sonuc, ...b };
}

async function veriOku(secenekler: Parameters<typeof bagimliliklar>[0] = {}) {
  const { sonuc, ...geri } = await oku(secenekler);
  if (sonuc.durum !== 200) throw new Error(`beklenmeyen ${sonuc.durum}`);
  return { veri: sonuc.veri, ...geri };
}

describe("yetki", () => {
  it("oturum yoksa 401, rolü yoksa 403; görünüm okunmaz", async () => {
    const yok = await oku({}, null);
    expect(yok.sonuc).toEqual({ durum: 401 });
    expect(yok.okumaSayisi()).toBe(0);

    const rolsuz = await oku({}, { kullaniciId: "u", rol: null });
    expect(rolsuz.sonuc).toEqual({ durum: 403 });
    expect(rolsuz.okumaSayisi()).toBe(0);
  });

  it("sonuç izni yoksa 403; görünüm okunmaz, log yazılmaz", async () => {
    const { sonuc, okumaSayisi, loglar } = await oku({
      izinler: { sonucOkur: false, kisiOkur: true, iliskiOkur: true },
    });
    expect(sonuc).toEqual({ durum: 403 });
    expect(okumaSayisi()).toBe(0);
    expect(loglar).toEqual([]);
  });

  it("Direktörlük kim kimi değerlendirdiğini görür", async () => {
    const { veri } = await veriOku();
    expect(veri.iliskiler).toEqual([
      {
        donemId: expect.any(String),
        donem: "Sprint 2 · 360",
        degerlendirilenId: ALI,
        degerlendirilen: "Ali Kaya",
        degerlendirenId: ALI,
        degerlendiren: "Ali Kaya",
        turKodu: "self",
        tur: "Kendisi",
        ortalama: null,
        yetkinlikPuanlari: [],
      },
      {
        donemId: expect.any(String),
        donem: "Sprint 2 · 360",
        degerlendirilenId: ALI,
        degerlendirilen: "Ali Kaya",
        degerlendirenId: BUSE,
        degerlendiren: "Buse Öztürk",
        turKodu: "teammate",
        tur: "Ekip arkadaşı",
        ortalama: null,
        yetkinlikPuanlari: [],
      },
    ]);
  });

  it("kişi düzeyi izninde iki dönem karşılaştırmasının girdisi kurulur (E5-T04)", async () => {
    const { veri } = await veriOku();
    // Ayrıntılı kurallar karsilastirma-girdisi.test.ts'te.
    expect(veri.karsilastirma).toMatchObject({
      secenekler: expect.any(Array),
      kayitlar: expect.any(Array),
      ekipPuanlari: expect.any(Array),
    });
    // Seçenekler E5-T01'in sırasıyla, yalnız puanı olanlar.
    const anahtarlar = veri.donemSecenekleri.map((s) => s.anahtar);
    const sira = veri.karsilastirma!.secenekler.map((s) =>
      anahtarlar.indexOf(s.anahtar),
    );
    expect(sira).toEqual([...sira].sort((a, b) => a - b));
  });

  it("ilişki izni olmayan kim kimi değerlendirdiğini göremez", async () => {
    const { veri } = await veriOku({
      izinler: { sonucOkur: true, kisiOkur: true, iliskiOkur: false },
    });
    expect(veri.iliskiler).toBeNull();
  });

  it("kişi düzeyi izni olmayan kişi sonuçlarını göremez, ekip sonuçlarını görür; erişim kaydı yazılmaz", async () => {
    const { veri, erisimler } = await veriOku({
      izinler: { sonucOkur: true, kisiOkur: false, iliskiOkur: false },
    });
    expect(veri.kisiDuzeyiGosteriliyor).toBe(false);
    // E5-T04: katılımcı puanları istemciye gitmez.
    expect(veri.karsilastirma).toBeNull();
    expect(veri.donemler.flatMap((d) => d.kisiSeviyeleri)).toEqual([]);
    expect(veri.donemler.flatMap((d) => d.ekipSeviyeleri)).not.toEqual([]);
    expect(erisimler).toEqual([]);
  });
});

describe("dönemler ve seviyeler", () => {
  it("üç dönem kaynağı da hatasız, doğru dönem, ekip ve kaynakla görünür", async () => {
    const { veri } = await veriOku();
    expect(veri.donemler.map((d) => [d.donemId, d.baslik, d.kaynak])).toEqual([
      [D2, "Başlangıç envanteri", "baseline_inventory"],
      [D3, "Eski akran değerlendirmesi", "peer_import"],
      [D1, "Sprint 2 · 360", "system"],
    ]);
    expect(veri.hatalar).toEqual([]);
    const sistem = veri.donemler.find((d) => d.donemId === D1);
    expect(sistem?.ekipSeviyeleri).toEqual([
      {
        ekip: "Kuzey",
        katilimciId: null,
        katilimci: null,
        yetkinlik: "İletişim",
        seviye: "Yeterli",
        sira: 2,
        puan: null,
        ekipPuani: null,
      },
    ]);
    expect(sistem?.kisiSeviyeleri.map((s) => [s.katilimci, s.seviye])).toEqual([
      ["Ali Kaya", "Güçlü"],
      ["Buse Öztürk", "Yeterli"],
    ]);
  });

  it("aynı kişinin iki dönemdeki ve farklı kaynaklardaki seviyesi ayrı görünür", async () => {
    const { veri } = await veriOku();
    const ali = veri.donemler.flatMap((d) =>
      d.kisiSeviyeleri
        .filter((s) => s.katilimci === "Ali Kaya")
        .map((s) => [d.kaynak, s.seviye]),
    );
    expect(ali).toEqual([
      ["baseline_inventory", "Gelişmeli"],
      ["system", "Güçlü"],
    ]);
  });

  it("onaylanmış ama yayımlanmamış dönemin sonucu ve ilişkileri görünmez", async () => {
    const { veri } = await veriOku();
    expect(veri.donemler.map((d) => d.donemId)).not.toContain(D4);
    expect(JSON.stringify(veri)).not.toContain("Cem Şahin");
  });

  it("tamamlanma oranı gösterilmez", async () => {
    const { veri } = await veriOku();
    expect(JSON.stringify(veri)).not.toContain("0.75");
  });

  it("yayından sonra yeniden hesaplanan sonuç bir sonraki okumada yeni haliyle görünür", async () => {
    let seviye = "Yeterli";
    const b = bagimliliklar({
      ham: () => ({
        ...HAM,
        sonuclar: [sonuc({ level_label: seviye })],
      }),
    });
    const ilk = await degerlendirmeyiOku({ ...b.girdi, oturum: DIREKTOR });
    seviye = "Güçlü";
    const ikinci = await degerlendirmeyiOku({ ...b.girdi, oturum: DIREKTOR });
    const seviyesi = (s: typeof ilk) =>
      s.durum === 200 ? s.veri.donemler[0]?.ekipSeviyeleri[0]?.seviye : null;
    expect(seviyesi(ilk)).toBe("Yeterli");
    expect(seviyesi(ikinci)).toBe("Güçlü");
  });
});

// Kişi puanı satırı (indicator = 'score'): dönem × katılımcı, seviye alanları boş.
function puanSatiri(ek: Record<string, unknown>): Record<string, unknown> {
  return sonuc({
    indicator: "score",
    competency_name: null,
    level_label: null,
    level_rank: null,
    self_score: 4.25,
    teammate_score: 3.8,
    mentor_score: 4,
    program_team_score: null,
    baseline_inventory_score: null,
    end_inventory_score: null,
    technical_score: null,
    competency_score: null,
    overall_score: 3.9667,
    technical_area: "Yazılım",
    ...ek,
  });
}

describe("kişi puanları", () => {
  const PUANLI: HamVeri = {
    ...HAM,
    sonuclar: [
      sonuc({}),
      sonuc({ participant_id: ALI, competency_score: 3.5 }),
      puanSatiri({ participant_id: BUSE }),
      puanSatiri({
        participant_id: ALI,
        teammate_score: null,
        overall_score: null,
        technical_area: null,
      }),
    ],
  };

  it("sekiz puan ve teknik alan 360'ın verdiği gibi görünür; boş puan null kalır", async () => {
    const { veri } = await veriOku({ ham: PUANLI });
    expect(veri.hatalar).toEqual([]);
    expect(veri.donemler[0]?.kisiPuanlari).toEqual([
      {
        katilimciId: ALI,
        ekip: "Kuzey",
        katilimci: "Ali Kaya",
        teknikAlan: null,
        puanlar: {
          self_score: 4.25,
          teammate_score: null,
          mentor_score: 4,
          program_team_score: null,
          baseline_inventory_score: null,
          end_inventory_score: null,
          technical_score: null,
          overall_score: null,
        },
        akranEsigiAltinda: true,
        envanterFarki: null,
      },
      {
        katilimciId: BUSE,
        ekip: "Kuzey",
        katilimci: "Buse Öztürk",
        teknikAlan: "Yazılım",
        puanlar: {
          self_score: 4.25,
          teammate_score: 3.8,
          mentor_score: 4,
          program_team_score: null,
          baseline_inventory_score: null,
          end_inventory_score: null,
          technical_score: null,
          overall_score: 3.9667,
        },
        akranEsigiAltinda: false,
        envanterFarki: null,
      },
    ]);
  });

  it("yetkinlik puanı kişinin seviye satırında görünür, ekip satırında görünmez", async () => {
    const { veri } = await veriOku({ ham: PUANLI });
    expect(veri.donemler[0]?.kisiSeviyeleri.map((s) => s.puan)).toEqual([3.5]);
    expect(veri.donemler[0]?.ekipSeviyeleri.map((s) => s.puan)).toEqual([null]);
  });

  it("puan satırı seviye satırına dönüşmez; puanı olan dönem seviyesiz de görünür", async () => {
    const { veri } = await veriOku({
      ham: { ...HAM, sonuclar: [puanSatiri({ participant_id: BUSE })] },
    });
    expect(veri.donemler).toHaveLength(1);
    expect(veri.donemler[0]?.ekipSeviyeleri).toEqual([]);
    expect(veri.donemler[0]?.kisiSeviyeleri).toEqual([]);
    expect(veri.donemler[0]?.kisiPuanlari).toHaveLength(1);
  });

  it("biçimi hatalı puan E02 ile raporlanır; diğer kayıtlar gösterilir", async () => {
    const { veri, loglar } = await veriOku({
      ham: {
        ...HAM,
        sonuclar: [
          puanSatiri({ participant_id: ALI, mentor_score: "dört" }),
          puanSatiri({ participant_id: BUSE }),
          sonuc({}),
        ],
      },
    });
    expect(veri.hatalar.map((h) => [h.gorunum, h.sira, h.alan, h.kod])).toEqual(
      [["sonuc", 1, "mentor_score", "E02"]],
    );
    expect(veri.donemler[0]?.kisiPuanlari.map((p) => p.katilimci)).toEqual([
      "Buse Öztürk",
    ]);
    expect(veri.donemler[0]?.ekipSeviyeleri).toHaveLength(1);
    expect(loglar[0]).toMatchObject({ sonuc: "partial", reddedilen: 1 });
  });

  it("kişi düzeyi izni olmayan puanları göremez; erişim kaydı yazılmaz", async () => {
    const { veri, erisimler } = await veriOku({
      ham: PUANLI,
      izinler: { sonucOkur: true, kisiOkur: false, iliskiOkur: false },
    });
    expect(veri.donemler[0]?.kisiPuanlari).toEqual([]);
    // Kişi düzeyindeki alanlarda puan yok. Program sonucu (E5-T02) toplu
    // değerdir ve ayrıca sınanır; bu örnekte iki kişinin öz puanı aynı
    // olduğundan ortalaması da 4.25'tir.
    const { programEkipSonuclari, ...kisiDuzeyiOlabilen } = veri;
    expect(JSON.stringify(kisiDuzeyiOlabilen)).not.toContain("4.25");
    expect(JSON.stringify(programEkipSonuclari)).not.toMatch(/a0000000-/);
    expect(erisimler).toEqual([]);
  });

  it("puanı gösterilen kişi için erişim kaydı yazılır", async () => {
    const { erisimler } = await veriOku({
      ham: {
        ...HAM,
        sonuclar: [puanSatiri({ participant_id: BUSE })],
        iliskiler: [],
      },
    });
    expect(erisimler.map((e) => e.katilimciId)).toEqual([BUSE]);
  });

  it("ortak listede olmayan kişinin puanı gösterilmez, eşleşmeyen kayıtlara yazılır", async () => {
    const { veri, eslesmeyenler } = await veriOku({
      ham: {
        ...HAM,
        sonuclar: [puanSatiri({ participant_id: YABANCI })],
        iliskiler: [],
      },
    });
    expect(veri.donemler).toEqual([]);
    expect(eslesmeyenler).toEqual([
      {
        kaynakKayitKimligi: `${D1}:${YABANCI}`,
        alan: "participant",
        neden: "no_match",
      },
    ]);
  });
});

describe("doğrulama ve hata raporu", () => {
  it("listede olmayan seviye, üç değer dışındaki kaynak ve eksik alan raporlanır; diğer kayıtlar gösterilir", async () => {
    const { veri, loglar } = await veriOku({
      ham: {
        ...HAM,
        sonuclar: [
          sonuc({}),
          sonuc({ level_label: "Efsane" }),
          sonuc({ period_source: "manual" }),
          sonuc({ team_name: null }),
          sonuc({ participant_id: ALI }),
        ],
      },
    });
    expect(veri.hatalar.map((h) => [h.gorunum, h.sira, h.alan, h.kod])).toEqual(
      [
        ["sonuc", 2, "level_label", "E04"],
        ["sonuc", 3, "period_source", "E04"],
        ["sonuc", 4, "team_name", "E01"],
      ],
    );
    expect(veri.donemler[0]?.ekipSeviyeleri).toHaveLength(1);
    expect(veri.donemler[0]?.kisiSeviyeleri).toHaveLength(1);
    expect(loglar[0]).toMatchObject({
      sonuc: "partial",
      islenen: 5 + ILISKILER.length + SEVIYELER.length,
      reddedilen: 3,
    });
  });

  it("seviye listesindeki ve ilişkideki hatalı kayıt da raporlanır", () => {
    const { hatalar } = satirlariDogrula({
      sonuclar: [],
      seviyeler: [{ period_id: D1, level_label: "", level_rank: 1 }],
      iliskiler: [
        {
          period_id: D1,
          period_source: "system",
          rater_id: "x",
          ratee_id: ALI,
          rater_type: "self",
        },
      ],
    });
    expect(hatalar.map((h) => [h.gorunum, h.alan, h.kod])).toEqual([
      ["seviye", "level_label", "E01"],
      ["iliski", "rater_id", "E02"],
    ]);
  });

  it("log'a kişisel değer değil yalnız yer ve kod yazılır", async () => {
    const { loglar } = await veriOku({
      ham: { ...HAM, sonuclar: [sonuc({ level_label: "Efsane" })] },
    });
    expect(loglar[0]?.hatalar).toEqual([
      { gorunum: "sonuc", sira: 1, alan: "level_label", kod: "E04" },
    ]);
  });
});

describe("eşleşmeyen kişiler", () => {
  it("ortak listede olmayan ya da pasif değerlendiren/değerlendirilen eşleşmeyen kayıtlara yazılır ve gösterilmez", async () => {
    const { veri, eslesmeyenler } = await veriOku({
      ham: {
        ...HAM,
        sonuclar: [sonuc({}), sonuc({ participant_id: YABANCI })],
        iliskiler: [
          {
            period_id: D1,
            period_source: "system",
            rater_id: PASIF,
            ratee_id: ALI,
            rater_type: "mentor",
          },
          {
            period_id: D1,
            period_source: "system",
            rater_id: BUSE,
            ratee_id: ALI,
            rater_type: "teammate",
          },
        ],
      },
    });
    expect(eslesmeyenler).toEqual([
      {
        kaynakKayitKimligi: `${D1}:${YABANCI}`,
        alan: "participant",
        neden: "no_match",
      },
      {
        kaynakKayitKimligi: `${D1}:${PASIF}`,
        alan: "participant",
        neden: "no_match",
      },
    ]);
    expect(veri.eslesmeyenSayisi).toBe(2);
    expect(veri.donemler[0]?.kisiSeviyeleri).toEqual([]);
    expect(veri.iliskiler?.map((i) => i.degerlendiren)).toEqual([
      "Buse Öztürk",
    ]);
  });

  it("daha önce eşleşmeyen yazılıp bu okumada kişisi bulunan kayıt matched olur; bulunamayan açık kalır", async () => {
    // Değerlendiren de kişi bazında: dönem:kişi.
    const iliski = `${D1}:${BUSE}`;
    const { isaretlenenler, acikOkumaSayisi, loglar } = await veriOku({
      ham: {
        ...HAM,
        sonuclar: [
          sonuc({ participant_id: ALI }),
          sonuc({ participant_id: YABANCI }),
        ],
        iliskiler: [
          {
            period_id: D1,
            period_source: "system",
            rater_id: BUSE,
            ratee_id: ALI,
            rater_type: "teammate",
          },
        ],
      },
      acikEslesmeyenler: [
        { kaynakKayitKimligi: `${D1}:${ALI}`, alan: "participant" },
        { kaynakKayitKimligi: `${D1}:${YABANCI}`, alan: "participant" },
        { kaynakKayitKimligi: iliski, alan: "participant" },
        // Bu okumada görünümde olmayan kayıt dokunulmadan kalır.
        { kaynakKayitKimligi: `${D2}:${CEM}`, alan: "participant" },
      ],
    });
    expect(acikOkumaSayisi()).toBe(1);
    expect(isaretlenenler).toEqual([
      { kaynakKayitKimligi: `${D1}:${ALI}`, alan: "participant" },
      { kaynakKayitKimligi: iliski, alan: "participant" },
    ]);
    expect(loglar[0]?.sonuc).toBe("partial"); // YABANCI hâlâ eşleşmiyor
  });

  it("açık eşleşmeyen kaydı olmayan okumada işaretleme yapılmaz", async () => {
    const { isaretlenenler, loglar } = await veriOku();
    expect(isaretlenenler).toEqual([]);
    expect(loglar[0]?.sonuc).toBe("success");
  });

  it("eşleşen kayıt işaretlenemezse ekran durmaz, log kısmi olur", async () => {
    const { sonuc, loglar } = await oku({
      isaretlemeHatasi: true,
      acikEslesmeyenler: [
        { kaynakKayitKimligi: `${D1}:${ALI}`, alan: "participant" },
      ],
    });
    expect(sonuc.durum).toBe(200);
    expect(loglar[0]?.sonuc).toBe("partial");
  });
});

describe("erişim kaydı ve aktarım log'u", () => {
  it("gösterilen her kişi için bir erişim kaydı ve her okumada bir log satırı yazılır", async () => {
    const { erisimler, loglar } = await veriOku();
    expect(erisimler.map((e) => e.katilimciId).sort()).toEqual(
      [ALI, BUSE].sort(),
    );
    expect(erisimler[0]).toMatchObject({
      kullaniciId: "u-direktor",
      ekran: "degerlendirme_360",
      zaman: SIMDI,
    });
    expect(loglar).toEqual([
      {
        baslangic: SIMDI,
        bitis: SIMDI,
        sonuc: "success",
        islenen: SONUCLAR.length + ILISKILER.length + SEVIYELER.length,
        reddedilen: 0,
        hatalar: [],
      },
    ]);
  });

  it("erişim kaydı yazılamazsa veri gösterilmez (503), log yine yazılır", async () => {
    const { sonuc, loglar } = await oku({ erisimHatasi: true });
    expect(sonuc).toEqual({ durum: 503 });
    expect(loglar).toHaveLength(1);
  });

  it("görünüm okunamazsa 502 döner ve log'a başarısız yazılır", async () => {
    const { sonuc, loglar } = await oku({ okumaHatasi: true });
    expect(sonuc).toEqual({ durum: 502 });
    expect(loglar).toEqual([
      expect.objectContaining({
        sonuc: "failed",
        islenen: 0,
        // Neden errors'a yazılır (T-13.1).
        hatalar: [{ kod: "OKUMA", asama: "okuma", neden: "okunamadı" }],
      }),
    ]);
  });

  it("log ya da eşleşmeyen kayıt yazılamaması ekranı durdurmaz", async () => {
    const logsuz = await oku({ logHatasi: true });
    expect(logsuz.sonuc.durum).toBe(200);
    const eslesmeyen = await oku({
      eslesmeyenHatasi: true,
      ham: { ...HAM, sonuclar: [sonuc({ participant_id: YABANCI })] },
    });
    expect(eslesmeyen.sonuc.durum).toBe(200);
    expect(eslesmeyen.loglar[0]?.sonuc).toBe("partial");
  });
});

// divizyon-veri'deki izleme.unmatched_records check kısıtları (dev'de
// doğrulandı, 8 Aralık 2026). Kısıta uymayan değer record_unmatched'te hata
// verir; 360 okuması ilk eşleşmeyen kişide kısmi kalırdı.
describe("eşleşmeyen kayıt unmatched_records kısıtlarına uyuyor", () => {
  it("sonuç ve ilişkiden yazılan her kayıt kısıttaki değerlerden; kişi başına bir kayıt", async () => {
    const { eslesmeyenler } = await veriOku({
      ham: {
        ...HAM,
        sonuclar: [sonuc({ participant_id: YABANCI })],
        iliskiler: [
          {
            period_id: D1,
            period_source: "system",
            rater_id: YABANCI,
            ratee_id: PASIF,
            rater_type: "teammate",
          },
        ],
      },
    });
    expect(eslesmeyenler.map((k) => k.kaynakKayitKimligi).sort()).toEqual(
      [`${D1}:${YABANCI}`, `${D1}:${PASIF}`].sort(),
    );
    for (const k of eslesmeyenler) {
      expect(["participant", "team", "sprint"]).toContain(k.alan);
      expect(["no_match", "multiple_candidates"]).toContain(k.neden);
    }
  });
});

describe("dv#203 görünümleri (T-3.3)", () => {
  const Y1 = "c0000000-0000-4000-8000-000000000001";
  const YENI: HamVeri = {
    ...HAM,
    sonuclar: [
      ...HAM.sonuclar,
      sonuc({
        participant_id: ALI,
        competency_id: Y1,
        competency_type: "yetkinlik",
        sprint_id: 4,
        rater_role: "combined",
        competency_definition_key: "k1",
      }),
      sonuc({ competency_id: Y1, team_competency_score: 3.75 }),
    ],
    iliskiler: [
      {
        ...ILISKILER[0],
        average_score: 3.4,
        competency_scores: [{ competency_id: Y1, score: 3.4, answer_count: 2 }],
      },
      ...ILISKILER.slice(1),
    ],
    turler: [
      {
        period_id: D1,
        participant_id: ALI,
        competency_id: Y1,
        rater_type: "teammate",
        score: 3.4,
        level_label: null,
        level_rank: null,
      },
      {
        period_id: D1,
        participant_id: ALI,
        competency_id: Y1,
        rater_type: "self",
        score: 4,
        level_label: null,
        level_rank: null,
      },
      {
        period_id: D1,
        participant_id: YABANCI,
        competency_id: Y1,
        rater_type: "self",
        score: 2,
        level_label: null,
        level_rank: null,
      },
    ],
    metinler: [
      {
        period_id: D1,
        ratee_id: ALI,
        rater_type: "teammate",
        competency_id: Y1,
        question_body: "Soru",
        text_answer: "Akran metni",
        peer_hidden: true,
      },
      {
        period_id: D1,
        ratee_id: ALI,
        rater_type: "mentor",
        competency_id: Y1,
        question_body: "Soru",
        text_answer: "Mentor metni",
        peer_hidden: false,
      },
    ],
    ozFarklari: [
      {
        period_id: D1,
        participant_id: ALI,
        competency_id: Y1,
        self_score: 4,
        peer_score: null,
        mentor_score: 3,
        comparison_score: null,
        self_gap: null,
        self_gap_label: "hidden_strength",
        peer_rater_count: 1,
        peer_hidden: true,
      },
    ],
  };
  const donem = async (ek: Parameters<typeof bagimliliklar>[0] = {}) => {
    const r = await veriOku({ ham: YENI, ...ek });
    return { ...r, d1: r.veri.donemler.find((d) => d.donemId === D1)! };
  };

  it("eşik altındaki Ali: öz ve mentor görünür, akran, metin ve etiket boş; satır düşmez", async () => {
    const { d1 } = await donem();
    expect(d1.rolSeviyeleri.map((s) => [s.katilimci, s.rol, s.puan])).toEqual([
      ["Ali Kaya", "Ekip arkadaşı", null],
      ["Ali Kaya", "Kendisi", 4],
    ]);
    expect(d1.metinler.map((s) => [s.rol, s.metin])).toEqual([
      ["Ekip arkadaşı", null],
      ["Mentor", "Mentor metni"],
    ]);
    expect(d1.ozFarklari).toEqual([
      expect.objectContaining({ oz: 4, mentor: 3, etiket: null, gizli: true }),
    ]);
  });

  it("kim kime: ortalama ve yetkinlik puanları, eşik yok", async () => {
    const { veri } = await donem();
    expect(
      veri.iliskiler?.find((i) => i.tur === "Ekip arkadaşı"),
    ).toMatchObject({
      ortalama: 3.4,
      yetkinlikPuanlari: [{ yetkinlik: "İletişim", puan: 3.4, yanitSayisi: 2 }],
    });
  });

  it("ekip seviyesinde yetkinlik ortalaması 360'tan geldiği gibi", async () => {
    const { d1 } = await donem();
    expect(d1.ekipSeviyeleri.map((s) => s.ekipPuani)).toContain(3.75);
  });

  it("rol ve tanım geldiğinde adaptör karşılaştırma girdisi üretir", async () => {
    const { veri } = await donem({
      ham: { ...YENI, sonuclar: YENI.sonuclar.slice(-2) },
    });
    expect(veri.seviyeKarsilastirmasi).toMatchObject({ durum: "tamam" });
  });

  it("ortak listede olmayan kişinin rol satırı gösterilmez, eşleşmeyene yazılır", async () => {
    const { d1, eslesmeyenler } = await donem();
    expect(d1.rolSeviyeleri.some((s) => s.puan === 2)).toBe(false);
    expect(eslesmeyenler.map((e) => e.kaynakKayitKimligi)).toContain(
      `${D1}:${YABANCI}`,
    );
  });

  it("kişi düzeyi izni yoksa rol seviyeleri, metinler ve farklar boş", async () => {
    const { d1 } = await donem({
      izinler: { sonucOkur: true, kisiOkur: false, iliskiOkur: false },
    });
    expect([d1.rolSeviyeleri, d1.metinler, d1.ozFarklari]).toEqual([
      [],
      [],
      [],
    ]);
  });

  it("yeni görünümlerdeki hatalı satır raporlanır, diğerleri gösterilir", async () => {
    const { veri } = await donem({
      ham: { ...YENI, turler: [...YENI.turler!, { period_id: D1 }] },
    });
    expect(veri.hatalar.some((h) => h.gorunum === "tur")).toBe(true);
  });

  it("adı boş kişi boş hücre değil, açık metinle görünür", async () => {
    const { d1 } = await donem({
      ham: {
        ...YENI,
        turler: [{ ...(YENI.turler![1] as object), participant_id: ADSIZ }],
      },
    });
    expect(d1.rolSeviyeleri.map((s) => s.katilimci)).toEqual([ADI_GIRILMEMIS]);
  });
});

describe("dönem bilgisi ve seçenekler (E5-T01)", () => {
  const DONEM_SATIRLARI = [
    {
      period_id: D1,
      sprint_id: 2,
      published_at: "2026-12-05T12:00:00Z",
      sprint_starts_on: "2026-11-24",
      sprint_ends_on: "2026-12-07",
    },
    // Biçimi hatalı satır: hata raporuna girer, okuma sürer.
    { period_id: "bozuk", sprint_id: 2 },
  ];

  async function donemliOku(sprintAdlari?: OkumaGirdisi["sprintAdlari"]) {
    const b = bagimliliklar({
      ham: {
        ...HAM,
        sonuclar: SONUCLAR.map((s) =>
          s.period_id === D1 ? { ...s, sprint_id: 2 } : s,
        ),
        donemler: DONEM_SATIRLARI,
      },
    });
    const sonuc = await degerlendirmeyiOku({
      ...b.girdi,
      sprintAdlari,
      oturum: DIREKTOR,
    });
    if (sonuc.durum !== 200) throw new Error(`beklenmeyen ${sonuc.durum}`);
    return sonuc.veri;
  }

  it("dönemlere yayım tarihi, sprint tarihleri ve sprint adı eklenir", async () => {
    const veri = await donemliOku(async () => new Map([["2", "Sprint 2"]]));
    const d1 = veri.donemler.find((d) => d.donemId === D1)!;
    expect(d1).toMatchObject({
      sprintId: "2",
      sprintAdi: "Sprint 2",
      sprintBaslangic: "2026-11-24",
      sprintBitis: "2026-12-07",
      yayimTarihi: "2026-12-05T12:00:00Z",
    });
    expect(veri.donemSecenekleri[0]).toMatchObject({
      ad: "Sprint 2",
      donemIdleri: [D1],
    });
    expect(veri.sonYayimlanan).toEqual({
      ad: "Sprint 2",
      tarih: "2026-12-05T12:00:00Z",
    });
  });

  it("yalnızca yayımlanmış dönemler seçenek olur (K1)", async () => {
    const veri = await donemliOku();
    const idler = veri.donemSecenekleri.flatMap((s) => s.donemIdleri);
    expect(idler).not.toContain(D4);
  });

  it("biçimi hatalı dönem satırı hata raporuna girer, sonuçlar yine gelir", async () => {
    const veri = await donemliOku();
    expect(veri.hatalar.some((h) => h.gorunum === "donem")).toBe(true);
    expect(veri.donemler.length).toBeGreaterThan(0);
  });

  it("sprint adı okunamazsa dönem başlığı kullanılır", async () => {
    const veri = await donemliOku(async () => {
      throw new Error("okunamadı");
    });
    expect(veri.donemSecenekleri[0].ad).toBe("Sprint 2 · 360");
  });

  it("başlığı girilmemiş dönemde kartta ve ilişki tablosunda sprint adı görünür", async () => {
    const b = bagimliliklar({
      ham: {
        ...HAM,
        sonuclar: SONUCLAR.map((s) =>
          s.period_id === D1 ? { ...s, sprint_id: 2, period_title: "" } : s,
        ),
        donemler: DONEM_SATIRLARI,
      },
    });
    const oku = async (sprintAdlari?: OkumaGirdisi["sprintAdlari"]) => {
      const s = await degerlendirmeyiOku({
        ...b.girdi,
        sprintAdlari,
        oturum: DIREKTOR,
      });
      if (s.durum !== 200) throw new Error(`beklenmeyen ${s.durum}`);
      return s.veri;
    };
    const veri = await oku(async () => new Map([["2", "Sprint 2"]]));
    expect(veri.donemler.find((d) => d.donemId === D1)!.baslik).toBe(
      "Sprint 2",
    );
    const d1Iliskileri = veri.iliskiler!.filter((i) => i.donemId === D1);
    expect(d1Iliskileri.length).toBeGreaterThan(0);
    expect(d1Iliskileri.every((i) => i.donem === "Sprint 2")).toBe(true);

    // Sprint adı da okunamazsa "Adsız dönem".
    const adsiz = await oku(async () => {
      throw new Error("okunamadı");
    });
    expect(adsiz.donemler.find((d) => d.donemId === D1)!.baslik).toBe(
      "Adsız dönem",
    );
  });

  it("ilişkiler dönem kimliğini taşır (seçili döneme göre süzülür)", async () => {
    const veri = await donemliOku();
    expect(veri.iliskiler?.every((i) => i.donemId === D1)).toBe(true);
  });
});

describe("program ve ekip sonuç blokları (E5-T02)", () => {
  const HAM_PUANLI: HamVeri = {
    ...HAM,
    sonuclar: [
      sonuc({ competency_id: 1, team_competency_score: 3.5 }),
      sonuc({ participant_id: ALI, competency_id: 1, competency_score: 4 }),
      sonuc({ participant_id: BUSE, competency_id: 1, competency_score: 3 }),
      // Ortak listede olmayan kişi program ortalamasına girmez.
      sonuc({ participant_id: YABANCI, competency_id: 1, competency_score: 1 }),
      sonuc({
        participant_id: ALI,
        indicator: "score",
        level_label: null,
        level_rank: null,
        overall_score: 4,
        self_score: 5,
      }),
    ],
    turler: [
      {
        period_id: D1,
        participant_id: ALI,
        competency_id: 1,
        rater_type: "self",
        score: 5,
      },
    ],
    donemler: [
      {
        period_id: D1,
        team_name: "Kuzey",
        sprint_average_score: 3.9,
        scored_count: 2,
      },
    ],
  };

  const d1Sonucu = (veri: Degerlendirme360Verisi) => {
    const secenek = veri.donemSecenekleri.find((s) =>
      s.donemIdleri.includes(D1),
    )!;
    return veri.programEkipSonuclari[secenek.anahtar];
  };

  it("sonuç sunucuda seçenek başına hesaplanır; eşleşmeyen kişi girmez; kişi kimliği yok", async () => {
    const { veri } = await veriOku({ ham: HAM_PUANLI });
    const sonuc = d1Sonucu(veri);
    // Program: Ali 4 + Buse 3; YABANCI ortak listede değil.
    const iletisim = sonuc.program.yetkinlikler.find((y) => y.id === "1")!;
    expect(iletisim.ad).toBe("İletişim");
    expect(iletisim.turler.toplam).toEqual({ deger: 3.5, sayi: 2 });
    expect(iletisim.turler.self).toEqual({ deger: 5, sayi: 1 });
    // Ali'yi D1'de tek akran değerlendirdi (eşik altı): genel puan girmez,
    // öz puanı girer.
    expect(sonuc.program.genel.toplam).toEqual({ deger: null, sayi: 0 });
    expect(sonuc.program.genel.self).toEqual({ deger: 5, sayi: 1 });
    // Ekip: yalnız 360'ın hazır değerleri.
    const kuzey = sonuc.ekipler.find((e) => e.ekip === "Kuzey")!;
    expect(kuzey.yetkinlikler[0].turler.toplam).toEqual({
      deger: 3.5,
      sayi: 2,
    });
    expect(kuzey.genel.toplam).toEqual({ deger: 3.9, sayi: 2 });
    expect(JSON.stringify(veri.programEkipSonuclari)).not.toMatch(/a0000000-/);
  });

  it("istemciye ekip × tür birikimi ve ekip içi katılımcı toplamı gitmez", async () => {
    const { veri } = await veriOku({ ham: HAM_PUANLI });
    const json = JSON.stringify(veri);
    // Birikim biçimi ({ toplam, sayi }) ve ekip blokları hiçbir yerde yok.
    expect(json).not.toMatch(/"toplam":\{"toplam"/);
    expect(json).not.toMatch(/"sayi":\d+,"toplam"|"toplam":\d+(\.\d+)?,"sayi"/);
    for (const anahtar of [
      "sonucBloklari",
      "ekipOrtalamalari",
      "ekipGenelOrtalamasi",
    ]) {
      expect(json).not.toContain(`"${anahtar}"`);
    }
    // Ekipte türe göre değer yok: Kuzey'in öz puanı (Ali 5) ekip satırına
    // ve genel satıra çıkmaz.
    const kuzey = d1Sonucu(veri).ekipler.find((e) => e.ekip === "Kuzey")!;
    for (const tur of ["self", "teammate", "mentor", "program_team"] as const) {
      expect(kuzey.genel[tur]).toEqual({ deger: null, sayi: 0 });
      expect(kuzey.yetkinlikler[0].turler[tur]).toEqual({
        deger: null,
        sayi: 0,
      });
    }
  });

  it("kişi düzeyi izni olmayan da toplu sonuçları görür", async () => {
    const { veri } = await veriOku({
      ham: HAM_PUANLI,
      izinler: { ...TUM_IZINLER, kisiOkur: false },
    });
    expect(
      d1Sonucu(veri).program.yetkinlikler.find((y) => y.id === "1")!.turler
        .toplam,
    ).toEqual({ deger: 3.5, sayi: 2 });
  });
});

describe("envanter ilerlemesi (E5-T05)", () => {
  const HAM_ENVANTER = {
    satirlar: [
      {
        participant_id: ALI,
        section: "Öz yönetim",
        iteration_id: 7,
        baseline_score: 2,
        end_score: 3,
        inventory_gap: 1,
        baseline_result_status: "published",
        end_result_status: "published",
      },
      // Pasif kişi gösterilmez.
      {
        participant_id: PASIF,
        section: "Öz yönetim",
        iteration_id: 7,
        baseline_score: 2,
        end_score: 4,
        inventory_gap: 2,
        baseline_result_status: "published",
        end_result_status: "published",
      },
      // Hatalı satır (kimlik yok) atlanır.
      { participant_id: null, section: "Öz yönetim", iteration_id: 7 },
    ],
    iterasyonlar: [{ id: 7, ad: "Proje 1", baslangic: "2026-11-01" }],
    sprintIterasyonlari: [{ sprintId: "5", iterasyonId: 7 }],
  };
  const HAM_SPRINTLI: HamVeri = {
    ...HAM,
    sonuclar: [
      sonuc({
        participant_id: ALI,
        sprint_id: 5,
        competency_id: "c1",
        team_name: "Kuzey",
      }),
    ],
  };

  async function envanterOku(
    envanter: () => Promise<typeof HAM_ENVANTER>,
    izinler: Izinler = TUM_IZINLER,
  ) {
    const b = bagimliliklar({ ham: HAM_SPRINTLI, izinler });
    const sonuc = await degerlendirmeyiOku({
      ...b.girdi,
      envanter,
      oturum: DIREKTOR,
    });
    if (sonuc.durum !== 200) throw new Error(`beklenmeyen ${sonuc.durum}`);
    return sonuc.veri.envanter;
  }

  it("katılımcı adı, iterasyondaki ekibi ve bölüm adıyla gelir (E5-T11)", async () => {
    const envanter = await envanterOku(async () => HAM_ENVANTER);
    expect(envanter).not.toBe("hata");
    if (envanter === null || envanter === "hata") return;
    expect(envanter.iterasyonlar[0].katilimcilar).toEqual([
      {
        kisiId: ALI,
        ad: "Ali Kaya",
        ekip: "Kuzey",
        bolum: "Öz yönetim",
        baslangic: 2,
        bitis: 3,
        fark: 1,
        beklenen: null,
      },
    ]);
    expect(envanter.iterasyonlar[0].program[0]).toMatchObject({
      ortalama: 1,
      katilimciSayisi: 1,
      yon: "artis",
    });
  });

  it("okunamazsa yalnız envanter bölümü hata; ekran açılır", async () => {
    const envanter = await envanterOku(async () => {
      throw new Error("okunamadı");
    });
    expect(envanter).toBe("hata");
  });

  it("kişi düzeyi izni yoksa envanter okunmaz", async () => {
    let okundu = false;
    const envanter = await envanterOku(
      async () => {
        okundu = true;
        return HAM_ENVANTER;
      },
      { ...TUM_IZINLER, kisiOkur: false },
    );
    expect(envanter).toBeNull();
    expect(okundu).toBe(false);
  });
});

describe("Performans 4 · 360 okumaları", () => {
  it("envanter okuması görünümleri beklemeden başlar", async () => {
    const b = bagimliliklar();
    let okumaBitti = false;
    let envanterOkumaBitmedenBasladi = false;
    const sonuc = await degerlendirmeyiOku({
      ...b.girdi,
      oturum: DIREKTOR,
      async oku() {
        await new Promise((r) => setTimeout(r, 5));
        okumaBitti = true;
        return b.girdi.oku();
      },
      async envanter() {
        envanterOkumaBitmedenBasladi = !okumaBitti;
        return { satirlar: null, iterasyonlar: [], sprintIterasyonlari: [] };
      },
    });
    expect(sonuc.durum).toBe(200);
    expect(envanterOkumaBitmedenBasladi).toBe(true);
  });

  it("envanter hata verirse yalnız envanter bölümü etkilenir", async () => {
    const b = bagimliliklar();
    const sonuc = await degerlendirmeyiOku({
      ...b.girdi,
      oturum: DIREKTOR,
      envanter: async () => {
        throw new Error("envanter okunamadı");
      },
    });
    expect(sonuc.durum).toBe(200);
  });
});
