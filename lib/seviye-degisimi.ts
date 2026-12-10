// Sprintler arası seviye ve puan değişimi · T-3.4 (US-3; AC-03.5, 03.15)
//
// T-3.3'ün okumasının (features/degerlendirme-360/okuma.ts, pizle_360_v1 ve
// pizle_360_seviye_v1) üstünde saf fonksiyon. Kural belgesi:
// docs/kurallar/seviye-puan-degisimi.md. PO kararı: Sıla Ergezen, 10 Aralık
// 01:26 (8 Aralık 22:05 kararının yerine geçer).
//
//   - Direktör herhangi iki sprint seçer; varsayılan son iki (ardışık) sprint.
//     Hangisinin önce geldiği sprintin başlangıç tarihine göre belirlenir.
//   - Yalnızca yetkinlik, değerlendirme türü, kaynak, rol ve yetkinlik tanımı
//     aynı olan sonuçlar karşılaştırılır (karşılaştırma anahtarı).
//   - Seviye geçişi ("A → B") ve yönü (gelişim / aynı / gerileme) 360'ın
//     seviye sırasından (pizle_360_seviye_v1.level_rank) gelir. İki sprintte
//     seviye listesi farklıysa geçiş dönmez; "karşılaştırılamaz" bilgisi ve
//     yalnızca puan değişimi döner (seviyeListesiAyniMi).
//   - Puanlar yeniden hesaplanmaz: iki sprintin değeri yan yana ve farkı.
//     Başlangıç Envanteri–sprint farkı burada hesaplanmaz, 360'tan gelir.
//   - Seçilen sprintte sonucu olmayan ya da değeri boş gelen (ör. akran
//     eşiğinin altında kalan) sonuçta o sprintin değeri boş döner; o zaman
//     karşılaştırma da yoktur.

/** Bir sprintin 360 sonucu (T-3.3 okumasından). */
export interface SeviyeSonucu {
  sprintId: string;
  katilimciId: string;
  yetkinlik: string;
  /** Değerlendirme türü (ör. yetkinlik, teknik). */
  tur: string;
  /** Dönem kaynağı (deg360.period_source). */
  kaynak: string;
  /** Değerlendirici rolü (ör. self, teammate, mentor, program_team). */
  rol: string;
  /** Yetkinlik tanımının kimliği ya da sürümü. */
  tanim: string;
  /** Seviye etiketi; 360 vermezse (ör. akran eşiği altında) null. */
  seviye: string | null;
  /** 360 vermezse null. */
  puan: number | null;
}

/** pizle_360_seviye_v1'in bir satırı. */
export interface SeviyeTanimi {
  etiket: string;
  /** 1 = en düşük. */
  sira: number;
}

export interface KarsilastirilanSprint {
  id: string;
  ad: string;
  /** "YYYY-AA-GG"; sırayı belirler. */
  baslangic: string;
}

export type SeviyeYonu = "gelisim" | "ayni" | "gerileme";

export const SEVIYE_YONU_METNI: Record<SeviyeYonu, string> = {
  gelisim: "gelişim",
  ayni: "aynı",
  gerileme: "gerileme",
};

export const KARSILASTIRILAMAZ_METNI =
  "Seviye listesi değiştiği için karşılaştırılamaz";

export type SeviyeDegisimi =
  | { durum: "gecis"; metin: string; yon: SeviyeYonu }
  | { durum: "karsilastirilamaz"; metin: typeof KARSILASTIRILAMAZ_METNI }
  /** Sprintlerden birinde seviye yok. */
  | { durum: "yok" };

export interface PuanDegisimi {
  ilk: number | null;
  son: number | null;
  /** son − ilk; iki değer de varsa. Yuvarlanmaz, 360'ın değerinden. */
  fark: number | null;
}

export interface Karsilastirma {
  katilimciId: string;
  yetkinlik: string;
  tur: string;
  kaynak: string;
  rol: string;
  tanim: string;
  ilkSeviye: string | null;
  sonSeviye: string | null;
  seviye: SeviyeDegisimi;
  puan: PuanDegisimi;
}

export interface DegisimSonucu {
  ilk: KarsilastirilanSprint;
  son: KarsilastirilanSprint;
  seviyeListesiAyni: boolean;
  karsilastirmalar: Karsilastirma[];
}

/** İki seviye listesi aynı mı: aynı etiketler aynı sıralarla. */
export function seviyeListesiAyniMi(
  a: readonly SeviyeTanimi[],
  b: readonly SeviyeTanimi[],
): boolean {
  const anahtar = (l: readonly SeviyeTanimi[]) =>
    [...new Set(l.map((s) => `${s.sira}\u0000${s.etiket}`))]
      .sort()
      .join("\u0001");
  return a.length > 0 && anahtar(a) === anahtar(b);
}

/** Varsayılan karşılaştırma: başlamış son iki sprint; ikiden azsa null. */
export function varsayilanSprintler(
  sprintler: readonly KarsilastirilanSprint[],
  bugun: string,
): [KarsilastirilanSprint, KarsilastirilanSprint] | null {
  const baslamis = sprintSirala(sprintler.filter((s) => s.baslangic <= bugun));
  if (baslamis.length < 2) return null;
  return [baslamis[baslamis.length - 2], baslamis[baslamis.length - 1]];
}

function sprintSirala(
  s: readonly KarsilastirilanSprint[],
): KarsilastirilanSprint[] {
  return [...s].sort(
    (a, b) =>
      a.baslangic.localeCompare(b.baslangic) || a.id.localeCompare(b.id),
  );
}

function karsilastirmaAnahtari(s: SeviyeSonucu): string {
  return [s.katilimciId, s.yetkinlik, s.tur, s.kaynak, s.rol, s.tanim].join(
    "\u0000",
  );
}

const tr = (a: string, b: string) => a.localeCompare(b, "tr");

/**
 * Seçilen iki sprintin seviye ve puan değişimi. Sprintler hangi sırayla
 * verilirse verilsin önce başlayan "ilk" sayılır.
 */
export function seviyePuanDegisimi(girdi: {
  sprintler: readonly [KarsilastirilanSprint, KarsilastirilanSprint];
  sonuclar: readonly SeviyeSonucu[];
  /** Sprint kimliği → o sprintin seviye listesi. */
  seviyeListeleri: ReadonlyMap<string, readonly SeviyeTanimi[]>;
}): DegisimSonucu {
  const [ilk, son] = sprintSirala(girdi.sprintler);
  const ilkListe = girdi.seviyeListeleri.get(ilk.id) ?? [];
  const sonListe = girdi.seviyeListeleri.get(son.id) ?? [];
  const ayni = seviyeListesiAyniMi(ilkListe, sonListe);
  const siralar = new Map(ilkListe.map((s) => [s.etiket, s.sira]));
  // Seviye listesi gelmemiş sprintte seviye karşılaştırması yok (liste
  // değişmiş sayılmaz; 360 bekleniyor).
  const listeVar = ilkListe.length > 0 && sonListe.length > 0;

  const ciftler = new Map<
    string,
    { ornek: SeviyeSonucu; ilk?: SeviyeSonucu; son?: SeviyeSonucu }
  >();
  for (const s of girdi.sonuclar) {
    if (s.sprintId !== ilk.id && s.sprintId !== son.id) continue;
    const k = karsilastirmaAnahtari(s);
    const cift = ciftler.get(k) ?? { ornek: s };
    if (s.sprintId === ilk.id) cift.ilk = s;
    else cift.son = s;
    ciftler.set(k, cift);
  }

  const karsilastirmalar = [...ciftler.values()].map(
    ({ ornek, ilk: a, son: b }): Karsilastirma => {
      const ilkSeviye = a?.seviye ?? null;
      const sonSeviye = b?.seviye ?? null;
      const ilkPuan = a?.puan ?? null;
      const sonPuan = b?.puan ?? null;
      return {
        katilimciId: ornek.katilimciId,
        yetkinlik: ornek.yetkinlik,
        tur: ornek.tur,
        kaynak: ornek.kaynak,
        rol: ornek.rol,
        tanim: ornek.tanim,
        ilkSeviye,
        sonSeviye,
        seviye: listeVar
          ? seviyeDegisimi(ilkSeviye, sonSeviye, ayni, siralar)
          : { durum: "yok" },
        puan: {
          ilk: ilkPuan,
          son: sonPuan,
          fark:
            ilkPuan !== null && sonPuan !== null
              ? farkHesapla(ilkPuan, sonPuan)
              : null,
        },
      };
    },
  );

  karsilastirmalar.sort(
    (a, b) =>
      tr(a.katilimciId, b.katilimciId) ||
      tr(a.yetkinlik, b.yetkinlik) ||
      tr(a.tur, b.tur) ||
      tr(a.kaynak, b.kaynak) ||
      tr(a.rol, b.rol) ||
      tr(a.tanim, b.tanim),
  );
  return { ilk, son, seviyeListesiAyni: ayni, karsilastirmalar };
}

/** Kayan nokta gürültüsünü atar (4,2 − 3,5 = 0,7); değeri yuvarlamaz. */
function farkHesapla(ilk: number, son: number): number {
  return Math.round((son - ilk) * 1e9) / 1e9;
}

function seviyeDegisimi(
  ilk: string | null,
  son: string | null,
  listeAyni: boolean,
  siralar: ReadonlyMap<string, number>,
): SeviyeDegisimi {
  if (!listeAyni)
    return { durum: "karsilastirilamaz", metin: KARSILASTIRILAMAZ_METNI };
  if (ilk === null || son === null) return { durum: "yok" };
  const a = siralar.get(ilk);
  const b = siralar.get(son);
  if (a === undefined || b === undefined) return { durum: "yok" };
  const yon: SeviyeYonu = b > a ? "gelisim" : b < a ? "gerileme" : "ayni";
  return { durum: "gecis", metin: `${ilk} → ${son}`, yon };
}

/** Ekrandaki puan metni: "3,5 → 4,2 (+0,7)"; değer yoksa "—". */
export function puanDegisimiMetni(p: PuanDegisimi): string {
  const bicim = (d: number | null) =>
    d === null ? "—" : d.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
  const fark =
    p.fark === null
      ? ""
      : ` (${p.fark > 0 ? "+" : p.fark < 0 ? "−" : ""}${bicim(Math.abs(p.fark))})`;
  return `${bicim(p.ilk)} → ${bicim(p.son)}${fark}`;
}
