import type { Gun } from "@/lib/devam";

// Ana sayfa (deneme/ui-ux) kartlarının küçük metin yardımcıları. Yeni iş
// kuralı yok: yalnızca var olan değerlerin ekrandaki yazımı.

const GUN_MS = 24 * 60 * 60 * 1000;

function utc(gun: Gun): number {
  const [y, a, g] = gun.split("-").map(Number);
  return Date.UTC(y, a - 1, g);
}

/**
 * Sprintin bitişine göre bugünün yazımı: "bugün bitiyor", "3 gün kaldı",
 * "bitti" ya da başlamamışsa "başlamadı". Günler Türkiye günü ("YYYY-AA-GG").
 */
export function sprintKalanMetni(
  sprint: { baslangic: Gun; bitis: Gun },
  bugun: Gun,
): string {
  if (bugun < sprint.baslangic) return "başlamadı";
  if (bugun > sprint.bitis) return "bitti";
  const kalan = Math.round((utc(sprint.bitis) - utc(bugun)) / GUN_MS);
  return kalan === 0 ? "bugün bitiyor" : `${kalan} gün kaldı`;
}

/**
 * Sprintin geçen gün payı (0–1), yalnızca rozetteki çubuğun dolumu için:
 * başlamadıysa 0, bittiyse 1; aradaki gün başlangıçtan bugüne / toplam süre.
 */
export function sprintGecenPayi(
  sprint: { baslangic: Gun; bitis: Gun },
  bugun: Gun,
): number {
  if (bugun < sprint.baslangic) return 0;
  if (bugun >= sprint.bitis) return 1;
  const toplam = utc(sprint.bitis) - utc(sprint.baslangic);
  return toplam <= 0 ? 1 : (utc(bugun) - utc(sprint.baslangic)) / toplam;
}

/** Ekip adının kısaltması: kelimelerin baş harfleri, en çok üç ("Program İzleme" → "PI"). */
export function ekipKisaltmasi(ad: string): string {
  const kelimeler = ad.split(/\s+/).filter(Boolean);
  // Sayıyla başlayan ad sayının kendisiyle kısalır ("360 Değerlendirme" → "360").
  if (/^\d+$/.test(kelimeler[0] ?? "")) return kelimeler[0].slice(0, 3);
  if (kelimeler.length === 1) {
    return kelimeler[0].slice(0, 3).toLocaleUpperCase("tr");
  }
  return kelimeler
    .slice(0, 3)
    .map((k) => k.charAt(0).toLocaleUpperCase("tr"))
    .join("");
}
