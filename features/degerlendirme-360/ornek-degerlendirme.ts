import type {
  Degerlendirme360Verisi,
  IliskiGorunumu,
  DonemGorunumu,
  KisiPuanSatiri,
  SeviyeSatiri,
} from "@/lib/degerlendirme-360/okuma";
import type {
  OzFarkiSatiri,
  RolSeviyeSatiri,
} from "@/lib/degerlendirme-360/ek-gorunumler";
import {
  donemSonuclari,
  sonucBloklariniKur,
  type DonemGirdisi,
  type SonucGirdisi,
  type TurGirdisi,
} from "@/lib/degerlendirme-360/donem-sonuclari";
import {
  donemSecenekleri,
  sonYayimlanan,
} from "@/lib/degerlendirme-360/donem-secimi";
import {
  ornekEkipler,
  yuzdelik,
  type OrnekProgram,
} from "@/lib/ornek-program-verisi";

import { GIZLI_GUC, KOR_NOKTA } from "./sonuc-sayfalari";

// ÖRNEK VERİ · Animasyon ve Yeni Medya değerlendirme sayfaları (23 Ara)
//
// İki programın 360° değerlendirmesi henüz yok; menüdeki dört sayfa (Sıla
// Ergezen, 23 Ara) gelene kadar örnek veriyle dolar. Ekipler ve kişi sayıları
// lib/ornek-program-verisi.ts'ten (Animasyon 50, Yeni Medya 60); adlar,
// puanlar ve seviyeler uydurmadır, kimseye ait değildir. Hiçbir yere yazılmaz.
// Ekranda örnek olduğu yazmaz (PO kararı, 22 Aralık). Gerçek veri gelince bu
// dosya ve kullanıldığı yer silinir.

const ADLAR = [
  "Ada",
  "Arda",
  "Asya",
  "Baran",
  "Beren",
  "Can",
  "Defne",
  "Deniz",
  "Ece",
  "Efe",
  "Elif",
  "Emir",
  "Eylül",
  "Kaan",
  "Kerem",
  "Lara",
  "Mert",
  "Naz",
  "Ozan",
  "Selin",
  "Sena",
  "Taylan",
  "Umut",
  "Yağmur",
  "Zeynep",
] as const;
const SOYADLAR = [
  "Karaosmanoğlu",
  "Uzunhasanoğlu",
  "Çelebioğulları",
  "Kocabıyıkoğlu",
  "Hacıabdullahoğlu",
  "Yazıcıoğlu",
  "Kahramanoğulları",
  "Taşdelenoğlu",
  "Bayraktaroğlu",
  "Akkoyunlu",
  "Karamustafaoğlu",
  "Demirkapı",
  "Gündoğdu",
  "Şahinkaya",
  "Yıldırımlar",
  "Erdemoğlu",
  "Sarıkamışlı",
  "Kuyumcuoğlu",
  "Altınsoy",
  "Ilıcakoğlu",
] as const;

/** Sıradaki kişinin örnek adı; 110 kişiye kadar tekrar etmez. */
function ornekAd(sira: number): string {
  const ad = ADLAR[sira % ADLAR.length];
  const soyad =
    SOYADLAR[(sira + Math.floor(sira / ADLAR.length) * 16) % SOYADLAR.length];
  return `${ad} ${soyad}`;
}

/** Yetkinlikler (Sıla Ergezen, 23 Ara). */
const YETKINLIKLER = [
  "İletişim",
  "Teknik derinlik",
  "Takım çalışması",
  "Sahiplik",
  "Problem çözme",
  "Geri bildirim",
] as const;

/** Seviyeler, en düşükten. */
const SEVIYELER = ["Başlangıç", "Gelişen", "Yetkin", "İleri"] as const;

const TEKNIK_ALANLAR: Record<OrnekProgram, readonly string[]> = {
  animasyon: ["Modelleme", "Animasyon", "Işık ve render", "Kurgu"],
  yeni_medya: ["Senaryo", "Çekim", "Kurgu", "Yayın"],
};

/** Üç değerlendirme dönemi (eskiden yeniye). */
const DONEMLER = [
  { ad: "Ekim değerlendirmesi", bas: "2026-10-01", bit: "2026-10-31" },
  { ad: "Kasım değerlendirmesi", bas: "2026-11-01", bit: "2026-11-30" },
  { ad: "Aralık değerlendirmesi", bas: "2026-12-01", bit: "2026-12-21" },
] as const;

const ROLLER = [
  { kod: "self", ad: "Kendisi" },
  { kod: "teammate", ad: "Ekip arkadaşı" },
  { kod: "mentor", ad: "Mentor" },
] as const;

const bir = (x: number) => Math.round(x * 10) / 10;
const sinirla = (x: number) => Math.min(5, Math.max(1, x));
const ort = (d: readonly number[]) => d.reduce((t, x) => t + x, 0) / d.length;

/** 1–5 arası sabit puan; dönem ilerledikçe biraz artar. */
function puan(anahtar: string, donem: number, kayma = 0): number {
  return bir(
    sinirla(2.3 + (yuzdelik(anahtar) / 100) * 2.2 + donem * 0.2 + kayma),
  );
}

function seviye(p: number): { seviye: string; sira: number } {
  const sira = p < 2.5 ? 1 : p < 3.3 ? 2 : p < 4.1 ? 3 : 4;
  return { seviye: SEVIYELER[sira - 1], sira };
}

/**
 * Programın örnek değerlendirme verisi; her açılışta aynıdır. Kişi düzeyi ve
 * "kim kimi" yetkisi gerçek okumadakiyle aynı kalır (yetkisize gösterilmez).
 */
export function ornekDegerlendirme(
  program: OrnekProgram,
  {
    okunduguAn,
    kisiDuzeyi,
    iliskiGorur,
  }: { okunduguAn: string; kisiDuzeyi: boolean; iliskiGorur: boolean },
): Degerlendirme360Verisi {
  let sira = program === "animasyon" ? 0 : 50;
  const ekipler = ornekEkipler(program).map((e) => ({
    ad: e.ad,
    uyeler: e.uyeler.map((id) => ({ id, ad: ornekAd(sira++) })),
  }));
  const yetkinlikId = (y: (typeof YETKINLIKLER)[number]) =>
    `ornek-yetkinlik-${YETKINLIKLER.indexOf(y) + 1}`;

  const sonucGirdileri: SonucGirdisi[] = [];
  const turGirdileri: TurGirdisi[] = [];
  const donemGirdileri: DonemGirdisi[] = [];
  const iliskiler: IliskiGorunumu[] = [];

  const donemler: DonemGorunumu[] = DONEMLER.map((dt, k) => {
    const donemId = `ornek-${program}-donem-${k + 1}`;
    const kisiSeviyeleri: SeviyeSatiri[] = [];
    const ekipSeviyeleri: SeviyeSatiri[] = [];
    const kisiPuanlari: KisiPuanSatiri[] = [];
    const rolSeviyeleri: RolSeviyeSatiri[] = [];
    const ozFarklari: OzFarkiSatiri[] = [];

    for (const ekip of ekipler) {
      const ekipGenel: number[] = [];
      for (const y of YETKINLIKLER) {
        const puanlar = ekip.uyeler.map((u) => puan(`${u.id}:${y}`, k));
        const ekipPuani = bir(ort(puanlar));
        ekipSeviyeleri.push({
          ekip: ekip.ad,
          katilimciId: null,
          katilimci: null,
          yetkinlik: y,
          ...seviye(ekipPuani),
          puan: null,
          ekipPuani,
        });
        sonucGirdileri.push({
          period_id: donemId,
          team_name: ekip.ad,
          competency_id: yetkinlikId(y),
          competency_name: y,
          indicator: "level",
          team_competency_score: ekipPuani,
        });
      }

      ekip.uyeler.forEach((u, n) => {
        const yetkinlikPuanlari = YETKINLIKLER.map((y) => {
          const p = puan(`${u.id}:${y}`, k);
          const oz = puan(`${u.id}:${y}:oz`, k, 0.2);
          const akran = puan(`${u.id}:${y}:akran`, k, -0.1);
          const mentor = puan(`${u.id}:${y}:mentor`, k, -0.2);
          const karsilastirma = bir((akran + mentor) / 2);
          const fark = bir(oz - karsilastirma);
          kisiSeviyeleri.push({
            ekip: ekip.ad,
            katilimciId: u.id,
            katilimci: u.ad,
            yetkinlik: y,
            ...seviye(p),
            puan: p,
            ekipPuani: null,
          });
          for (const [rol, rp] of [
            [ROLLER[0], oz],
            [ROLLER[1], akran],
            [ROLLER[2], mentor],
          ] as const) {
            const s = seviye(rp);
            rolSeviyeleri.push({
              katilimciId: u.id,
              katilimci: u.ad,
              yetkinlik: y,
              rol: rol.ad,
              puan: rp,
              seviye: s.seviye,
              seviyeSirasi: s.sira,
            });
            turGirdileri.push({
              period_id: donemId,
              participant_id: u.id,
              competency_id: yetkinlikId(y),
              rater_type: rol.kod,
              score: rp,
            });
          }
          ozFarklari.push({
            katilimciId: u.id,
            katilimci: u.ad,
            yetkinlik: y,
            oz,
            akran,
            mentor,
            karsilastirma,
            fark,
            etiket: fark >= 1 ? KOR_NOKTA : fark <= -1 ? GIZLI_GUC : null,
          });
          sonucGirdileri.push({
            period_id: donemId,
            team_name: ekip.ad,
            participant_id: u.id,
            competency_id: yetkinlikId(y),
            competency_name: y,
            indicator: "level",
            competency_score: p,
          });
          return { y, p, oz, akran, mentor };
        });

        const genel = bir(ort(yetkinlikPuanlari.map((x) => x.p)));
        const oz = bir(ort(yetkinlikPuanlari.map((x) => x.oz)));
        const akran = bir(ort(yetkinlikPuanlari.map((x) => x.akran)));
        const mentor = bir(ort(yetkinlikPuanlari.map((x) => x.mentor)));
        const yurutucu = puan(`${u.id}:yurutucu`, k);
        const baslangic = puan(`${u.id}:baslangic`, 0, -0.4);
        ekipGenel.push(genel);
        kisiPuanlari.push({
          katilimciId: u.id,
          ekip: ekip.ad,
          katilimci: u.ad,
          teknikAlan:
            TEKNIK_ALANLAR[program][n % TEKNIK_ALANLAR[program].length],
          puanlar: {
            self_score: oz,
            teammate_score: akran,
            mentor_score: mentor,
            program_team_score: yurutucu,
            baseline_inventory_score: baslangic,
            end_inventory_score: k === DONEMLER.length - 1 ? genel : null,
            technical_score: puan(`${u.id}:teknik`, k),
            overall_score: genel,
          },
          envanterFarki: bir(genel - baslangic),
        });
        sonucGirdileri.push({
          period_id: donemId,
          team_name: ekip.ad,
          participant_id: u.id,
          indicator: "score",
          self_score: oz,
          teammate_score: akran,
          mentor_score: mentor,
          program_team_score: yurutucu,
          overall_score: genel,
        });

        // Kim kimi değerlendirdi: kendisi ve ekip arkadaşlarının çoğu
        // (yaklaşık sekizde biri değerlendirmemiş).
        const arkadaslar = ekip.uyeler.filter(
          (a) => a.id !== u.id && yuzdelik(`${a.id}>${u.id}:${k}`) >= 12,
        );
        for (const [degerlendiren, tur] of [
          [u, ROLLER[0]],
          ...arkadaslar.map((a) => [a, ROLLER[1]] as const),
        ] as const) {
          const yp = YETKINLIKLER.map((y) => ({
            yetkinlik: y,
            puan: puan(`${u.id}:${y}:${degerlendiren.id}`, k),
            yanitSayisi: 3,
          }));
          iliskiler.push({
            donemId,
            donem: dt.ad,
            degerlendirenId: degerlendiren.id,
            degerlendiren: degerlendiren.ad,
            degerlendirilenId: u.id,
            degerlendirilen: u.ad,
            turKodu: tur.kod,
            tur: tur.ad,
            ortalama: bir(ort(yp.map((x) => x.puan))),
            yetkinlikPuanlari: yp,
          });
        }
      });

      donemGirdileri.push({
        period_id: donemId,
        team_name: ekip.ad,
        sprint_average_score: bir(ort(ekipGenel)),
        scored_count: ekipGenel.length,
      });
    }

    return {
      donemId,
      baslik: dt.ad,
      kaynak: "system",
      sprintId: `ornek-${program}-donem-${k + 1}`,
      sprintAdi: dt.ad,
      sprintBaslangic: dt.bas,
      sprintBitis: dt.bit,
      yayimTarihi: `${dt.bit}T12:00:00.000Z`,
      guncellenme: `${dt.bit}T12:00:00.000Z`,
      ekipSeviyeleri,
      kisiSeviyeleri,
      kisiPuanlari,
      rolSeviyeleri,
      ozFarklari,
      metinler: [],
    };
  });

  const secenekler = donemSecenekleri(donemler);
  const bloklar = sonucBloklariniKur(
    sonucGirdileri,
    turGirdileri,
    donemGirdileri,
  );
  return {
    donemler,
    donemSecenekleri: secenekler,
    programEkipSonuclari: Object.fromEntries(
      secenekler.map((s) => [
        s.anahtar,
        donemSonuclari(
          s.donemIdleri.flatMap((id) => {
            const b = bloklar.get(id);
            return b ? [b] : [];
          }),
        ),
      ]),
    ),
    karsilastirma: null,
    sonYayimlanan: sonYayimlanan(donemler),
    iliskiler: iliskiGorur ? iliskiler : null,
    kisiDuzeyiGosteriliyor: kisiDuzeyi,
    seviyeKarsilastirmasi: null,
    envanter: null,
    hatalar: [],
    eslesmeyenSayisi: 0,
    okunduguAn,
  };
}

/** Örnek programın ekip adları (ekip süzgeçleri için). */
export function ornekProgramEkipleri(program: OrnekProgram): string[] {
  return ornekEkipler(program).map((e) => e.ad);
}
