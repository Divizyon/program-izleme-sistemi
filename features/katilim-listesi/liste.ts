import {
  formatDegisim,
  haftalikDegisim,
  karsilastirilanHaftalar,
  YON_IKONLARI,
  type DegisimSonucu,
  type HaftaAraligi,
} from "@/lib/degisim";
import {
  ekipMentorlari,
  kritikEtiketleri,
  type KritikEtiketi,
  type MentorUyeligi,
} from "@/lib/kritik-devamsizlik";
import {
  bireyselEtkinlikDevami,
  formatOran,
  type Etkinlik,
  type EtkinlikKaydi,
  type Gun,
} from "@/lib/devam";
import { durumSiniflandir, type Durum } from "@/lib/durum";
import { VARSAYILAN_KRITIK_ESIK } from "@/lib/kritik-esik";
import type { OrtakSprint } from "@/lib/sprint-devam";
import type { DevamSayilari } from "@/lib/devam-sayilari";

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
//
//   Kritik devamsızlık (T-27.1, US-27): her satırda dönem devam oranına göre
//   durum (Kritik / Sınırda / Normal, T-26.0) ile "Kritik Devamsızlık" ve
//   "Kayıt eksik" etiketleri ve ekibin mentorları. Dönem oranı programa
//   başladığı günden bugüne, seçili tarih aralığından bağımsızdır; etiket bu
//   oran eşiğin altındaysa konur (PO kararı, 9 Aralık). Kural
//   lib/kritik-devamsizlik.ts'te (kritikEtiketleri, ekipMentorlari).

/** Listede gösterilecek katılımcı (Ortak Veri). */
export interface ListeKatilimcisi {
  id: string;
  /** Ad ve soyad. */
  ad: string;
  /** Katılımcının programdaki rolü, ör. "Üye". */
  rol: string;
  /** Bağlı olduğu ekip; ekibi yoksa null. */
  ekip: string | null;
  /** Ekibin kimliği (ortak.squads.id); mentoru bulmak için. Yoksa mentor yok. */
  ekipId?: string | null;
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
  /** Devam sayıları divizyon-veri'den (lib/devam-sayilari.ts); varsa kayitlar kullanılmaz. */
  sayilar?: DevamSayilari;
  /** Hesabın yapıldığı gün (Türkiye saati). */
  bugun: Gun;
  /** Ekiplerin mentor üyelikleri (T-27.1); verilmezse mentor sütunu boş. */
  mentorlar?: readonly MentorUyeligi[];
  /** Kritik eşik (T-25.1); verilmezse varsayılan eşik. */
  esik?: number;
  /** Programın başlamış sprintleri (ortak.sprints, 196); yoksa sprint verisi yok. */
  sprintler?: readonly OrtakSprint[];
  /** Kullanıcı kimliği → imzalı fotoğraf adresi (196); yoksa baş harfler. */
  fotograflar?: Readonly<Record<string, string>>;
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
  /**
   * Dönem devam oranına göre durum (T-26.0): programa başladığı günden
   * bugüne, seçili tarih aralığından bağımsız. Oran yoksa null.
   */
  durum: Durum | null;
  /** Kritik Devamsızlık önce, Kayıt eksik sonra (T-27.1); dönem oranından. */
  etiketler: KritikEtiketi[];
  /** Ekipte bugün mentor olanların adları, alfabetik (T-27.1). */
  mentorlar: string[];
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
 * haftalikEtkinlikler: haftalık değişimin ve dönem oranının (durum, Kritik
 * etiketi) hesaplandığı etkinlikler. Seçili tarih aralığıyla süzülmemiş liste
 * verilir; verilmezse girdi.etkinlikler.
 */
export function katilimciListesi(
  girdi: ListeGirdisi,
  ekipler: readonly string[],
  haftalikEtkinlikler: readonly Etkinlik[] = girdi.etkinlikler,
): ListeSatiri[] {
  const haftalar = karsilastirilanHaftalar(girdi.bugun);
  const esik = girdi.esik ?? VARSAYILAN_KRITIK_ESIK;
  return girdi.katilimcilar
    .filter(
      (k) =>
        k.aktif &&
        (ekipler.length === 0 || (k.ekip !== null && ekipler.includes(k.ekip))),
    )
    .map((k) => {
      const devam = bireyselEtkinlikDevami(k.id, k.baslangic, girdi);
      const donem = bireyselEtkinlikDevami(k.id, k.baslangic, {
        ...girdi,
        etkinlikler: haftalikEtkinlikler,
      });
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
        durum: durumSiniflandir(donem.oran, esik),
        etiketler: kritikEtiketleri(
          { oran: donem.oran, kayitEksik: donem.kayitEksik },
          esik,
        ),
        mentorlar: ekipMentorlari(
          girdi.mentorlar ?? [],
          k.ekipId ?? null,
          girdi.bugun,
        ),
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
