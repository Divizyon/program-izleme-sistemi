// E8-T11 (IZL-US8.3.2) · Ayrıntı ekranlarında kişi verisi kuralları, 360 tarafı.
//
// Koşul 2: değerlendirici kimliği ve puanı yalnız "kim kime" listesinde
//   (Direktörlük) bulunur; ekip, program, kişi puanı, metin, karşılaştırma ve
//   envanter bölümlerine ve diğer rollerin yanıtına girmez.
// Koşul 3: akran eşiğinin altındaki katılımcının akran puanı, genel puanı ve
//   buna bağlı değerleri boştur; program ve ekip ortalamasına girmez.
//
// Kim kime'nin görünürlüğü ve "Akran sayısı yetersiz" metni E5-T03'ün kabul
// edilmiş kararıdır; E8-T11 doğrulama işidir ve ekranı değiştirmez. O iki
// davranış yalnızca `E5_KARARI` bloğunda yazılıdır; farklı bir PO kararı
// gelirse yalnız o blok değişir.
import { describe, expect, it } from "vitest";

import {
  degerlendirmeyiOku,
  type HamVeri,
  type Izinler,
  type Kisi,
  type OkumaGirdisi,
} from "@/lib/degerlendirme-360/okuma";

const D1 = "d0000000-0000-4000-8000-000000000001";
const ALI = "a0000000-0000-4000-8000-0000000000a1"; // eşik altı (1 akran)
const BUSE = "a0000000-0000-4000-8000-0000000000b2"; // eşik üstü (3 akran)
const DENIZ = "a0000000-0000-4000-8000-0000000000d3"; // yalnız değerlendiren
const ELIF = "a0000000-0000-4000-8000-0000000000e4"; // yalnız değerlendiren
const FARUK = "a0000000-0000-4000-8000-0000000000f5"; // yalnız değerlendiren
const Y1 = "c0000000-0000-4000-8000-000000000001";

const KISILER = new Map<string, Kisi>([
  [ALI, { ad: "Ali Kaya", aktif: true }],
  [BUSE, { ad: "Buse Öztürk", aktif: true }],
  [DENIZ, { ad: "Deniz Değerlendiren", aktif: true }],
  [ELIF, { ad: "Elif Değerlendiren", aktif: true }],
  [FARUK, { ad: "Faruk Değerlendiren", aktif: true }],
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
    competency_id: Y1,
    competency_name: "İletişim",
    indicator: "score",
    level_label: null,
    level_rank: null,
    source_updated_at: "2026-12-05T10:00:00Z",
    ...ek,
  };
}

const iliski = (rater: string, ratee: string, tur: string, puan: number) => ({
  period_id: D1,
  period_source: "system",
  rater_id: rater,
  ratee_id: ratee,
  rater_type: tur,
  average_score: puan,
  competency_scores: [{ competency_id: Y1, score: puan, answer_count: 2 }],
});

const HAM: HamVeri = {
  sonuclar: [
    sonuc({ competency_score: null, team_competency_score: 3.5 }),
    sonuc({ indicator: "level", level_label: "Güçlü", level_rank: 3 }),
    // Ali: akran puanı boş (eşik altı), öz ve mentor dolu.
    sonuc({
      participant_id: ALI,
      self_score: 4,
      teammate_score: null,
      mentor_score: 3,
      overall_score: null,
    }),
    // Buse: üç akran, akran puanı dolu.
    sonuc({
      participant_id: BUSE,
      self_score: 3,
      teammate_score: 4.2,
      mentor_score: 4,
      overall_score: 3.9,
    }),
  ],
  iliskiler: [
    iliski(DENIZ, ALI, "teammate", 2.5),
    iliski(ELIF, BUSE, "teammate", 4.5),
    iliski(FARUK, BUSE, "teammate", 4.1),
    iliski(DENIZ, BUSE, "teammate", 4),
    iliski(ALI, ALI, "self", 4),
  ],
  seviyeler: [
    { period_id: D1, level_label: "Gelişmeli", level_rank: 1 },
    { period_id: D1, level_label: "Güçlü", level_rank: 3 },
  ],
  turler: [
    {
      period_id: D1,
      participant_id: ALI,
      competency_id: Y1,
      rater_type: "teammate",
      score: null,
    },
    {
      period_id: D1,
      participant_id: ALI,
      competency_id: Y1,
      rater_type: "self",
      score: 4,
    },
  ],
  metinler: [
    {
      period_id: D1,
      ratee_id: ALI,
      rater_type: "teammate",
      competency_id: Y1,
      question_body: "Soru",
      text_answer: "AKRAN-METNI-ALI",
      peer_hidden: true,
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
  donemler: [
    {
      period_id: D1,
      team_name: "Kuzey",
      sprint_average_score: 3.9,
      scored_count: 1,
    },
  ],
};

const TUM_IZINLER: Izinler = {
  sonucOkur: true,
  kisiOkur: true,
  iliskiOkur: true,
};

async function hamOku(
  oturum: OkumaGirdisi["oturum"],
  izinler: Izinler = TUM_IZINLER,
) {
  return degerlendirmeyiOku({
    oturum,
    async oku() {
      return HAM;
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
      return izinler;
    },
    async eslesmeyenleriYaz() {},
    async acikEslesmeyenler() {
      return [];
    },
    async eslesenleriIsaretle() {},
    async logYaz() {},
    erisimDeposu: { async ekleHepsi() {} },
    simdi: () => new Date("2026-12-06T12:00:00Z"),
  });
}

async function oku(
  oturum: OkumaGirdisi["oturum"],
  izinler: Izinler = TUM_IZINLER,
) {
  const sonuc = await hamOku(oturum, izinler);
  if (sonuc.durum !== 200) throw new Error(`beklenmeyen ${sonuc.durum}`);
  return sonuc.veri;
}

const DIREKTOR = { kullaniciId: "u-direktor", rol: "direktor" as const };
const DEGERLENDIRENLER = [DENIZ, ELIF, FARUK];
const DEGERLENDIREN_ADLARI = [
  "Deniz Değerlendiren",
  "Elif Değerlendiren",
  "Faruk Değerlendiren",
];

describe("Koşul 2 · değerlendirici kimliği ve puanı yalnız kim kime listesinde", () => {
  it("yalnız değerlendiren olan kişinin kimliği ve adı, kim kime dışında hiçbir bölümde yok", async () => {
    const { iliskiler, ...gerisi } = await oku(DIREKTOR);
    // Önkoşul: kim kime listesi dolu ve değerlendirenleri taşıyor.
    expect(iliskiler?.map((i) => i.degerlendiren)).toEqual(
      expect.arrayContaining(DEGERLENDIREN_ADLARI),
    );
    const json = JSON.stringify(gerisi);
    for (const id of DEGERLENDIRENLER) expect(json).not.toContain(id);
    for (const ad of DEGERLENDIREN_ADLARI) expect(json).not.toContain(ad);
  });

  it("ekip ve program sonuçlarında değerlendirici anahtarı yok", async () => {
    const veri = await oku(DIREKTOR);
    const json = JSON.stringify([
      veri.programEkipSonuclari,
      veri.karsilastirma,
      veri.seviyeKarsilastirmasi,
      veri.envanter,
    ]);
    expect(json).not.toMatch(/rater|degerlendiren|iliski/i);
  });

  it("dönem bölümlerinde (kişi puanı, rol seviyesi, öz fark, metin) değerlendiren kimliği taşıyan alan yok", async () => {
    const veri = await oku(DIREKTOR);
    const json = JSON.stringify(veri.donemler);
    expect(json).not.toMatch(/rater_id|"degerlendiren"|"degerlendirenId"/);
    // Metin satırı değerlendirenin adını değil yalnız rolünü taşır (E5-T03 m.12).
    for (const donem of veri.donemler) {
      for (const metin of donem.metinler) {
        expect(Object.keys(metin)).not.toContain("degerlendiren");
      }
    }
  });

  it("Direktörlük dışında hiçbir rol 360 verisi almaz; ilişki izni olmayan Direktörde kim kime yok", async () => {
    // Tanınan tek rol direktor (lib/yetki.ts ROLLER): rolü olmayan 403 alır,
    // yanıtta veri alanı bulunmaz.
    const rolsuz = await hamOku({ kullaniciId: "u", rol: null });
    expect(rolsuz).toEqual({ durum: 403 });
    const izinsiz = await oku(DIREKTOR, { ...TUM_IZINLER, iliskiOkur: false });
    expect(izinsiz.iliskiler).toBeNull();
  });

  it("kişi düzeyi izni olmayan Direktör: kişi bölümleri boş, ekip sonuçları dolu", async () => {
    const veri = await oku(DIREKTOR, { ...TUM_IZINLER, kisiOkur: false });
    const [d1] = veri.donemler;
    expect(d1.kisiPuanlari).toEqual([]);
    expect(d1.rolSeviyeleri).toEqual([]);
    expect(d1.metinler).toEqual([]);
    expect(veri.karsilastirma).toBeNull();
    // Kim kime ayrı izinle okunur; kişi izni kapalıyken de gelebilir. Bu
    // kilitlenmez, bulgu olarak raporlandı (kisi-verisi-ayrinti-dogrulama.md).
    const kalan = JSON.stringify({ ...veri, iliskiler: null });
    expect(kalan).not.toContain("Ali Kaya");
    expect(veri.programEkipSonuclari).toBeDefined();
  });
});

describe("Koşul 3 · eşik altı akran puanı ve ekip ortalaması", () => {
  it("eşik altındaki Ali'de akran, genel puan ve akranı açığa çıkaran değerler boş; öz ve mentor görünür", async () => {
    const veri = await oku(DIREKTOR);
    const [d1] = veri.donemler;
    const ali = d1.kisiPuanlari.find((k) => k.katilimci === "Ali Kaya")!;
    expect(ali.puanlar.self_score).toBe(4);
    expect(ali.puanlar.mentor_score).toBe(3);
    expect(ali.puanlar.teammate_score).toBeNull();
    expect(ali.puanlar.overall_score).toBeNull();
    // Akranı açığa çıkarabilecek fark: eşik altında diğerlerinin ortalaması da yok.
    for (const fark of d1.ozFarklari) {
      expect(fark.gizli).toBe(true);
      expect(fark.etiket).toBeNull();
      expect(fark.fark).toBeNull();
    }
  });

  it("eşiği geçen Buse'nin akran puanı görünür (eşik herkesi gizlemez)", async () => {
    const veri = await oku(DIREKTOR);
    const buse = veri.donemler[0].kisiPuanlari.find(
      (k) => k.katilimci === "Buse Öztürk",
    )!;
    expect(buse.puanlar.teammate_score).toBe(4.2);
    expect(buse.puanlar.overall_score).toBe(3.9);
  });

  it("eşik altı kişinin genel puanı program ortalamasına girmez", async () => {
    const veri = await oku(DIREKTOR);
    const sec = veri.donemSecenekleri.find((s) => s.donemIdleri.includes(D1))!;
    const program = veri.programEkipSonuclari[sec.anahtar].program;
    // Ali'nin genel puanı boş: genel toplamda yalnız Buse (3,9).
    expect(program.genel.toplam).toEqual({ deger: 3.9, sayi: 1 });
  });
});

// E5-T03'ün kabul edilmiş kararı (kim kime Direktörlükte, eşiksiz; eşik altında
// "Akran sayısı yetersiz"). Farklı bir PO kararı gelirse yalnız bu blok değişir.
describe("E5_KARARI · kim kime ve eşik altı metni (E5-T03)", () => {
  it("A: Direktörlük kim kime listesinde değerlendiren adını ve puanını görür; akran eşiği uygulanmaz", async () => {
    const veri = await oku(DIREKTOR);
    const ali = veri.iliskiler?.find(
      (i) => i.degerlendirilen === "Ali Kaya" && i.tur === "Ekip arkadaşı",
    );
    expect(ali).toMatchObject({
      degerlendiren: "Deniz Değerlendiren",
      ortalama: 2.5,
    });
  });

  it("B: eşik altında akran metni boş (ekranda 'Akran sayısı yetersiz'), metin gizli işaretli", async () => {
    const veri = await oku(DIREKTOR);
    const metin = veri.donemler[0].metinler.find(
      (m) => m.rol === "Ekip arkadaşı",
    )!;
    expect(metin.metin).toBeNull();
    expect(JSON.stringify(veri)).not.toContain("AKRAN-METNI-ALI");
  });
});
