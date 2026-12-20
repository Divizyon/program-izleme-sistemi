// E8-T11 (IZL-US8.3.2) · Koşul 4 ve Koşul 2'nin kaynak taraması.
//
// Okuma dosyalarının seçtiği kolonlarda Günlük kayıt/talep içeriği, 360 açık
// uçlu cevap ve mentor yorumu alanı olmamalı; dışa aktarma ve rapor kodu
// değerlendirici kimliğine dokunmamalı. Yasak adlar divizyon-veri'deki
// görünüm sözleşmelerinden alındı (docs/izleme/pizle_gunluk_v1-sozlesme.md,
// pizle_gunluk_talep_v1-sozlesme.md, pizle_360_metin_v1.md,
// pizle_360_envanter_cevap_degisimi_v1).
//
// Bilinen istisnalar AÇIK_UCLU_ISTISNALARI'nda adıyla yazılı: 360 açık uçlu
// cevapları Direktörlüğe bilerek gösteriliyor: E5-T03 m.12 ve E5-T11'in PO
// kararı (Sıla Aktaş, 17 Aralık; katılımcı düzeyinde, düğmenin arkasında, her
// basış erişim kaydında). Farklı bir karar gelirse yalnız o liste değişir.
import { readFile, readdir } from "node:fs/promises";
import { join, relative, sep } from "node:path";

import { describe, expect, it } from "vitest";

const kok = process.cwd();
const ATLA = new Set(["node_modules", ".next", ".git", ".nodeterm", "e2e"]);

async function dosyalar(klasor = kok): Promise<string[]> {
  const sonuc: string[] = [];
  for (const g of await readdir(klasor, { withFileTypes: true })) {
    if (ATLA.has(g.name)) continue;
    const yol = join(klasor, g.name);
    if (g.isDirectory()) sonuc.push(...(await dosyalar(yol)));
    else if (/\.tsx?$/.test(g.name) && !/\.test\.tsx?$/.test(g.name))
      sonuc.push(relative(kok, yol).split(sep).join("/"));
  }
  return sonuc;
}

/** Günlük kayıt/talep içeriği, 360 açık uçlu cevap ve mentor yorumu kolonları. */
const YASAK_KOLONLAR = [
  // Günlük kayıt ve talep içeriği
  "title",
  "description",
  "body",
  "message",
  "content",
  "entry_text",
  "text",
  "note",
  "notes",
  "request_message",
  "message_body",
  // 360 açık uçlu cevaplar ve yorumlar
  "text_answer",
  "question_body",
  "question_text",
  "baseline_answers",
  "end_answers",
  "comment",
  "comments",
  "mentor_comment",
  "mentor_comments",
];

/**
 * E5 kararlarıyla bilinen istisnalar: dosya → kolon. `title` ortak.events'in
 * etkinlik adıdır (Günlük içeriği değil).
 */
const AÇIK_UCLU_ISTISNALARI: Record<string, string[]> = {
  // E5-T03 m.12 ve T-3.3: yalnız Direktörlük, pizle_360_metin_v1 (A2'de
  // features/degerlendirme-360/depo.ts'ten taşındı).
  "lib/supabase/degerlendirme-360-deposu.ts": ["text_answer", "question_body"],
  "features/degerlendirme-360/depo.ts": [
    // E5-T11: pizle_360_envanter_cevap_degisimi_v1 (açık uçlu envanter cevabı).
    "question_text",
    "baseline_answers",
    "end_answers",
  ],
};
// Başka anlamı olan kolonlar: `title` ortak.events'in etkinlik adı;
// `description` izleme.alerts'in kendi uyarı metni (Günlük içeriği değil).
const ETKINLIK_ADI: Record<string, string[]> = {
  "features/katilimci-detayi/veri.ts": ["title"],
  "features/etkinlikler/veri.ts": ["title"],
  // Gelecek etkinlikler takvime ortak.events'ten (20 Aralık QA).
  "lib/etkinlik-verisi-oku.ts": ["title"],
  "lib/supabase/uyari-deposu.ts": ["description"],
};

/** Çift tırnaklı bir kolon listesi gibi görünen dizgeler ve `.select("x")`. */
function kolonListeleri(metin: string): string[][] {
  const sonuc: string[][] = [];
  for (const m of metin.matchAll(/"([a-z_]+(?:,\s*[a-z_]+)+,?\s?)"/g))
    sonuc.push(
      m[1]
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
    );
  for (const m of metin.matchAll(/\.select\(\s*"([a-z_]+)"/g))
    sonuc.push([m[1]]);
  return sonuc;
}

const OKUMA_DOSYASI = (d: string) =>
  /^features\/.+\/(depo|veri|[a-z-]*-veri|talep-veri|gosterge-verisi|sprint-verisi)\.ts$/.test(
    d,
  ) ||
  /^lib\/.+-oku\.ts$/.test(d) ||
  /^lib\/supabase\/.+-deposu\.ts$/.test(d) ||
  /^lib\/[a-z-]*okuma\.ts$/.test(d) ||
  /^features\/degerlendirme-360\/(ekip-uyeleri|okuma|ek-gorunumler)\.ts$/.test(
    d,
  );

describe("Koşul 4 · okuma kolonlarında içerik alanı yok", () => {
  it("okuma dosyalarının seçtiği kolonlar yasak içerik alanı taşımaz (istisnalar adıyla yazılı)", async () => {
    const ihlaller: string[] = [];
    let incelenen = 0;
    for (const d of (await dosyalar()).filter(OKUMA_DOSYASI)) {
      const listeler = kolonListeleri(await readFile(join(kok, d), "utf8"));
      incelenen += listeler.length;
      const izinli = new Set([
        ...(AÇIK_UCLU_ISTISNALARI[d] ?? []),
        ...(ETKINLIK_ADI[d] ?? []),
      ]);
      for (const kolon of listeler.flat())
        if (YASAK_KOLONLAR.includes(kolon) && !izinli.has(kolon))
          ihlaller.push(`${d}: ${kolon}`);
    }
    // Tarama gerçekten kolon listesi buldu (boş taramayla geçmesin).
    expect(incelenen).toBeGreaterThan(50);
    expect(ihlaller).toEqual([]);
  });

  it("açık uçlu istisnalar bugün de gerçekten var (liste eskimesin)", async () => {
    for (const [d, kolonlar] of Object.entries(AÇIK_UCLU_ISTISNALARI)) {
      const metin = await readFile(join(kok, d), "utf8");
      for (const k of kolonlar) expect(metin).toContain(k);
    }
  });

  it("Günlük görünümlerinden okunan kolonlar sözleşmedeki içeriksiz alanlardan ibaret", async () => {
    const beklenen: Record<string, string[]> = {
      "lib/supabase/gunluk-aktiflik-deposu.ts": [
        "user_id",
        "entry_day",
        "created_at",
        "deleted_at",
      ],
    };
    for (const [d, kolonlar] of Object.entries(beklenen)) {
      const metin = await readFile(join(kok, d), "utf8");
      expect(metin).toContain(`.select("${kolonlar.join(", ")}")`);
    }
    const talep = await readFile(
      join(kok, "lib/gunluk-talep-okuma.ts"),
      "utf8",
    );
    expect(talep).toContain(
      '"request_id, type_code, created_at, status, first_reply_at"',
    );
    const yanit = await readFile(
      join(kok, "lib/gunluk-talep-yanit.ts"),
      "utf8",
    );
    expect(yanit).toContain(
      '"event_id, request_id, from_status, to_status, changed_at"',
    );
  });
});

describe("Koşul 2 · değerlendirici kimliği dışa aktarma ve rapor kodunda yok", () => {
  const DEGERLENDIREN = /rater_id|ratee_id|competency_scores|pizle_360_iliski/;
  const KONTROL = [
    /^features\/degerlendirme-360\/(disa-aktarma|DisaAktarmaDugmeleri|donem-sonuclari|karsilastirma-girdisi)\.tsx?$/,
    /^features\/raporlar\//,
    /^lib\/rapor-dosyasi-uret.*\.ts$/,
    /^features\/(etkinlikler|katilimci-detayi|katilim-listesi|ekip-ozeti|gunluk-aktiflik|plan-ozeti|urun-hedefi|program-ilerlemesi)\//,
    /^app\/(raporlar|etkinlikler|katilim|program|api)\//,
  ];

  it("dışa aktarma, rapor, etkinlik ve katılım kodu kim kime kaynağına dokunmaz", async () => {
    const hedefler = (await dosyalar()).filter((d) =>
      KONTROL.some((k) => k.test(d)),
    );
    expect(hedefler.length).toBeGreaterThan(20);
    const ihlaller: string[] = [];
    for (const d of hedefler) {
      if (DEGERLENDIREN.test(await readFile(join(kok, d), "utf8")))
        ihlaller.push(d);
    }
    expect(ihlaller).toEqual([]);
  });

  it("kim kime kaynağı (pizle_360_iliski_v1) 360 özelliğinin dışında hiçbir dosyada geçmez", async () => {
    const okuyanlar: string[] = [];
    for (const d of await dosyalar()) {
      // 360 okumasının çekirdeği lib/degerlendirme-360/'da (#277, A1);
      // depo lib/supabase/degerlendirme-360-deposu.ts'te (A2).
      if (
        d.startsWith("features/degerlendirme-360/") ||
        d.startsWith("lib/degerlendirme-360/") ||
        d === "lib/supabase/degerlendirme-360-deposu.ts"
      )
        continue;
      if (/pizle_360_iliski_v1/.test(await readFile(join(kok, d), "utf8")))
        okuyanlar.push(d);
    }
    expect(okuyanlar).toEqual([]);
  });
});
