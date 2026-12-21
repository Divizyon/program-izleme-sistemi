// Tasarım kuralları denetimi (T-0.13). DESIGN_RULES.md'nin (2.0, 16 Aralık 2026) koda
// dökülebilen kurallarını arar.
//
// İki yoldan çalışır:
// - Claude Code hook'u (.claude/settings.json, PostToolUse · Edit|Write|MultiEdit): Claude bir
//   ekran dosyasını değiştirince dosya denetlenir. Hata varsa Claude'a "düzelt" geri bildirimi
//   gider (decision: block); yalnız uyarı varsa bilgi olarak eklenir. Temiz dosyada sessizdir.
// - Komut satırı: `npm run check:tasarim` app/, components/ ve features/'ı baştan sona tarar;
//   hata varsa 1 ile çıkar (CI'daki adım). Claude kullanmayanlar ve diğer ajanlar için.
//
// Kapsam: app/, components/, features/ altındaki .ts, .tsx, .jsx, .css dosyaları. Testler ve
// token'ların tanımlandığı app/globals.css hariç.
//
// Bilerek yapılan bir istisna için satırın sonuna ya da bir üst satıra
// `tasarim-kurallari-yoksay: <neden>` yazılır (yorum içinde). Neden boş bırakılmaz.
//
// Hook Claude'u hiçbir durumda bozmaz: kendi hatası olursa sessizce 0 ile çıkar.
// Node 26 bu dosyayı derlemeden çalıştırır (type stripping); yalnızca silinebilir TS sözdizimi.

import { readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { extname, isAbsolute, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

export type Seviye = "hata" | "uyari";

export type Bulgu = {
  satir: number;
  kural: string;
  seviye: Seviye;
  bulunan: string;
  mesaj: string;
};

const KLASORLER = ["app", "components", "features"];
const UZANTILAR = new Set([".ts", ".tsx", ".jsx", ".css"]);
const YOKSAY = "tasarim-kurallari-yoksay:";

/** Dosya bu denetimin kapsamında mı? Yol repo köküne göredir. */
export function kapsamdaMi(goreliYol: string): boolean {
  const yol = goreliYol.split(sep).join("/");
  if (!KLASORLER.some((k) => yol.startsWith(`${k}/`))) return false;
  if (!UZANTILAR.has(extname(yol))) return false;
  if (/\.test\.[jt]sx?$/.test(yol)) return false;
  if (yol === "app/globals.css") return false;
  return true;
}

type SatirKurali = {
  kural: string;
  seviye: Seviye;
  desen: RegExp;
  mesaj: string;
  /** Eşleşmeyi atlamak için (ör. ham renk sayılmayan #135). */
  atla?: (eslesme: RegExpExecArray, satirlar: string[], i: number) => boolean;
};

// Tailwind sınıflarının önünde varyant olabilir (hover:, md:, focus-visible:); bu yüzden
// sınıfın solunda yalnızca harf, rakam ve tire olmaması aranır.
const SOL = String.raw`(?<![\w-])`;
const SAG = String.raw`(?![\w-])`;

const HAZIR_RENKLER =
  "slate|gray|grey|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black";
const RENK_ONEKLERI =
  "bg|text|border|border-[trblxy]|ring|ring-offset|fill|stroke|outline|decoration|divide|from|via|to|shadow|placeholder|caret|accent";

const ORTAK_TANIMLAR: { desen: RegExp; bulunan: string; mesaj: string }[] = [
  {
    desen: /^(?=.*(?<![\w-])bg-secili(?![\w-]))(?=.*(?<![\w-])h-10(?![\w-]))/,
    bulunan: "bg-secili … h-10",
    mesaj:
      "Ana düğme elle yazılmaz: className={DUGME_BIRINCIL} (components/gorunum.ts). Yerleşim sınıfları yanına eklenir.",
  },
  {
    desen:
      /(?<![\w-])kart border border-border bg-card p-5 shadow-card(?![\w-])/,
    bulunan: "kart border … shadow-card",
    mesaj:
      "Kutu elle yazılmaz: className={`${KUTU} …`} (components/gorunum.ts).",
  },
  {
    desen:
      /(?<![\w-])before:w-1(?![\w-]).*before:bg-baslik-cizgi|before:bg-baslik-cizgi.*(?<![\w-])before:w-1(?![\w-])/,
    bulunan: "before:… bg-baslik-cizgi",
    mesaj:
      "Bölüm başlığı elle yazılmaz: className={BOLUM_BASLIGI} (components/gorunum.ts).",
  },
];

export const SATIR_KURALLARI: SatirKurali[] = [
  {
    kural: "ham-renk",
    seviye: "hata",
    desen:
      /(?<![\w&])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g,
    mesaj:
      "Ham renk kodu yazılmaz; DESIGN.md'deki token sınıfını kullan (ör. bg-primary, text-foreground, bg-card).",
    // "#135" gibi yalnız rakamlı 3–4 haneli değerler PR/kart numarasıdır, renk sayılmaz.
    atla: (e) => /^#\d{3,4}$/.test(e[0]),
  },
  {
    kural: "ham-renk",
    seviye: "hata",
    desen: /(?<![\w-])(?:rgba?|hsla?|oklch|oklab|hwb)\(/g,
    mesaj:
      "Renk fonksiyonu yazılmaz; token kullan. Yeni renk gerekiyorsa önce DESIGN_RULES.md §3.3'e işe göre adlı token öner.",
  },
  {
    kural: "keyfi-deger",
    seviye: "hata",
    desen: new RegExp(
      // Sonu ":" ya da "/ad:" ile biten parantez bir varyanttır (ör.
      // group-data-[dar=true]/yan:px-0), değer değil.
      String.raw`${SOL}(?:[a-z0-9-]+:)*(-?[a-z][a-z0-9-]*)-\[([^\]\s]+)\](?!:|\/[\w-]+:)`,
      "g",
    ),
    mesaj:
      "Köşeli parantezli keyfi değer yazılmaz (renk, boyut, boşluk, yazı); token sınıfını kullan (DESIGN.md).",
    // Izgara şablonu bir değer değil yerleşimdir (ör. grid-cols-[max-content_1fr]).
    // Geçişte canlandırılan özelliklerin listesi de değer değildir
    // (ör. transition-[translate,background-color]); süre ve eğri hazır
    // sınıflardan gelir (DESIGN_RULES §7.1).
    atla: (e) =>
      /^(?:grid-cols|grid-rows)$/.test(e[1] ?? "") ||
      (e[1] === "transition" && /^[a-z-]+(?:,[a-z-]+)*$/.test(e[2] ?? "")),
  },
  {
    kural: "hazir-palet",
    seviye: "hata",
    desen: new RegExp(
      String.raw`${SOL}(?:[a-z0-9-]+:)*(?:${RENK_ONEKLERI})-(?:${HAZIR_RENKLER})(?:-\d{2,3})?(?:\/\d+)?${SAG}`,
      "g",
    ),
    mesaj:
      "Tailwind'in hazır renk paleti kullanılmaz; DESIGN.md'deki token'ı kullan (ör. text-foreground, bg-muted, border-border).",
  },
  {
    kural: "kose",
    seviye: "hata",
    desen: new RegExp(
      String.raw`${SOL}(?:[a-z0-9-]+:)*rounded(?:-[trblse]{1,2})?-(?:xl|[2-9]xl)${SAG}`,
      "g",
    ),
    mesaj:
      "Köşe her yerde 7px: köşe yazma (button ve sekmeler globals.css'ten alır) ya da rounded-md yaz. rounded-xl ve üstü yok (DESIGN_RULES 2.0 §7).",
  },
  {
    kural: "kose",
    seviye: "hata",
    desen: new RegExp(
      String.raw`${SOL}((?:[a-z0-9-]+:)*)rounded(?:-[trblse]{1,2})?-full${SAG}`,
      "g",
    ),
    mesaj:
      "Tam yuvarlak köşe yalnız durum noktası, madde işareti ve avatarda; düğme, girdi, rozet ve kutu 7px (rounded-md ya da köşe yazma) (DESIGN_RULES 2.0 §7).",
    // before:/after: ile çizilen madde işareti ve küçük nokta (size-1 … size-3)
    // tam yuvarlak olabilir.
    atla: (e, satirlar, i) =>
      /(?:^|:)(?:before|after):$/.test(`:${e[1] ?? ""}`) ||
      /(?<![\w-])size-(?:0\.5|1|1\.5|2|2\.5|3)(?![\w-])/.test(
        satirlar[i] ?? "",
      ),
  },
  {
    kural: "buz-tonu",
    seviye: "hata",
    desen: new RegExp(
      String.raw`${SOL}(?:[a-z0-9-/]+:)*(?:bg|fill|stroke|border|ring)-buz\/\d+${SAG}`,
      "g",
    ),
    mesaj:
      "Buz Mavisi'nin saydam tonu elle yazılmaz; işe göre adlı token'ı kullan: üzerine gelme bg-uzerine / fill-uzerine, açık mavi etiket bg-etiket-zemin (DESIGN_RULES 2.0 §3.3).",
  },
  {
    kural: "hareket-azaltma",
    seviye: "hata",
    desen: new RegExp(
      String.raw`${SOL}((?:[a-z0-9-]+:)*)animate-(?!none${SAG})[a-z][a-z0-9-]*${SAG}`,
      "g",
    ),
    mesaj:
      "Animasyon hareketi azaltma tercihine uyar: motion-safe:animate-* yaz (DESIGN_RULES §7.1).",
    atla: (e) => /(?:^|:)motion-safe:/.test(`:${e[1] ?? ""}`),
  },
  {
    kural: "odak-halkasi",
    seviye: "hata",
    desen: new RegExp(
      String.raw`${SOL}(?:[a-z0-9-]+:)*(?:outline-none|outline-hidden|outline-0|ring-0)${SAG}`,
      "g",
    ),
    mesaj:
      "Odak halkası kaldırılmaz; globals.css'teki halkayı olduğu gibi bırak (DESIGN_RULES §9).",
  },
  {
    kural: "dark-varyanti",
    seviye: "hata",
    desen: new RegExp(String.raw`${SOL}dark:[a-z-]+`, "g"),
    mesaj:
      "Mod için bileşende ayrı sınıf yazılmaz; token'ın değeri Gece'de kendiliğinden değişir (DESIGN.md).",
  },
  {
    kural: "yazi-boyutu",
    seviye: "hata",
    desen: new RegExp(
      String.raw`${SOL}(?:[a-z0-9-]+:)*text-(?:xs|sm|base|lg|xl|[2-9]xl)${SAG}`,
      "g",
    ),
    mesaj:
      "Tailwind'in hazır yazı boyutları kullanılmaz; text-label (12), text-body-sm (13), text-body-md (14), text-heading-sm/md/lg, text-display kullan (DESIGN_RULES §6).",
  },
  {
    kural: "yazi-rengi",
    seviye: "hata",
    desen: new RegExp(
      String.raw`${SOL}(?:[a-z0-9-]+:)*text-(?:primary|brand|btn|accent|chart-[1-8])${SAG}`,
      "g",
    ),
    mesaj:
      "Marka, buton, accent ve grafik serisi renkleri yazı rengi olmaz; yazı text-foreground ya da text-muted-foreground. Link: text-foreground underline decoration-primary (DESIGN_RULES §3.2, §4).",
  },
  {
    kural: "yazi-tipi",
    seviye: "hata",
    desen: new RegExp(String.raw`${SOL}(?:[a-z0-9-]+:)*font-serif${SAG}`, "g"),
    mesaj:
      "Başlıkta font-heading (Montserrat), gövdede varsayılan Open Sans; başka yazı tipi yok (DESIGN_RULES §6).",
  },
  {
    kural: "durum-rengi-yazi",
    seviye: "uyari",
    desen: new RegExp(
      String.raw`${SOL}(?:[a-z0-9-]+:)*text-(?:success|warning|destructive|danger)${SAG}`,
      "g",
    ),
    mesaj:
      "Durum rengi yalnızca ikonda kullanılır; yazıda değil. Yazıysa text-foreground + nokta-* ya da bg-*-subtle kullan (DESIGN_RULES §4). İkondaysa sorun yok.",
    // İkon rengi eşlemesi (ör. const IKON = { success: "text-success" }) doğru kullanımdır:
    // satırda ya da üstündeki beş satırda "ikon" geçiyorsa uyarı verilmez.
    atla: (_e, satirlar, i) =>
      satirlar.slice(Math.max(0, i - 5), i + 1).some((s) => /ikon/i.test(s)),
  },
  {
    kural: "satir-ici-stil",
    seviye: "uyari",
    desen:
      /style=\{\{[^}]*\b(?:color|background|backgroundColor|fontSize|fontFamily|fontWeight|borderRadius|padding|margin|boxShadow|border)\s*:/g,
    mesaj:
      "Satır içi stilde görsel değer var; token sınıfı kullan. Hesaplanan değerler (ör. çubuk genişliği yüzdesi) dışında satır içi stil yazılmaz.",
  },
];

function yorumSatiriMi(satir: string): boolean {
  const s = satir.trim();
  return s.startsWith("//") || s.startsWith("*") || s.startsWith("/*");
}

function yoksayildiMi(satirlar: string[], i: number): boolean {
  return (
    satirlar[i]?.includes(YOKSAY) === true ||
    (i > 0 && satirlar[i - 1]?.includes(YOKSAY) === true)
  );
}

function satirNo(metin: string, indeks: number): number {
  let n = 1;
  for (let i = 0; i < indeks; i++) if (metin.charCodeAt(i) === 10) n++;
  return n;
}

/** Dosya metnini denetler. Saf fonksiyon: dosya okumaz, yazmaz. */
export function denetle(metin: string, goreliYol = ""): Bulgu[] {
  const bulgular: Bulgu[] = [];
  const satirlar = metin.split("\n");
  const css = goreliYol.endsWith(".css");

  satirlar.forEach((satir, i) => {
    if (yorumSatiriMi(satir) || yoksayildiMi(satirlar, i)) return;
    for (const k of SATIR_KURALLARI) {
      // CSS dosyasında yalnız ham renk aranır; sınıf kuralları JSX içindir.
      if (css && k.kural !== "ham-renk") continue;
      k.desen.lastIndex = 0;
      let e: RegExpExecArray | null;
      while ((e = k.desen.exec(satir)) !== null) {
        if (k.atla?.(e, satirlar, i)) continue;
        bulgular.push({
          satir: i + 1,
          kural: k.kural,
          seviye: k.seviye,
          bulunan: e[0],
          mesaj: k.mesaj,
        });
      }
    }
  });

  if (!css) {
    // İkon buton (size-9) aria-label'sız olmaz (DESIGN_RULES §8, §9).
    const buton = /<button\b(?:[^>]|=>)*?>/g;
    let e: RegExpExecArray | null;
    while ((e = buton.exec(metin)) !== null) {
      const etiket = e[0];
      if (!/(?<![\w-])size-9(?![\w-])/.test(etiket)) continue;
      if (/aria-label(?:ledby)?=/.test(etiket)) continue;
      const satir = satirNo(metin, e.index);
      if (yoksayildiMi(satirlar, satir - 1)) continue;
      bulgular.push({
        satir,
        kural: "ikon-buton-etiketi",
        seviye: "uyari",
        bulunan: "<button … size-9>",
        mesaj: "İkon butonda aria-label zorunlu (DESIGN_RULES §9).",
      });
    }

    // Ortak tanımlar elle yazılmaz (DESIGN_RULES 2.0 §12): ana düğme, kutu ve
    // bölüm başlığı components/gorunum.ts'ten gelir. Tanım dosyası hariç.
    if (!/components\/gorunum\.ts$/.test(goreliYol.split(sep).join("/"))) {
      ORTAK_TANIMLAR.forEach((o) => {
        for (const e of metin.matchAll(/(["'`])([^"'`]*)\1/g)) {
          if (!o.desen.test(e[2] ?? "")) continue;
          const satir = satirNo(metin, e.index ?? 0);
          if (yoksayildiMi(satirlar, satir - 1)) continue;
          bulgular.push({
            satir,
            kural: "ortak-tanim",
            seviye: "uyari",
            bulunan: o.bulunan,
            mesaj: o.mesaj,
          });
        }
      });
    }
  }

  return bulgular.sort((a, b) => a.satir - b.satir);
}

/** Bulguları okunur bir listeye çevirir. */
export function bicimle(goreliYol: string, bulgular: Bulgu[]): string {
  return bulgular
    .map(
      (b) =>
        `- ${goreliYol}:${b.satir} [${b.kural}] \`${b.bulunan}\`: ${b.mesaj}`,
    )
    .join("\n");
}

type HookGirdisi = {
  cwd?: string;
  tool_name?: string;
  tool_input?: { file_path?: string };
};

export type HookCiktisi =
  | { decision: "block"; reason: string }
  | {
      hookSpecificOutput: {
        hookEventName: "PostToolUse";
        additionalContext: string;
      };
    };

/** Hook girdisinden çıktıyı üretir; dosya okuma dışarıdan verilir (test için). */
export function hookCalistir(
  girdi: HookGirdisi,
  kok: string,
  dosyaOku: (yol: string) => string,
): HookCiktisi | null {
  const yol = girdi.tool_input?.file_path;
  if (!yol) return null;
  const tam = isAbsolute(yol) ? yol : join(girdi.cwd ?? kok, yol);
  const goreli = relative(kok, tam);
  if (goreli.startsWith("..") || !kapsamdaMi(goreli)) return null;

  const bulgular = denetle(dosyaOku(tam), goreli);
  const hatalar = bulgular.filter((b) => b.seviye === "hata");
  const uyarilar = bulgular.filter((b) => b.seviye === "uyari");

  if (hatalar.length > 0) {
    const ek =
      uyarilar.length > 0
        ? `\n\nAyrıca bak (uyarı):\n${bicimle(goreli, uyarilar)}`
        : "";
    return {
      decision: "block",
      reason:
        `Tasarım kuralları (DESIGN_RULES.md) denetimi ${goreli} dosyasında ${hatalar.length} ihlal buldu. ` +
        `Bunları token'larla düzelt (karşılıklar DESIGN.md'de); bilerek yapılan bir istisnaysa satıra nedenle birlikte "${YOKSAY} <neden>" yorumu ekle ve kullanıcıya söyle.\n` +
        bicimle(goreli, hatalar) +
        ek,
    };
  }
  if (uyarilar.length > 0) {
    return {
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext:
          `Tasarım kuralları denetimi ${goreli} için uyarı verdi; geçerliyse düzelt:\n` +
          bicimle(goreli, uyarilar),
      },
    };
  }
  return null;
}

function dosyalariTopla(kok: string, klasor: string, cikti: string[]): void {
  let girdiler: string[];
  try {
    girdiler = readdirSync(join(kok, klasor));
  } catch {
    return;
  }
  for (const ad of girdiler) {
    const goreli = join(klasor, ad);
    if (statSync(join(kok, goreli)).isDirectory()) {
      dosyalariTopla(kok, goreli, cikti);
    } else if (kapsamdaMi(goreli)) {
      cikti.push(goreli);
    }
  }
}

/** `npm run check:tasarim`: bütün kapsamı tarar, hata varsa 1 döner. */
export function hepsiniDenetle(kok: string): number {
  const dosyalar: string[] = [];
  for (const k of KLASORLER) dosyalariTopla(kok, k, dosyalar);
  let hata = 0;
  let uyari = 0;
  for (const d of dosyalar.sort()) {
    const bulgular = denetle(readFileSync(join(kok, d), "utf8"), d);
    if (bulgular.length === 0) continue;
    hata += bulgular.filter((b) => b.seviye === "hata").length;
    uyari += bulgular.filter((b) => b.seviye === "uyari").length;
    console.log(
      bicimle(
        d,
        bulgular.map((b) => ({
          ...b,
          kural: b.seviye === "hata" ? b.kural : `uyarı · ${b.kural}`,
        })),
      ),
    );
  }
  console.log(
    `\nTasarım kuralları: ${dosyalar.length} dosya, ${hata} hata, ${uyari} uyarı.`,
  );
  return hata > 0 ? 1 : 0;
}

async function stdinOku(): Promise<string> {
  const parcalar: Buffer[] = [];
  for await (const p of process.stdin) parcalar.push(p as Buffer);
  return Buffer.concat(parcalar).toString("utf8");
}

async function ana() {
  const kok = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
  if (process.argv.includes("--hepsi")) {
    process.exit(hepsiniDenetle(kok));
  }
  try {
    const girdi = JSON.parse(await stdinOku()) as HookGirdisi;
    const cikti = hookCalistir(girdi, kok, (y) => readFileSync(y, "utf8"));
    if (cikti) process.stdout.write(JSON.stringify(cikti));
  } catch {
    // Hook hiçbir koşulda Claude'u bozmaz.
  }
  process.exit(0);
}

function dogrudanCalistirildi(): boolean {
  if (!process.argv[1]) return false;
  try {
    return (
      realpathSync(process.argv[1]) ===
      realpathSync(fileURLToPath(import.meta.url))
    );
  } catch {
    return false;
  }
}

if (dogrudanCalistirildi()) void ana();
