import type { OkunanUyari } from "@/lib/uyari-kayit";

/**
 * Ekip detayındaki uyarılar (E7-T05): ekibin kendi açık uyarıları ve
 * üyelerinin açık uyarı sayısı. Üyelerin uyarıları listelenmez, kişi adı
 * görünmez; sayıya tıklanınca Uyarılar ekranı bu ekibin katılımcı
 * uyarılarıyla açılır.
 */
export function ekipUyarilari(
  acik: readonly OkunanUyari[],
  ekipId: number,
): { ekibin: OkunanUyari[]; katilimciSayisi: number; uyarilarAdresi: string } {
  const ekip = String(ekipId);
  return {
    ekibin: acik.filter((u) => u.konu.tur === "ekip" && u.konu.id === ekip),
    katilimciSayisi: acik.filter(
      (u) => u.konu.tur === "katilimci" && u.ekipRef === ekip,
    ).length,
    // Uyarılar ekranının süzme alanları (E7-T04: ekip, konu).
    uyarilarAdresi: `/uyarilar?${new URLSearchParams({ ekip, konu: "katilimci" })}`,
  };
}
