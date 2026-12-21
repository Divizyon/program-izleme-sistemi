// Claude Code hook'u: geliştirici Claude ile dal ya da PR açınca ClickUp kartını taşır.
//
// - `git checkout -b` / `git switch -c feature/CU-<id>-...` → kart "in progress"
// - `gh pr create` (dal feature/CU-<id>-...)               → kart "completed", PR linki yorum olarak eklenir
//
// Akışın geri kalanı elle yürür: TL PR'ı incelemeye alınca kartı "in review" yapar; merge edilince
// "accepted", reddedilirse "rejected" olur. Hook bu durumlara dokunmaz.
//
// "completed", geliştiricinin işi bitirip incelemeye sunduğunu gösterir; incelendiği ya da kabul
// edildiği anlamına gelmez. Kabul "accepted"tır.
//
// Kart geliştiricinin kendi ClickUp token'ıyla taşınır. Token yalnızca bu hook'un okuduğu
// ~/.config/divizyon/clickup-token dosyasından alınır; dosya yoksa eski kurulumdaki
// CLICKUP_KISISEL_TOKEN ortam değişkenine bakılır. Geçişi ClickUp
// webhook'u ve saatlik senkron, değiştiren kişi ve zamanla birlikte Program İzleme'ye kaydeder.
// Bu hook Supabase'e yazmaz.
//
// Hook Claude'u hiçbir durumda durdurmaz: her hata kısa bir uyarıya dönüşür ve çıkış kodu 0 olur.
// Kurulum: CONTRIBUTING.md → "Claude Code ile ClickUp otomasyonu".
// Node 26 bu dosyayı derlemeden çalıştırır (type stripping); bu yüzden yalnızca silinebilir TS sözdizimi kullanılır.

import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const CLICKUP_API = "https://api.clickup.com/api/v2";
// Hook en çok 4 istek atar (task oku, liste oku, taşı, yorum ekle): 4 × 5 sn = 20 sn.
// .claude/settings.json'daki hook timeout'u (30 sn) bundan büyük olmalı.
const ISTEK_ZAMAN_ASIMI_MS = 5000;

/**
 * Token dosyası. Ortam değişkeni Claude'un çalıştırdığı her komuta geçer; dosyayı ise yalnızca
 * bu hook okur. Windows'ta %USERPROFILE%\.config\divizyon\clickup-token.
 */
export const TOKEN_DOSYASI = join(
  homedir(),
  ".config",
  "divizyon",
  "clickup-token",
);

export type TokenKaynagi = "dosya" | "env";

/** Token'ı önce dosyadan, yoksa eski kurulumdaki ortam değişkeninden alır. */
export function tokenBul(kaynak: {
  dosya: string | null;
  env: string | undefined;
}): { token: string; kaynak: TokenKaynagi } | null {
  const dosya = kaynak.dosya?.trim();
  if (dosya) return { token: dosya, kaynak: "dosya" };
  const env = kaynak.env?.trim();
  if (env) return { token: env, kaynak: "env" };
  return null;
}

function tokenDosyasiniOku(): string | null {
  try {
    return readFileSync(TOKEN_DOSYASI, "utf8");
  } catch {
    return null;
  }
}

export type Olay = { tur: "dal"; dal: string | null } | { tur: "pr" };

export type ClickUpDurum = {
  status: string;
  orderindex: number | string;
  type?: string;
};

export type HookGirdisi = {
  tool_name?: string;
  cwd?: string;
  tool_input?: { command?: string };
  tool_response?: unknown;
};

/**
 * Her olayın hedef durumu. İlk ad asıl addır; diğerleri program ekiplerinin listelerinde aynı
 * durumun farklı yazılışlarıdır (T-18.1 spike raporu, bölüm 5: Marketplace "complete",
 * 360° "complated").
 */
const HEDEF: Record<Olay["tur"], readonly [string, ...string[]]> = {
  dal: ["in progress"],
  pr: ["completed", "complete", "complated"],
};

/** Bash komutunun dal açma ya da PR açma olup olmadığını bulur. */
export function komutOlayi(komut: string): Olay | null {
  const dal = komut.match(
    /\bgit\s+(?:checkout\s+-b|switch\s+(?:-c|--create))\s+(?:--?\S+\s+)*([^\s;&|]+)/,
  );
  if (dal) return { tur: "dal", dal: dal[1] ?? null };
  if (/\bgh\s+pr\s+create\b/.test(komut)) return { tur: "pr" };
  return null;
}

/** `feature/CU-<id>-kisa-ad` dalından ClickUp task kimliğini çıkarır. */
export function daldanTaskKimligi(dal: string): string | null {
  const m = dal.match(/^feature\/CU-([a-z0-9]+)(?:-|$)/i);
  return m ? m[1].toLowerCase() : null;
}

/**
 * Durum adlarını karşılaştırmak için sadeleştirir. ClickUp'taki adlarda büyük harf, noktasız ı ve
 * görünmeyen birleşik karakterler var (ör. "pendi̇ng" içindeki U+0307, "backlog lıst").
 */
export function durumAdiSade(ad: string): string {
  return ad
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/ı/g, "i")
    .replace(/İ/g, "i")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Listenin durumları arasından hedef durumu bulur. Birden çok ad verilirse sırayla denenir.
 * Hiçbiri yoksa null döner ve kart taşınmaz.
 */
export function hedefDurumuBul(
  durumlar: ClickUpDurum[],
  hedef: string | readonly string[],
): ClickUpDurum | null {
  for (const ad of typeof hedef === "string" ? [hedef] : hedef) {
    const aranan = durumAdiSade(ad);
    const bulunan = durumlar.find((d) => durumAdiSade(d.status) === aranan);
    if (bulunan) return bulunan;
  }
  return null;
}

/**
 * Kart yalnızca ileri taşınır: completed ya da in review'daki kart, dal yeniden açılınca
 * in progress'e dönmez. done / closed tipindeki karta hiç dokunulmaz.
 */
export function ileriMi(mevcut: ClickUpDurum, hedef: ClickUpDurum): boolean {
  if (mevcut.type === "closed" || mevcut.type === "done") return false;
  return Number(hedef.orderindex) > Number(mevcut.orderindex);
}

/** `gh pr create` çıktısındaki PR adresini bulur; yoksa komut başarısız sayılır. */
export function prAdresi(yanit: unknown): string | null {
  const metin =
    typeof yanit === "string"
      ? yanit
      : yanit && typeof yanit === "object" && "stdout" in yanit
        ? String((yanit as { stdout: unknown }).stdout ?? "")
        : "";
  const m = metin.match(/https:\/\/github\.com\/[^\s]+\/pull\/\d+/);
  return m ? m[0] : null;
}

type Cikti = {
  systemMessage?: string;
  hookSpecificOutput?: {
    hookEventName: "PostToolUse";
    additionalContext: string;
  };
};

function bildir(mesaj: string, claudeIcin?: string): Cikti {
  const cikti: Cikti = { systemMessage: `ClickUp: ${mesaj}` };
  if (claudeIcin)
    cikti.hookSpecificOutput = {
      hookEventName: "PostToolUse",
      additionalContext: claudeIcin,
    };
  return cikti;
}

export type Istek = (
  token: string,
  yol: string,
  init?: { method: string; body: unknown },
) => Promise<unknown>;

const clickup: Istek = async (token, yol, init) => {
  const yanit = await fetch(`${CLICKUP_API}${yol}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: token, "Content-Type": "application/json" },
    body: init ? JSON.stringify(init.body) : undefined,
    signal: AbortSignal.timeout(ISTEK_ZAMAN_ASIMI_MS),
  });
  if (!yanit.ok)
    throw new Error(`${init?.method ?? "GET"} ${yol} → HTTP ${yanit.status}`);
  return yanit.json();
};

function gecerliDal(cwd: string): string | null {
  try {
    return execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], {
      cwd,
      encoding: "utf8",
      timeout: 3000,
    }).trim();
  } catch {
    return null;
  }
}

/** Hook'un asıl işi. Dışarıya bağımlılıklar parametre olarak gelir; testler bunları değiştirir. */
export async function calistir(
  girdi: HookGirdisi,
  ortam: {
    token: string | undefined;
    /** "env" ise kullanıcıya token'ı dosyaya taşıması hatırlatılır. */
    tokenKaynagi?: TokenKaynagi;
    dalOku: (cwd: string) => string | null;
    istek: Istek;
  },
): Promise<Cikti | null> {
  if (girdi.tool_name !== "Bash") return null;
  const olay = komutOlayi(girdi.tool_input?.command ?? "");
  if (!olay) return null;

  const cwd = girdi.cwd ?? process.cwd();
  const dal = ortam.dalOku(cwd);
  // Komut başarısız olduysa dal değişmemiştir; o zaman hiçbir şey yapılmaz.
  if (!dal || (olay.tur === "dal" && olay.dal && olay.dal !== dal)) return null;
  const taskId = daldanTaskKimligi(dal);
  if (!taskId) return null;

  const pr = olay.tur === "pr" ? prAdresi(girdi.tool_response) : null;
  if (olay.tur === "pr" && !pr) return null;

  if (!ortam.token) {
    return bildir(
      `ClickUp token'ı bulunamadı (${TOKEN_DOSYASI}); CU-${taskId} kartını elle "${HEDEF[olay.tur][0]}" yap. Kurulum: CONTRIBUTING.md.`,
    );
  }

  try {
    const task = (await ortam.istek(ortam.token, `/task/${taskId}`)) as {
      name: string;
      status: ClickUpDurum;
      list: { id: string };
    };
    const liste = (await ortam.istek(ortam.token, `/list/${task.list.id}`)) as {
      statuses: ClickUpDurum[];
    };
    const hedef = hedefDurumuBul(liste.statuses, HEDEF[olay.tur]);
    if (!hedef)
      return bildir(
        `"${task.name}" listesinde "${HEDEF[olay.tur][0]}" durumu yok; kart taşınmadı.`,
      );

    let mesaj: string;
    if (ileriMi(task.status, hedef)) {
      await ortam.istek(ortam.token, `/task/${taskId}`, {
        method: "PUT",
        body: { status: hedef.status },
      });
      mesaj = `"${task.name}" → ${hedef.status}`;
    } else {
      mesaj = `"${task.name}" zaten "${task.status.status}"; kart taşınmadı.`;
    }
    if (pr) {
      await ortam.istek(ortam.token, `/task/${taskId}/comment`, {
        method: "POST",
        body: { comment_text: `PR açıldı: ${pr}`, notify_all: false },
      });
      mesaj += " · PR linki yorum olarak eklendi";
    }
    const hatirlatma =
      ortam.tokenKaynagi === "env"
        ? ` · Token ortam değişkeninden okundu; ${TOKEN_DOSYASI} dosyasına taşı (CONTRIBUTING.md).`
        : "";
    return bildir(
      mesaj + hatirlatma,
      `ClickUp kartı CU-${taskId} hook tarafından güncellendi (${mesaj}). Kartı elle taşımana gerek yok.`,
    );
  } catch (hata) {
    const neden = hata instanceof Error ? hata.message : String(hata);
    return bildir(
      `CU-${taskId} kartı güncellenemedi (${neden}); gerekirse elle taşı.`,
    );
  }
}

async function stdinOku(): Promise<string> {
  const parcalar: Buffer[] = [];
  for await (const p of process.stdin) parcalar.push(p as Buffer);
  return Buffer.concat(parcalar).toString("utf8");
}

async function ana() {
  try {
    const girdi = JSON.parse(await stdinOku()) as HookGirdisi;
    const bulunan = tokenBul({
      dosya: tokenDosyasiniOku(),
      env: process.env.CLICKUP_KISISEL_TOKEN,
    });
    const cikti = await calistir(girdi, {
      token: bulunan?.token,
      tokenKaynagi: bulunan?.kaynak,
      dalOku: gecerliDal,
      istek: clickup,
    });
    if (cikti) process.stdout.write(JSON.stringify(cikti));
  } catch {
    // Hook hiçbir koşulda Claude'u durdurmaz.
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
