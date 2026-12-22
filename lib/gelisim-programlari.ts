// Gelişim programları (Sıla Ergezen, 22 Aralık: Katılımcılar ve Etkinlikler
// ekranlarındaki program filtresi). Ekibin hangi programa ait olduğu
// veritabanında yok; bugünkü bütün program ekipleri Yazılım programı sayılır
// (geçici; PO'ya soruldu); etkinlikler de öyle. Kaynak gelince program
// veriden okunur ve yalnız ekibinProgrami / etkinliginProgrami değişir.

export const GELISIM_PROGRAMLARI = [
  { kod: "yazilim", ad: "Yazılım programı" },
  { kod: "animasyon", ad: "Animasyon programı" },
  { kod: "yeni_medya", ad: "Yeni Medya programı" },
] as const;

export type GelisimProgramiKodu = (typeof GELISIM_PROGRAMLARI)[number]["kod"];

export const VARSAYILAN_GELISIM_PROGRAMI: GelisimProgramiKodu = "yazilim";

/** Ekibin programı; ekipsiz kişi de bugün Yazılım programında sayılır. */
export function ekibinProgrami(ekip: string | null): GelisimProgramiKodu {
  void ekip;
  return VARSAYILAN_GELISIM_PROGRAMI;
}

/**
 * Etkinliğin programı. Etkinliğin programı da veritabanında yok; bugünkü
 * bütün etkinlikler Yazılım programı sayılır (geçici; PO'ya soruldu).
 */
export function etkinliginProgrami(etkinlik: object): GelisimProgramiKodu {
  void etkinlik;
  return VARSAYILAN_GELISIM_PROGRAMI;
}

/** Programın görünen adı. */
export function gelisimProgramiAdi(kod: GelisimProgramiKodu): string {
  return GELISIM_PROGRAMLARI.find((p) => p.kod === kod)?.ad ?? kod;
}
