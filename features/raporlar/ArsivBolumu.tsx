import Link from "next/link";

import { AcilirSecim } from "@/components/AcilirSecim";
import { FiltreFormu } from "@/components/FiltreFormu";
import { ALT_BASLIK } from "@/components/gorunum";
import { Ikon } from "@/components/Ikon";
import {
  ILK_HUCRE,
  ILK_HUCRE_ICERIK,
  SATIR,
  TABLO_BASLIK,
} from "@/components/tablo";
import { DOSYA_BICIMI_ADLARI, RAPOR_TURU_ADLARI } from "@/lib/rapor-dosyasi";

import {
  ARSIV_METINLERI as M,
  ARSIV_PARAMETRELERI as P,
  arsivAdresi,
  arsivIndirmeAdresi,
  arsivListesi,
  halidirMetni,
  type ArsivFiltresi,
  type ArsivIcerigi,
} from "./arsiv";
import type { ArsivKaydi, ArsivOkumasi } from "./arsiv-verisi";

const TABLO = "w-full border-separate border-spacing-0 text-left text-body-md";
const HUCRE = "border-b border-border px-3 py-2.5";
const BAGLANTI =
  "text-foreground underline decoration-primary underline-offset-4 hover:decoration-2";
const IKINCIL_DUGME =
  "inline-flex h-9 items-center justify-center gap-2 border border-border bg-card ps-3 pe-4 text-body-sm font-medium text-foreground transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-muted motion-reduce:transition-none";

/**
 * Rapor arşivi (E9-T07 · US-9.3.2, US-9.3.3). Liste en son alınan üstte,
 * türe ve döneme göre süzülür; kayıt seçilince raporun o gün alınan hali
 * listenin altında açılır ve Excel ya da PDF olarak yeniden indirilir.
 * Kayıt açılamazsa hata mesajı görünür, liste bozulmaz.
 */
export function ArsivBolumu({
  okuma,
  filtre,
  acik,
  ay,
  sprint,
}: {
  okuma: ArsivOkumasi;
  filtre: ArsivFiltresi;
  /** Seçilen kayıt (?arsiv=); seçilmediyse null. */
  acik: ArsivKaydi | null;
  ay: string | null;
  sprint: string | null;
}) {
  if (okuma.durum === "hata") {
    return (
      <p
        role="alert"
        className="text-body-md text-foreground nokta-destructive"
      >
        {M.okunamadi}
      </p>
    );
  }
  const liste = arsivListesi(okuma.satirlar, filtre, okuma);
  const adres = (kayit: string | null) =>
    arsivAdresi({ ay, sprint, filtre, kayit });
  const seciliId = acik?.durum === "tamam" ? acik.satir.id : null;

  return (
    <div className="flex flex-col gap-4">
      <p
        data-arsiv-not="saklama"
        className="flex items-start gap-2 text-body-sm text-muted-foreground"
      >
        <Ikon ad="bilgi" className="mt-0.5 size-4 shrink-0" />
        <span>
          {M.saklama} {M.yenidenOlusturulamaz}
        </span>
      </p>

      {okuma.satirlar.length > 0 && (
        <FiltreFormu className="flex flex-wrap items-end gap-3">
          {ay && <input type="hidden" name="ay" value={ay} />}
          {sprint && <input type="hidden" name="sprint" value={sprint} />}
          <label className="flex flex-col gap-1.5 text-label text-muted-foreground">
            Rapor türü
            <AcilirSecim
              name={P.tur}
              varsayilan={filtre.tur ?? ""}
              secenekler={[
                { deger: "", etiket: "Tüm türler" },
                { deger: "aylik", etiket: RAPOR_TURU_ADLARI.aylik },
                { deger: "sprint", etiket: RAPOR_TURU_ADLARI.sprint },
              ]}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-label text-muted-foreground">
            Dönem
            <AcilirSecim
              name={P.donem}
              varsayilan={filtre.donem ?? ""}
              secenekler={[
                { deger: "", etiket: "Tüm dönemler" },
                ...liste.donemSecenekleri,
              ]}
            />
          </label>
          <button type="submit" className={IKINCIL_DUGME}>
            <Ikon ad="filtre" className="size-3.5" />
            Daralt
          </button>
          {(filtre.tur || filtre.donem) && (
            <Link
              href={arsivAdresi({
                ay,
                sprint,
                filtre: { tur: null, donem: null },
              })}
              scroll={false}
              className={IKINCIL_DUGME}
            >
              <Ikon ad="kapat" className="size-3.5" />
              Filtreleri temizle
            </Link>
          )}
        </FiltreFormu>
      )}

      {liste.bosMetin !== null ? (
        <p data-arsiv="bos" className="text-body-md text-muted-foreground">
          {liste.bosMetin}
        </p>
      ) : (
        <div className="-mx-1 overflow-x-auto px-1">
          <table className={TABLO}>
            <caption className="sr-only">
              Alınan raporlar, en son alınan üstte
            </caption>
            <thead>
              <tr className="bg-krem">
                <th scope="col" className={TABLO_BASLIK}>
                  Rapor türü
                </th>
                <th scope="col" className={TABLO_BASLIK}>
                  Dönem
                </th>
                <th scope="col" className={TABLO_BASLIK}>
                  Alınma tarihi ve saati
                </th>
                <th scope="col" className={TABLO_BASLIK}>
                  Raporu alan
                </th>
              </tr>
            </thead>
            <tbody>
              {liste.satirlar.map((s) => (
                <tr
                  key={s.id}
                  data-arsiv-kaydi={s.id}
                  aria-current={s.id === seciliId ? "true" : undefined}
                  className={`${SATIR} ${s.id === seciliId ? "bg-uzerine" : ""}`}
                >
                  <th
                    scope="row"
                    className={`${HUCRE} font-medium ${ILK_HUCRE}`}
                  >
                    <span className={`block ${ILK_HUCRE_ICERIK}`}>
                      <Link
                        href={adres(s.id)}
                        scroll={false}
                        prefetch={false}
                        className={BAGLANTI}
                        aria-label={`${s.turAdi} · ${s.donemAdi} · ${s.alinma}: raporu aç`}
                      >
                        {s.turAdi}
                      </Link>
                    </span>
                  </th>
                  <td className={HUCRE}>{s.donemAdi}</td>
                  <td className={`${HUCRE} whitespace-nowrap tabular-nums`}>
                    {s.alinma}
                  </td>
                  <td className={HUCRE}>{s.alanAdi}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {acik !== null && <AcikRapor acik={acik} kapatAdresi={adres(null)} />}
    </div>
  );
}

function AcikRapor({
  acik,
  kapatAdresi,
}: {
  acik: ArsivKaydi;
  kapatAdresi: string;
}) {
  if (acik.durum !== "tamam") {
    return (
      <div
        role="alert"
        data-arsiv="acilamadi"
        className="flex flex-wrap items-center justify-between gap-3 bg-destructive-subtle px-3 py-2"
      >
        <p className="text-body-md text-foreground nokta-destructive">
          {acik.durum === "yok" ? M.dosyaYok : M.acilamadi}
        </p>
        <Link href={kapatAdresi} scroll={false} className={IKINCIL_DUGME}>
          <Ikon ad="kapat" className="size-3.5" />
          Kapat
        </Link>
      </div>
    );
  }
  const { satir, icerik } = acik;
  return (
    <article
      aria-labelledby="arsiv-acik-baslik"
      data-arsiv="acik"
      className="flex flex-col gap-4 border-t border-border pt-4"
    >
      <p
        data-arsiv-not="halidir"
        className="w-fit bg-muted px-3 py-1.5 text-body-md font-medium text-foreground"
      >
        {halidirMetni(satir.alinmaAni)}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="arsiv-acik-baslik" className={ALT_BASLIK}>
          {icerik.baslik}
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          {(["xlsx", "pdf"] as const).map((b) => (
            <a
              key={b}
              href={arsivIndirmeAdresi(satir.id, b)}
              download
              className={IKINCIL_DUGME}
            >
              Yeniden indir · {DOSYA_BICIMI_ADLARI[b]}
            </a>
          ))}
          <Link href={kapatAdresi} scroll={false} className={IKINCIL_DUGME}>
            <Ikon ad="kapat" className="size-3.5" />
            Kapat
          </Link>
        </div>
      </div>
      <Icerik icerik={icerik} />
    </article>
  );
}

function Icerik({ icerik }: { icerik: ArsivIcerigi }) {
  return (
    <>
      {icerik.ustBilgi.length > 0 && (
        <dl className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-body-md sm:grid-cols-2">
          {icerik.ustBilgi.map(([etiket, deger]) => (
            <div key={etiket} className="flex flex-wrap gap-x-2">
              <dt className="text-muted-foreground">{etiket}:</dt>
              <dd className="text-foreground">{deger}</dd>
            </div>
          ))}
        </dl>
      )}
      {icerik.notlar.map((n) => (
        <p key={n} className="text-body-sm text-foreground nokta-warning">
          {n}
        </p>
      ))}
      {icerik.tablolar.map((t, i) => (
        <div key={`${t.baslik}-${i}`} className="-mx-1 overflow-x-auto px-1">
          <table className={TABLO}>
            <caption className="pb-2 text-left font-heading text-heading-sm text-foreground">
              {t.baslik}
            </caption>
            <thead>
              <tr className="bg-krem">
                {t.sutunlar.map((s) => (
                  <th key={s} scope="col" className={TABLO_BASLIK}>
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.satirlar.map((satir, r) => (
                <tr key={r}>
                  {satir.map((h, c) => (
                    <td key={c} className={`${HUCRE} tabular-nums`}>
                      {h}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}
