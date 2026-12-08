import { formatGecikme, gecikme } from "@/lib/gecikme";
import { kapsamdakiKartlar } from "@/lib/plan-durumu";
import { formatTarih } from "@/lib/tarih";

import {
  aktifSprint,
  programinEkipleri,
  type Ekip,
  type EkipListesiGirdisi,
} from "./liste";

// Geride ekibin gecikmiş kartları · T-51.1 (US-51)
//
// Ekip listesinde Geride görünen bir ekip seçilince bu sonuca hangi kartların
// yol açtığı listelenir: kimlik, başlık, hedef tarih ve gecikme günü.
//
//   Kapsam: programın aktif sprintindeki, ekibin US kartları; alt görevler ve
//           silinenler hariç, her kart bir kez (T-53.0, kapsamdakiKartlar()).
//   Gecikme: ortak gecikme kuralı (T-47.0, lib/gecikme.ts); burada yeniden
//           yazılmaz. Böylece liste uzunluğu, ekip satırındaki "Gecikmiş (n)"
//           sayısıyla (T-48.1, lib/ekip-durumu.ts) her zaman aynıdır.
//   Sıra:   en uzun gecikme en üstte; eşitse kimliğe göre.

/** ClickUp'ta kartın adresi; kart yeni sekmede açılır, liste yerinde kalır. */
export function clickupAdresi(kartId: string): string {
  return `https://app.clickup.com/t/${encodeURIComponent(kartId)}`;
}

export interface GecikmisKart {
  id: string;
  /** Kart başlığı; senkron yazmadıysa boş. */
  baslik: string;
  /** "YYYY-AA-GG" */
  hedefTarih: string;
  /** Ekranda: "4 Aralık 2026" */
  hedefTarihMetni: string;
  gun: number;
  /** Ekranda: "3 gün gecikmiş" */
  gecikmeMetni: string;
  adres: string;
}

export type GecikmisKartlarSonucu =
  | { durum: "ekip_yok" }
  | { durum: "aktif_sprint_yok"; ekip: Ekip }
  | {
      durum: "liste";
      ekip: Ekip;
      sprint: { ad: string; baslangic: string; bitis: string };
      kartlar: GecikmisKart[];
    };

const kimlikSirasi = new Intl.Collator("tr", { numeric: true });

/** "YYYY-AA-GG" gününü ekranda gösterir (öğle saatiyle, gün kaymasın). */
function gunMetni(gun: string): string {
  return formatTarih(`${gun}T12:00:00Z`);
}

/**
 * Seçilen programda, seçilen ekibin aktif sprintteki gecikmiş kartları.
 * Ekip programda yoksa `ekip_yok`, programın aktif sprinti yoksa
 * `aktif_sprint_yok` döner.
 */
export function gecikmisKartlar(
  girdi: EkipListesiGirdisi,
  programId: number,
  ekipAnahtari: string,
): GecikmisKartlarSonucu {
  const ekip = programinEkipleri(girdi, programId).find(
    (e) => e.anahtar === ekipAnahtari,
  );
  if (!ekip) return { durum: "ekip_yok" };

  const sprint = aktifSprint(girdi, programId);
  if (!sprint) return { durum: "aktif_sprint_yok", ekip };

  const sprintKartlari = girdi.kartlar.filter(
    (k) => k.ekip === ekip.anahtar && k.sprintId === sprint.id,
  );
  // Kapsam kuralı her kartın son gelen halini tutar; başlık da o halden okunur.
  const basliklar = new Map(sprintKartlari.map((k) => [k.id, k.baslik ?? ""]));

  const kartlar: GecikmisKart[] = [];
  for (const kart of kapsamdakiKartlar(sprintKartlari)) {
    const sonuc = gecikme(kart, girdi.simdi);
    if (sonuc.durum !== "gecikmis" || kart.hedefTarih === null) continue;
    const hedefTarih = String(kart.hedefTarih);
    kartlar.push({
      id: kart.id,
      baslik: basliklar.get(kart.id) ?? "",
      hedefTarih,
      hedefTarihMetni: /^\d{4}-\d{2}-\d{2}$/.test(hedefTarih)
        ? gunMetni(hedefTarih)
        : formatTarih(hedefTarih),
      gun: sonuc.gun,
      gecikmeMetni: formatGecikme(sonuc) ?? "",
      adres: clickupAdresi(kart.id),
    });
  }

  kartlar.sort((a, b) => b.gun - a.gun || kimlikSirasi.compare(a.id, b.id));

  return {
    durum: "liste",
    ekip,
    sprint: { ad: sprint.ad, baslangic: sprint.baslangic, bitis: sprint.bitis },
    kartlar,
  };
}

/** Ekip listesinden gecikmiş kartlar sayfasına giden adres. */
export function gecikmisKartlarAdresi(
  programId: number,
  ekipAnahtari: string,
): string {
  const params = new URLSearchParams({
    program: String(programId),
    ekip: ekipAnahtari,
  });
  return `/program/gecikmis?${params.toString()}`;
}
