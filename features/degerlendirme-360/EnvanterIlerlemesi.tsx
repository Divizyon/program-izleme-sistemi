"use client";

import { useState, type ReactNode } from "react";

import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { Ikon } from "@/components/Ikon";
import { TekliSecimListesi } from "@/components/TekliSecimListesi";
import {
  ILK_HUCRE,
  ILK_HUCRE_ICERIK,
  SATIR,
  TABLO_BASLIK,
} from "@/components/tablo";

import {
  type EnvanterIterasyonu,
  type EnvanterVerisi,
  PROGRAM_BASI_VERI_YOK,
  seciliIterasyonlar,
  type Yon,
  YON_METINLERI,
} from "@/lib/envanter-ilerlemesi";
import { ALT_BASLIK, KUTU } from "@/components/gorunum";

import { AcikUcluCevaplar } from "./AcikUcluCevaplar";

const TABLO = "w-full border-separate border-spacing-0 text-left text-body-md";
const BASLIK = TABLO_BASLIK;
const HUCRE = "border-b border-border px-3 py-3";
const SAYI = `${HUCRE} tabular-nums`;
const ILK = `${HUCRE} ${ILK_HUCRE} font-medium text-foreground`;
const ILK_ICERIK = `flex items-center gap-2 ${ILK_HUCRE_ICERIK}`;
const SATIR_SINIFI = `${SATIR} motion-safe:animate-belir`;

function Tablo({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className={TABLO}>{children}</table>
    </div>
  );
}

// 360'ın verdiği puan ve fark olduğu gibi (yuvarlanmaz, PO 7 Aralık); işaret
// her zaman görünür. Ortalamayı Program İzleme hesaplar: iki ondalık.
const farkBicimi = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 20,
  signDisplay: "exceptZero",
});
const puanBicimi = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 20,
});
const ortalamaBicimi = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});
const puanYaz = (p: number | null) => (p === null ? "—" : puanBicimi.format(p));
const ortalamaYaz = (o: number | null) =>
  o === null ? "—" : ortalamaBicimi.format(o);

/** Yön renge bağlı değil: ok ve metin birlikte (DESIGN_RULES erişilebilirlik). */
const YON_ISARETI: Readonly<Record<Yon, string>> = {
  artis: "↑",
  azalis: "↓",
  degisim_yok: "→",
};

/** Yönün noktası (zemin yok); anlamı her zaman ok ve metin taşır. */
const YON_ZEMINI: Readonly<Record<Yon, string>> = {
  artis: "nokta-success",
  azalis: "nokta-destructive",
  degisim_yok: "",
};

function YonEtiketi({ yon }: { yon: Yon | null }) {
  if (yon === null) return <span>—</span>;
  return (
    <span
      className={`inline-flex items-center gap-1 text-body-sm whitespace-nowrap text-foreground ${YON_ZEMINI[yon]}`}
    >
      <span aria-hidden="true">{YON_ISARETI[yon]}</span>
      {YON_METINLERI[yon]}
    </span>
  );
}

/**
 * Envanter ilerlemesi (E5-T05 · US-5.3.1, 5.3.2, 5.3.3). Seçili sprintin
 * iterasyonunda katılımcı, ekip ve program düzeyinde başlangıç → bitiş
 * envanteri ilerlemesi; programın başından bu yana bölümü 360 farkı verene
 * kadar "veri yok"; seçili iterasyona kadar her iterasyon sırayla.
 */
export function EnvanterIlerlemesi({
  veri,
  sprintId,
}: {
  veri: EnvanterVerisi | "hata";
  sprintId: string | null;
}) {
  return (
    <section className={`${KUTU} flex flex-col gap-5`}>
      <BaslikIpucu
        duzey={2}
        baslik="Envanter ilerlemesi"
        aciklama={[
          "Başlangıç envanteri ile bitiş envanteri arasındaki ilerleme.",
          "Katılımcı farkı 360°'tan hazır gelir; ekip ve program ilerlemesi, katılımcı farklarının ortalamasıdır.",
          "Farkı olmayan katılımcı ortalamaya ve sayıya girmez.",
        ]}
      />
      <Icerik veri={veri} sprintId={sprintId} />
    </section>
  );
}

function Icerik({
  veri,
  sprintId,
}: {
  veri: EnvanterVerisi | "hata";
  sprintId: string | null;
}) {
  if (veri === "hata") {
    return (
      <p
        role="alert"
        className="text-body-md text-foreground nokta-destructive"
      >
        Envanter verisi okunamadı. Yenile&apos;yi deneyin.
      </p>
    );
  }
  if (!veri.gorunumVar) {
    return (
      <p role="status" className="text-body-md text-muted-foreground">
        Veri yok: envanter farkı 360°&apos;tan henüz gelmiyor.
      </p>
    );
  }
  const { secili, sirayla } = seciliIterasyonlar(veri, sprintId);
  if (secili === null) {
    return (
      <p role="status" className="text-body-md text-muted-foreground">
        Seçili dönemin iterasyonu bilinmiyor; envanter ilerlemesi
        gösterilemiyor.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <p className="w-fit bg-krem px-3 py-1 text-body-md text-foreground">
        <span className="text-muted-foreground">İterasyon:</span> {secili.ad}
      </p>
      <ProgramTablosu iterasyon={secili} />
      <section className="flex flex-col gap-3">
        <h3 className={ALT_BASLIK}>Programın başından bu yana</h3>
        <p role="status" className="text-body-md text-muted-foreground">
          {PROGRAM_BASI_VERI_YOK}
        </p>
      </section>
      <EkipTablosu iterasyon={secili} />
      <KatilimciTablosu iterasyon={secili} />
      <Sirayla iterasyonlar={sirayla} />
    </div>
  );
}

function ProgramTablosu({ iterasyon }: { iterasyon: EnvanterIterasyonu }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className={ALT_BASLIK}>Program · dönem içi</h3>
      {iterasyon.program.length === 0 ? (
        <p className="text-body-md text-muted-foreground">
          Bu iterasyonda envanter sonucu yok.
        </p>
      ) : (
        <Tablo>
          <caption className="sr-only">
            Program düzeyinde bölüm başına envanter ilerlemesi
          </caption>
          <thead>
            <tr className="bg-krem">
              <th scope="col" className={BASLIK}>
                Bölüm
              </th>
              <th scope="col" className={BASLIK}>
                Ortalama ilerleme
              </th>
              <th scope="col" className={BASLIK}>
                Yön
              </th>
              <th scope="col" className={BASLIK}>
                Katılımcı
              </th>
            </tr>
          </thead>
          <tbody>
            {iterasyon.program.map((p) => (
              <tr key={p.bolum} className={SATIR_SINIFI}>
                <th scope="row" className={ILK}>
                  <span className={ILK_ICERIK}>{p.bolum}</span>
                </th>
                <td className={SAYI}>{ortalamaYaz(p.ortalama)}</td>
                <td className={HUCRE}>
                  <YonEtiketi yon={p.yon} />
                </td>
                <td className={SAYI}>{p.katilimciSayisi} katılımcı</td>
              </tr>
            ))}
          </tbody>
        </Tablo>
      )}
    </section>
  );
}

function EkipTablosu({ iterasyon }: { iterasyon: EnvanterIterasyonu }) {
  const program = new Map(iterasyon.program.map((p) => [p.bolum, p]));
  if (iterasyon.ekipler.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h3 className={ALT_BASLIK}>Ekipler · dönem içi</h3>
      <Tablo>
        <caption className="sr-only">
          Ekip düzeyinde bölüm başına envanter ilerlemesi, program ortalamasıyla
          yan yana
        </caption>
        <thead>
          <tr className="bg-krem">
            <th scope="col" className={BASLIK}>
              Ekip
            </th>
            <th scope="col" className={BASLIK}>
              Bölüm
            </th>
            <th scope="col" className={BASLIK}>
              Ekip ortalaması
            </th>
            <th scope="col" className={BASLIK}>
              Katılımcı
            </th>
            <th scope="col" className={BASLIK}>
              Program ortalaması
            </th>
          </tr>
        </thead>
        <tbody>
          {iterasyon.ekipler.map((e) => (
            <tr key={`${e.ekip}|${e.bolum}`} className={SATIR_SINIFI}>
              <th scope="row" className={ILK}>
                <span className={ILK_ICERIK}>{e.ekip}</span>
              </th>
              <td className={HUCRE}>{e.bolum}</td>
              <td className={SAYI}>{ortalamaYaz(e.ortalama)}</td>
              <td className={SAYI}>{e.katilimciSayisi} katılımcı</td>
              <td className={SAYI}>
                {ortalamaYaz(program.get(e.bolum)?.ortalama ?? null)}
              </td>
            </tr>
          ))}
        </tbody>
      </Tablo>
    </section>
  );
}

function KatilimciTablosu({ iterasyon }: { iterasyon: EnvanterIterasyonu }) {
  if (iterasyon.katilimcilar.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h3 className={ALT_BASLIK}>Katılımcılar · dönem içi</h3>
      <Tablo>
        <caption className="sr-only">
          Katılımcı ve bölüm başına başlangıç ve bitiş envanteri
        </caption>
        <thead>
          <tr className="bg-krem">
            <th scope="col" className={BASLIK}>
              Katılımcı
            </th>
            <th scope="col" className={BASLIK}>
              Ekip
            </th>
            <th scope="col" className={BASLIK}>
              Bölüm
            </th>
            <th scope="col" className={BASLIK}>
              Başlangıç
            </th>
            <th scope="col" className={BASLIK}>
              Bitiş
            </th>
            <th scope="col" className={BASLIK}>
              İlerleme
            </th>
          </tr>
        </thead>
        <tbody>
          {iterasyon.katilimcilar.map((k) => (
            <tr key={`${k.kisiId}|${k.bolum}`} className={SATIR_SINIFI}>
              <th scope="row" className={ILK}>
                <span className={ILK_ICERIK}>{k.ad}</span>
              </th>
              <td className={HUCRE}>{k.ekip ?? "—"}</td>
              <td className={HUCRE}>{k.bolum}</td>
              <td className={SAYI}>{puanYaz(k.baslangic)}</td>
              <td className={SAYI}>{puanYaz(k.bitis)}</td>
              <td className={SAYI}>
                {k.fark === null ? (
                  <span>
                    —{" "}
                    <span className="text-muted-foreground">{k.beklenen}</span>
                  </span>
                ) : (
                  farkBicimi.format(k.fark)
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Tablo>
      {/* E5-T11: yalnız katılımcı düzeyinde; cevaplar düğmeye basılınca okunur. */}
      <h3 className={ALT_BASLIK}>Açık uçlu sorular</h3>
      <ul className="flex flex-col gap-3">
        {[...new Map(iterasyon.katilimcilar.map((k) => [k.kisiId, k.ad]))].map(
          ([kisiId, ad]) => (
            <AcikUcluCevaplar
              key={kisiId}
              kisiId={kisiId}
              iterasyonId={iterasyon.iterasyonId}
              ad={ad}
            />
          ),
        )}
      </ul>
    </section>
  );
}

type Duzey = { tur: "program" } | { tur: "ekip" | "kisi"; deger: string };

function duzeyAnahtari(d: Duzey) {
  return d.tur === "program" ? "program" : `${d.tur}:${d.deger}`;
}

/** Seçili iterasyona kadar her iterasyonun ilerlemesi, seçilen düzeyde. */
function Sirayla({ iterasyonlar }: { iterasyonlar: EnvanterIterasyonu[] }) {
  const [anahtar, setAnahtar] = useState("program");
  const ekipler = [
    ...new Set(iterasyonlar.flatMap((i) => i.ekipler.map((e) => e.ekip))),
  ];
  const kisiler = new Map(
    iterasyonlar.flatMap((i) => i.katilimcilar.map((k) => [k.kisiId, k.ad])),
  );
  const duzeyler: { etiket: string; duzey: Duzey }[] = [
    { etiket: "Program", duzey: { tur: "program" } },
    ...ekipler.map((e) => ({
      etiket: `Ekip · ${e}`,
      duzey: { tur: "ekip", deger: e } as Duzey,
    })),
    ...[...kisiler].map(([id, ad]) => ({
      etiket: `Katılımcı · ${ad}`,
      duzey: { tur: "kisi", deger: id } as Duzey,
    })),
  ];
  const secili =
    duzeyler.find((d) => duzeyAnahtari(d.duzey) === anahtar)?.duzey ??
    duzeyler[0].duzey;

  const bolumler = [
    ...new Set(iterasyonlar.flatMap((i) => i.program.map((p) => p.bolum))),
  ].sort((a, b) => a.localeCompare(b, "tr"));

  const hucre = (i: EnvanterIterasyonu, bolum: string) => {
    if (secili.tur === "program") {
      const p = i.program.find((x) => x.bolum === bolum);
      return p ? `${ortalamaYaz(p.ortalama)} (${p.katilimciSayisi})` : "—";
    }
    if (secili.tur === "ekip") {
      const e = i.ekipler.find(
        (x) => x.ekip === secili.deger && x.bolum === bolum,
      );
      return e ? `${ortalamaYaz(e.ortalama)} (${e.katilimciSayisi})` : "—";
    }
    const k = i.katilimcilar.find(
      (x) => x.kisiId === secili.deger && x.bolum === bolum,
    );
    return k?.fark != null ? farkBicimi.format(k.fark) : "—";
  };

  return (
    <section className="flex flex-col gap-3">
      <h3 className={ALT_BASLIK}>İterasyonlar sırayla</h3>
      {/* Düzey filtresi (deneme/ui-ux, ortak filtre kavramı): seçim hemen
          uygulanır; sayfa içi durumdur, adrese yazılmaz. */}
      <form
        key={duzeyAnahtari(secili)}
        // Seçim hemen uygulanır (TL, PR #261): Göster yok.
        onChange={(e) => e.currentTarget.requestSubmit()}
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget).get("duzey");
          if (typeof d === "string") setAnahtar(d);
        }}
      >
        <AcilirFiltre
          etkinSayisi={secili.tur === "program" ? 0 : 1}
          sol={
            <p className="inline-flex flex-wrap items-center gap-2 text-body-md text-muted-foreground">
              Gösterilen:{" "}
              <span className="inline-flex items-center gap-1.5 bg-muted px-3 py-1 text-body-sm font-medium text-foreground">
                <Ikon ad="ekip" className="size-3.5 text-muted-foreground" />
                {duzeyler.find(
                  (d) => duzeyAnahtari(d.duzey) === duzeyAnahtari(secili),
                )?.etiket ?? "Program"}
              </span>
            </p>
          }
        >
          <div className="flex flex-col gap-2 divide-y divide-border">
            <fieldset className="flex flex-col gap-2 pb-2">
              <legend className="flex w-full items-center justify-between px-2 pb-2 font-heading text-heading-sm text-foreground">
                Düzey
                <span className="font-sans text-body-sm font-normal text-muted-foreground">
                  {duzeyler.length} seçenek
                </span>
              </legend>
              <TekliSecimListesi
                name="duzey"
                secili={duzeyAnahtari(secili)}
                secenekler={duzeyler.map((d) => ({
                  deger: duzeyAnahtari(d.duzey),
                  etiket: d.etiket,
                }))}
              />
            </fieldset>
          </div>
        </AcilirFiltre>
      </form>
      {bolumler.length === 0 ? (
        <p className="text-body-md text-muted-foreground">
          Bu iterasyonlarda envanter sonucu yok.
        </p>
      ) : (
        <Tablo>
          <caption className="sr-only">
            İterasyonlara göre envanter ilerlemesi; parantez içinde katılımcı
            sayısı
          </caption>
          <thead>
            <tr className="bg-krem">
              <th scope="col" className={BASLIK}>
                İterasyon
              </th>
              {bolumler.map((y) => (
                <th key={y} scope="col" className={BASLIK}>
                  {y}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {iterasyonlar.map((i) => (
              <tr key={i.iterasyonId} className={SATIR_SINIFI}>
                <th scope="row" className={ILK}>
                  <span className={ILK_ICERIK}>{i.ad}</span>
                </th>
                {bolumler.map((y) => (
                  <td key={y} className={SAYI}>
                    {hucre(i, y)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </Tablo>
      )}
      {secili.tur !== "kisi" && (
        <p className="text-body-sm text-muted-foreground">
          Parantez içindeki sayı, ortalamaya giren katılımcı sayısıdır.
        </p>
      )}
    </section>
  );
}
