// Etkinlik türü grupları: ortak.events.kind → ekranda görünen tür, renk.
//
// Tasarımın (Program İzleme navigasyonu, 20 Aralık) dört takvim türü Dijital
// Günlük'ün beş kind koduyla eşlenir. Eşleme ve renkler yalnız burada durur;
// Etkinlikler ve ana sayfa takvimi aynı sabiti okur. Renkler DESIGN_RULES
// grafik token'larından; Tailwind sınıf adları taranabilsin diye düz yazılır.
//
// Açık nokta (PO): tasarımdaki "Değerlendirme" türünün kind karşılığı yok;
// "demo" Sprint'e, "diger" Diğer'e girdi.

export const ETKINLIK_TURU_GRUPLARI = [
  {
    kod: "sprint",
    ad: "Sprint",
    kindler: ["program_gunu", "demo"],
    zemin: "bg-chart-1",
    cizgi: "stroke-chart-1",
  },
  {
    kod: "toplanti",
    ad: "Toplantı",
    kindler: ["toplanti"],
    zemin: "bg-tur-toplanti",
    cizgi: "stroke-tur-toplanti",
  },
  {
    kod: "ders",
    ad: "Ders ve atölye",
    kindler: ["ders"],
    zemin: "bg-tur-ders",
    cizgi: "stroke-tur-ders",
  },
  {
    kod: "diger",
    ad: "Diğer",
    kindler: ["diger"],
    zemin: "bg-tur-diger",
    cizgi: "stroke-tur-diger",
  },
] as const;

export type EtkinlikTuruGrubu = (typeof ETKINLIK_TURU_GRUPLARI)[number];
export type EtkinlikTuruGrupKodu = EtkinlikTuruGrubu["kod"];

/** kind → grup; bilinmeyen ya da boş kind "Diğer"e girer. */
export function etkinlikTuruGrubu(kind: string | null): EtkinlikTuruGrubu {
  const k = kind?.trim().toLowerCase() ?? "";
  return (
    ETKINLIK_TURU_GRUPLARI.find((g) =>
      (g.kindler as readonly string[]).includes(k),
    ) ?? ETKINLIK_TURU_GRUPLARI[3]
  );
}

/** Grup kodundan grubun kendisi (ad, renk). */
export function turGrubuBilgisi(kod: EtkinlikTuruGrupKodu): EtkinlikTuruGrubu {
  return ETKINLIK_TURU_GRUPLARI.find((g) => g.kod === kod)!;
}
