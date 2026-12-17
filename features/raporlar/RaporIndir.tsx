"use client";

import { useRef, useState } from "react";

import { AcilirSecim } from "@/components/AcilirSecim";
import type { DosyaBicimi } from "@/lib/rapor-dosyasi";

import type { RaporSecimi } from "./dosya";
import {
  BICIM_SECENEKLERI,
  BICIM_SECIN,
  DOSYA_OLUSTURULAMADI,
  HAZIRLANIYOR,
  dosyaBicimiMi,
  hataMesaji,
  indirilenDosyaAdi,
} from "./indirme";

/**
 * Biçim dışında rapor isteği: yalnız seçimler (ay ve gösterge kodları ya da
 * sprint). Değerleri sunucu okur (E9-T06 ön şartı).
 */
export type RaporIcerigi = RaporSecimi extends infer I
  ? I extends RaporSecimi
    ? Omit<I, "bicim">
    : never
  : never;

const DUGME =
  "inline-flex h-10 items-center justify-center gap-2 rounded-md bg-brand px-5 text-body-md font-medium text-primary-foreground shadow-card transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover disabled:pointer-events-none disabled:opacity-60 motion-reduce:transition-none";

/**
 * Rapor dosyasını indirme (E9-T05 · US-9.1.3, US-9.2.3). Önce biçim seçilir;
 * seçilmeden istek atılmaz. Düğme ("Dışarı al" ya da "Rapor al") seçilen
 * biçimde tek dosya indirir. Hazırlanırken düğme pasif ve "Hazırlanıyor";
 * art arda tıklama ikinci istek açmaz. Dosya oluşturulamazsa hata mesajı.
 * İstek yalnız seçimleri taşır; değerler, üst bilgi ve notlar sunucuda,
 * ekranın okuyucularıyla kurulur (E9-T02, E9-T04, E9-T06 ön şartı).
 */
export function RaporIndir({
  icerik,
  dugmeMetni,
}: {
  icerik: RaporIcerigi;
  dugmeMetni: "Dışarı al" | "Rapor al";
}) {
  const [bicim, setBicim] = useState<DosyaBicimi | "">("");
  const [hazirlaniyor, setHazirlaniyor] = useState(false);
  const [mesaj, setMesaj] = useState<string | null>(null);
  // Durum güncellemesi bir sonraki çizimi bekler; art arda tıklamayı ref
  // hemen keser.
  const suruyor = useRef(false);

  async function indir() {
    if (suruyor.current) return;
    if (!bicim) {
      setMesaj(BICIM_SECIN);
      return;
    }
    suruyor.current = true;
    setHazirlaniyor(true);
    setMesaj(null);
    try {
      const cevap = await fetch("/raporlar/dosya", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...icerik, bicim }),
      });
      if (!cevap.ok) {
        setMesaj(hataMesaji(await cevap.json().catch(() => null)));
        return;
      }
      const dosya = await cevap.blob();
      const adres = URL.createObjectURL(dosya);
      const baglanti = document.createElement("a");
      baglanti.href = adres;
      baglanti.download = indirilenDosyaAdi(
        cevap.headers.get("Content-Disposition"),
        `rapor.${bicim}`,
      );
      document.body.append(baglanti);
      baglanti.click();
      baglanti.remove();
      // İndirme başladıktan sonra adres bırakılır.
      setTimeout(() => URL.revokeObjectURL(adres), 0);
    } catch {
      setMesaj(DOSYA_OLUSTURULAMADI);
    } finally {
      suruyor.current = false;
      setHazirlaniyor(false);
    }
  }

  const bicimHatasi = mesaj === BICIM_SECIN;

  return (
    <div className="flex flex-col gap-2" data-rapor-indir>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-label text-muted-foreground">
          Dosya biçimi
          <AcilirSecim
            deger={bicim}
            degisince={(d) => {
              if (!dosyaBicimiMi(d)) return;
              setBicim(d);
              if (bicimHatasi) setMesaj(null);
            }}
            yerTutucu="Biçim seçin"
            disabled={hazirlaniyor}
            secenekler={BICIM_SECENEKLERI}
          />
        </label>
        <button
          type="button"
          onClick={indir}
          disabled={hazirlaniyor}
          aria-busy={hazirlaniyor}
          className={DUGME}
        >
          {hazirlaniyor ? HAZIRLANIYOR : dugmeMetni}
        </button>
      </div>
      {mesaj && (
        <p
          role="alert"
          className={`text-body-sm text-foreground ${
            bicimHatasi ? "nokta-warning" : "nokta-destructive"
          }`}
        >
          {mesaj}
        </p>
      )}
    </div>
  );
}
