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
    kenar: "border-chart-1",
  },
  {
    kod: "toplanti",
    ad: "Toplantı",
    kindler: ["toplanti"],
    zemin: "bg-chart-8",
    cizgi: "stroke-chart-8",
    kenar: "border-chart-8",
  },
  {
    kod: "ders",
    ad: "Ders ve atölye",
    kindler: ["ders"],
    zemin: "bg-chart-7",
    cizgi: "stroke-chart-7",
    kenar: "border-chart-7",
  },
  {
    kod: "diger",
    ad: "Diğer",
    kindler: ["diger"],
    zemin: "bg-chart-6",
    cizgi: "stroke-chart-6",
    kenar: "border-chart-6",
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
