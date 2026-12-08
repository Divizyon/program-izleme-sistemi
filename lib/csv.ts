import type { z } from "zod";

import {
  dogrula,
  HATA_KODLARI,
  type DogrulamaHatasi,
  type HataKodu,
} from "./dogrulama";

// CSV ile toplu yükleme: dosyayı satırlara ayırır, her satırı bir kaynağın
// şemasıyla (lib/dogrulama.ts kuralları) doğrular, geçerli satırları ve
// reddedilenlerin raporunu döner. Veritabanına yazmaz; kaydetme ayrı adımdır.
//
// Satır numarası, dosyayı Excel'de açan kişinin gördüğü numaradır:
// başlık 1. satır, ilk veri 2. satır.

export type CsvSatirHatasi = DogrulamaHatasi & { satir: number };

export type CsvSonucu<T> =
  | {
      basarili: true;
      gecerliSatirlar: Array<{ satir: number; veri: T }>;
      hatalar: CsvSatirHatasi[];
      /** Reddedilen satır sayısı (bir satırda birden çok hata olabilir). */
      reddedilenSatirSayisi: number;
    }
  | {
      /** Dosya bütünüyle işlenemedi (okunamadı ya da başlık eksik). */
      basarili: false;
      hatalar: CsvSatirHatasi[];
    };

function hata(satir: number, alan: string, kod: HataKodu): CsvSatirHatasi {
  return { satir, alan, kod, mesaj: HATA_KODLARI[kod] };
}

/**
 * Yüklenen dosyanın baytlarını metne çevirir. Önce UTF-8 dener; geçerli UTF-8
 * değilse Türkçe Windows'ta Excel'in "CSV" olarak kaydettiği Windows-1254
 * kodlamasıyla okur. Böylece ı, ş, ğ, İ, Ş, Ğ bozulmadan gelir.
 * Baştaki BOM'u csvOku atar.
 */
export function csvMetniniCoz(baytlar: ArrayBuffer | Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(baytlar);
  } catch {
    return new TextDecoder("windows-1254").decode(baytlar);
  }
}

/**
 * Türkçe Excel CSV'yi noktalı virgülle, diğerleri virgülle kaydeder.
 * Başlık satırında hangisi çoksa ayırıcı odur.
 */
function ayiriciBul(metin: string): "," | ";" {
  const ilkSatir = metin.split(/\r?\n/, 1)[0] ?? "";
  const virgul = ilkSatir.split(",").length;
  const noktaliVirgul = ilkSatir.split(";").length;
  return noktaliVirgul > virgul ? ";" : ",";
}

export type CsvKaydi = {
  /** Kaydın dosyada başladığı satır (1'den başlar). */
  satir: number;
  degerler: string[];
};

/**
 * RFC 4180 CSV okuyucu: tırnaklı alanlar, alan içinde "" kaçışı, alan içinde
 * satır sonu, CRLF/LF ve baştaki BOM desteklenir. Tamamen boş satırlar atlanır
 * ama satır numarası dosyadaki gerçek satırı gösterir.
 * Kapanmamış tırnakta null döner.
 */
export function csvOku(
  metin: string,
  ayirici: "," | ";" = ayiriciBul(metin),
): CsvKaydi[] | null {
  const kaynak = metin.startsWith("﻿") ? metin.slice(1) : metin;
  const kayitlar: CsvKaydi[] = [];
  let satir: string[] = [];
  let alan = "";
  let tirnakta = false;
  let fizikselSatir = 1;
  let kayitBaslangici = 1;

  const alaniBitir = () => {
    satir.push(alan);
    alan = "";
  };
  const satiriBitir = () => {
    alaniBitir();
    if (!(satir.length === 1 && satir[0] === "")) {
      kayitlar.push({ satir: kayitBaslangici, degerler: satir });
    }
    satir = [];
  };

  for (let i = 0; i < kaynak.length; i++) {
    const k = kaynak[i];
    if (tirnakta) {
      if (k === '"' && kaynak[i + 1] === '"') {
        alan += '"';
        i++;
      } else if (k === '"') {
        tirnakta = false;
      } else {
        if (k === "\n") fizikselSatir++;
        alan += k;
      }
    } else if (k === '"' && alan === "") {
      tirnakta = true;
    } else if (k === ayirici) {
      alaniBitir();
    } else if (k === "\n" || k === "\r") {
      if (k === "\r" && kaynak[i + 1] === "\n") i++;
      satiriBitir();
      fizikselSatir++;
      kayitBaslangici = fizikselSatir;
    } else {
      alan += k;
    }
  }

  if (tirnakta) return null;
  if (alan !== "" || satir.length > 0) satiriBitir();
  return kayitlar;
}

/** Şemanın alanlarından indirilebilir CSV şablonu (yalnızca başlık satırı). */
export function csvSablonu(sema: z.ZodObject): string {
  return Object.keys(sema.shape).join(",") + "\r\n";
}

/**
 * CSV metnini satır satır şemaya göre doğrular. Geçerli satırlar ve
 * reddedilen satırların raporu birlikte döner; hatalı satır diğerlerini
 * engellemez. Başlıkta şemanın bir sütunu eksikse ya da dosya okunamazsa
 * hiçbir satır işlenmez.
 */
export function csvDogrula<S extends z.ZodObject>(
  sema: S,
  metin: string,
): CsvSonucu<z.infer<S>> {
  const kayitlar = csvOku(metin);
  if (kayitlar === null) {
    return { basarili: false, hatalar: [hata(0, "", "E08")] };
  }
  if (kayitlar.length === 0) {
    return { basarili: false, hatalar: [hata(1, "", "E07")] };
  }

  const [baslikKaydi, ...veriKayitlari] = kayitlar;
  const baslik = baslikKaydi.degerler.map((s) => s.trim());
  const eksikSutunlar = Object.keys(sema.shape).filter(
    (s) => !baslik.includes(s),
  );
  if (eksikSutunlar.length > 0) {
    return {
      basarili: false,
      hatalar: eksikSutunlar.map((s) => hata(baslikKaydi.satir, s, "E07")),
    };
  }

  const gecerliSatirlar: Array<{ satir: number; veri: z.infer<S> }> = [];
  const hatalar: CsvSatirHatasi[] = [];
  let reddedilenSatirSayisi = 0;

  veriKayitlari.forEach(({ satir, degerler }) => {
    if (degerler.length !== baslik.length) {
      hatalar.push(hata(satir, "", "E06"));
      reddedilenSatirSayisi++;
      return;
    }

    const kayit = Object.fromEntries(baslik.map((s, j) => [s, degerler[j]]));
    const sonuc = dogrula(sema, kayit);
    if (sonuc.basarili) {
      gecerliSatirlar.push({ satir, veri: sonuc.veri });
    } else {
      hatalar.push(...sonuc.hatalar.map((h) => ({ ...h, satir })));
      reddedilenSatirSayisi++;
    }
  });

  return { basarili: true, gecerliSatirlar, hatalar, reddedilenSatirSayisi };
}
