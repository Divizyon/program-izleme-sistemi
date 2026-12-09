import type { SprintAraligi } from "@/lib/aktif-sprint";
import {
  formatDegisim,
  haftalikDegisim,
  karsilastirilanHaftalar,
  YON_IKONLARI,
  type DegisimSonucu,
  type HaftaAraligi,
} from "@/lib/degisim";
import {
  bireyselEtkinlikDevami,
  formatOran,
  type Etkinlik,
  type EtkinlikKaydi,
  type Gun,
} from "@/lib/devam";

// Katılımcı devam listesi · T-21.1 (US-21)
//
// Seçilen ekipler ya da tüm program için her katılımcının adı, rolü ve ekibi ile
// Katıldığı Etkinlik, Devamsız Olduğu Etkinlik ve Devam Oranı. Hesap etkinlik
// bazındadır (PO, 6 Aralık 2026; T-20.0): katılım Dijital Günlük'ten gelir ve
// her katılımcı için yalnızca programa başladığı tarihten sonraki gerçekleşmiş
// etkinlikler sayılır (lib/devam.ts · bireyselEtkinlikDevami).
//
//   Katıldığı + Devamsız = sayılan etkinlik (Kayıt eksik etkinlikler sayılmaz)
//   Pasif katılımcılar ve hiçbir katılımcıyla eşleşmemiş kayıtlar listede yok.
//
//   Haftalık değişim (T-31.1): son biten haftanın (Pzt–Paz, Türkiye saati)
//   bireysel oranı − ondan önceki haftanınki, puan olarak (lib/degisim.ts,
//   T-31.0; ekip özetiyle aynı kural). Haftanın oranı o haftanın etkinlikleriyle
//   aynı bireysel hesaptan bulunur. Seçili tarih aralığından bağımsızdır: iki
//   hafta her zaman bugüne göre belirlenir.

/** Listede gösterilecek katılımcı (Ortak Veri). */
export interface ListeKatilimcisi {
  id: string;
  /** Ad ve soyad. */
  ad: string;
  /** Katılımcının programdaki rolü, ör. "Üye". */
  rol: string;
  /** Bağlı olduğu ekip; ekibi yoksa null. */
  ekip: string | null;
  /** Programa başladığı gün (ortak.squad_members.joined_on). */
  baslangic: Gun;
  /** Pasif katılımcı listede ve hesaplarda yer almaz (T-20.0). */
  aktif: boolean;
}

export interface ListeGirdisi {
  katilimcilar: readonly ListeKatilimcisi[];
  /** Programın günleri (ortak takvim); tarih seçicinin sınırı buradan. */
  programGunleri: readonly Gun[];
  /** Katılım alınan etkinlikler (Günlük). */
  etkinlikler: readonly Etkinlik[];
  kayitlar: readonly EtkinlikKaydi[];
  /** Hesabın yapıldığı gün (Türkiye saati). */
  bugun: Gun;
  /** Programın ortak sprintleri (ortak.sprints); Aktif Sprint kısayolu için (T-37.1). */
  sprintler: readonly SprintAraligi[];
}

/**
 * Listenin veri okuma sonucu. Durumlar ekranda ayrı görünür:
 *   - tamam: Ortak Veri ve Günlük katılımı okundu.
 *   - gorunum_yok: Günlük görünümü yok; katılımcılar listelenir, oranlar "—"
 *     (ekip özetiyle aynı).
 *   - program_yok: bugünkü program yok; boş durum mesajı (hata değil).
 *   - yetkisiz: katılım okuma izni yok; erişim mesajı.
 *   - hata: okuma hatası; "okunamadı" (hata sunucu log'una yazılır).
 */
export type ListeVerisi =
  | { durum: "tamam" | "gorunum_yok"; girdi: ListeGirdisi }
  | { durum: "program_yok" | "yetkisiz" | "hata" };

export interface ListeSatiri {
  id: string;
  ad: string;
  rol: string;
  ekip: string | null;
  /** Katıldı + Online. */
  katildigiEtkinlik: number;
  /** Katılmadı + Mazeretli (kaydı olmayan, senkronu olan etkinlikler dahil). */
  devamsizEtkinlik: number;
  kayitEksikEtkinlik: number;
  /** Katıldığı + Devamsız: oranın paydası. */
  sayilanEtkinlik: number;
  /** 0–100; sayılan etkinlik yoksa null. */
  oran: number | null;
  /** Ekranda gösterilen oran: "%77,8" ya da "—". */
  oranMetni: string;
  /** Son biten hafta − önceki hafta; oranlardan biri yoksa null. */
  degisim: DegisimSonucu | null;
  /** Ekranda: "−6 puan, düşüş" ya da "—". */
  degisimMetni: string;
  /** "▲", "▼", "■"; değişim yoksa null. */
  degisimIkonu: string | null;
}

const siralama = new Intl.Collator("tr", { sensitivity: "base" });

function ekibeGore(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return 1; // ekibi olmayanlar sonda
  if (b === null) return -1;
  return siralama.compare(a, b);
}

/** Katılımcının verilen haftadaki oranı (o haftanın etkinlikleriyle). */
function haftaOrani(
  k: ListeKatilimcisi,
  girdi: ListeGirdisi,
  etkinlikler: readonly Etkinlik[],
  hafta: HaftaAraligi,
): number | null {
  return bireyselEtkinlikDevami(k.id, k.baslangic, {
    ...girdi,
    etkinlikler: etkinlikler.filter(
      (e) => hafta.baslangic <= e.gun && e.gun <= hafta.bitis,
    ),
  }).oran;
}

/**
 * Listenin satırları. ekipler boşsa tüm program; değilse yalnızca seçili
 * ekipler (ortak filtre, T-35.0/T-35.1). Ekibi olmayan katılımcı yalnızca tüm
 * programda görünür. Satırlar ekibe, sonra ada göre (Türkçe alfabe) sıralanır.
 *
 * haftalikEtkinlikler: haftalık değişimin hesaplandığı etkinlikler. Seçili
 * tarih aralığıyla süzülmemiş liste verilir; verilmezse girdi.etkinlikler.
 */
export function katilimciListesi(
  girdi: ListeGirdisi,
  ekipler: readonly string[],
  haftalikEtkinlikler: readonly Etkinlik[] = girdi.etkinlikler,
): ListeSatiri[] {
  const haftalar = karsilastirilanHaftalar(girdi.bugun);
  return girdi.katilimcilar
    .filter(
      (k) =>
        k.aktif &&
        (ekipler.length === 0 || (k.ekip !== null && ekipler.includes(k.ekip))),
    )
    .map((k) => {
      const devam = bireyselEtkinlikDevami(k.id, k.baslangic, girdi);
      const degisim = haftalikDegisim(
        haftaOrani(k, girdi, haftalikEtkinlikler, haftalar.mevcut),
        haftaOrani(k, girdi, haftalikEtkinlikler, haftalar.onceki),
      );
      return {
        id: k.id,
        ad: k.ad,
        rol: k.rol,
        ekip: k.ekip,
        katildigiEtkinlik: devam.katildi,
        devamsizEtkinlik: devam.katilmadi,
        kayitEksikEtkinlik: devam.kayitEksik,
        sayilanEtkinlik: devam.payda,
        oran: devam.oran,
        oranMetni: formatOran(devam.oran),
        degisim,
        degisimMetni: formatDegisim(degisim),
        degisimIkonu: degisim ? YON_IKONLARI[degisim.yon] : null,
      };
    })
    .sort((a, b) => ekibeGore(a.ekip, b.ekip) || siralama.compare(a.ad, b.ad));
}

/**
 * Ekip seçicisindeki ekipler: aktif katılımcısı olan ekipler, tekrarsız ve
 * sıralı. Ekibin kendi aktiflik alanı yok (ortak.squads); aktif katılımcısı
 * olmayan ekip listede görünmez (PO kararı, 7 Aralık 2026). Direktörlük
 * bütün aktif ekipleri görür; seçenekler role göre daraltılmaz.
 */
export function ekipSecenekleri(
  katilimcilar: readonly ListeKatilimcisi[],
): string[] {
  const ekipler = new Set<string>();
  for (const k of katilimcilar) {
    if (k.aktif && k.ekip !== null) ekipler.add(k.ekip);
  }
  return [...ekipler].sort(siralama.compare);
}
