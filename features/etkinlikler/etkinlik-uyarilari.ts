import type { OkunanUyari } from "@/lib/uyari-kayit";

/**
 * Etkinlik detayındaki uyarılar (E7-T05): etkinlik kimliği → o etkinliğin
 * açık uyarıları ("Düşük katılımlı etkinlik"). Kapalı türün uyarısı açık
 * listede olmaz (tür kapatılınca veritabanı kapatır).
 */
// shortcut: tüm uyarı kaydı okunup burada süzülüyor; kayıt büyüyüp sayfa yavaşlarsa depoya konu türü süzmesi eklenir.
export function etkinlikUyarilari(
  acik: readonly OkunanUyari[],
): Record<string, OkunanUyari[]> {
  const sonuc: Record<string, OkunanUyari[]> = {};
  for (const u of acik) {
    if (u.konu.tur === "etkinlik") (sonuc[u.konu.id] ??= []).push(u);
  }
  return sonuc;
}
