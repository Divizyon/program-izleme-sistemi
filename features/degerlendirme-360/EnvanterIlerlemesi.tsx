"use client";

import { useState } from "react";

import {
  type EnvanterIterasyonu,
  type EnvanterVerisi,
  PROGRAM_BASI_VERI_YOK,
  seciliIterasyonlar,
  type Yon,
  YON_METINLERI,
} from "@/lib/envanter-ilerlemesi";

const TABLO = "w-full text-left text-body-md";
const BASLIK = "py-2 pr-4 text-label text-muted-foreground";
const HUCRE = "py-2 pr-4";
const SAYI = "py-2 pr-4 tabular-nums";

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

function YonEtiketi({ yon }: { yon: Yon | null }) {
  if (yon === null) return <span>—</span>;
  return (
    <span className="inline-flex items-center gap-1">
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
    <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
      <header className="flex flex-col gap-1">
        <h2 className="text-heading-md">Envanter ilerlemesi</h2>
        <p className="text-body-md text-muted-foreground">
          Başlangıç envanteri ile bitiş envanteri arasındaki ilerleme. Katılımcı
          farkı 360°&apos;tan hazır gelir; ekip ve program ilerlemesi, katılımcı
          farklarının ortalamasıdır. Farkı olmayan katılımcı ortalamaya ve
          sayıya girmez.
        </p>
      </header>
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
      <p className="text-body-md">
        <span className="text-muted-foreground">İterasyon:</span> {secili.ad}
      </p>
      <ProgramTablosu iterasyon={secili} />
      <section className="flex flex-col gap-2">
        <h3 className="text-heading-sm">Programın başından bu yana</h3>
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
    <section className="flex flex-col gap-2">
      <h3 className="text-heading-sm">Program · dönem içi</h3>
      {iterasyon.program.length === 0 ? (
        <p className="text-body-md text-muted-foreground">
          Bu iterasyonda envanter sonucu yok.
        </p>
      ) : (
        <table className={TABLO}>
          <caption className="sr-only">
            Program düzeyinde yetkinlik başına envanter ilerlemesi
          </caption>
          <thead>
            <tr>
              <th scope="col" className={BASLIK}>
                Yetkinlik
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
              <tr key={p.yetkinlik} className="border-t border-border">
                <th scope="row" className={`${HUCRE} font-normal`}>
                  {p.yetkinlik}
                </th>
                <td className={SAYI}>{ortalamaYaz(p.ortalama)}</td>
                <td className={HUCRE}>
                  <YonEtiketi yon={p.yon} />
                </td>
                <td className={SAYI}>{p.katilimciSayisi} katılımcı</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function EkipTablosu({ iterasyon }: { iterasyon: EnvanterIterasyonu }) {
  const program = new Map(iterasyon.program.map((p) => [p.yetkinlik, p]));
  if (iterasyon.ekipler.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-heading-sm">Ekipler · dönem içi</h3>
      <table className={TABLO}>
        <caption className="sr-only">
          Ekip düzeyinde yetkinlik başına envanter ilerlemesi, program
          ortalamasıyla yan yana
        </caption>
        <thead>
          <tr>
            <th scope="col" className={BASLIK}>
              Ekip
            </th>
            <th scope="col" className={BASLIK}>
              Yetkinlik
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
            <tr
              key={`${e.ekip}|${e.yetkinlik}`}
              className="border-t border-border"
            >
              <th scope="row" className={`${HUCRE} font-normal`}>
                {e.ekip}
              </th>
              <td className={HUCRE}>{e.yetkinlik}</td>
              <td className={SAYI}>{ortalamaYaz(e.ortalama)}</td>
              <td className={SAYI}>{e.katilimciSayisi} katılımcı</td>
              <td className={SAYI}>
                {ortalamaYaz(program.get(e.yetkinlik)?.ortalama ?? null)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function KatilimciTablosu({ iterasyon }: { iterasyon: EnvanterIterasyonu }) {
  if (iterasyon.katilimcilar.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-heading-sm">Katılımcılar · dönem içi</h3>
      <table className={TABLO}>
        <caption className="sr-only">
          Katılımcı ve yetkinlik başına başlangıç ve bitiş envanteri
        </caption>
        <thead>
          <tr>
            <th scope="col" className={BASLIK}>
              Katılımcı
            </th>
            <th scope="col" className={BASLIK}>
              Ekip
            </th>
            <th scope="col" className={BASLIK}>
              Yetkinlik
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
            <tr
              key={`${k.kisiId}|${k.yetkinlik}`}
              className="border-t border-border"
            >
              <th scope="row" className={`${HUCRE} font-normal`}>
                {k.ad}
              </th>
              <td className={HUCRE}>{k.ekip ?? "—"}</td>
              <td className={HUCRE}>{k.yetkinlik}</td>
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
      </table>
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

  const yetkinlikler = [
    ...new Set(iterasyonlar.flatMap((i) => i.program.map((p) => p.yetkinlik))),
  ].sort((a, b) => a.localeCompare(b, "tr"));

  const hucre = (i: EnvanterIterasyonu, yetkinlik: string) => {
    if (secili.tur === "program") {
      const p = i.program.find((x) => x.yetkinlik === yetkinlik);
      return p ? `${ortalamaYaz(p.ortalama)} (${p.katilimciSayisi})` : "—";
    }
    if (secili.tur === "ekip") {
      const e = i.ekipler.find(
        (x) => x.ekip === secili.deger && x.yetkinlik === yetkinlik,
      );
      return e ? `${ortalamaYaz(e.ortalama)} (${e.katilimciSayisi})` : "—";
    }
    const k = i.katilimcilar.find(
      (x) => x.kisiId === secili.deger && x.yetkinlik === yetkinlik,
    );
    return k?.fark != null ? farkBicimi.format(k.fark) : "—";
  };

  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-heading-sm">İterasyonlar sırayla</h3>
      <label className="flex flex-col gap-1 text-label text-muted-foreground">
        Düzey
        <select
          value={duzeyAnahtari(secili)}
          onChange={(e) => setAnahtar(e.target.value)}
          className="w-fit rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring"
        >
          {duzeyler.map((d) => (
            <option key={duzeyAnahtari(d.duzey)} value={duzeyAnahtari(d.duzey)}>
              {d.etiket}
            </option>
          ))}
        </select>
      </label>
      {yetkinlikler.length === 0 ? (
        <p className="text-body-md text-muted-foreground">
          Bu iterasyonlarda envanter sonucu yok.
        </p>
      ) : (
        <table className={TABLO}>
          <caption className="sr-only">
            İterasyonlara göre envanter ilerlemesi; parantez içinde katılımcı
            sayısı
          </caption>
          <thead>
            <tr>
              <th scope="col" className={BASLIK}>
                İterasyon
              </th>
              {yetkinlikler.map((y) => (
                <th key={y} scope="col" className={BASLIK}>
                  {y}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {iterasyonlar.map((i) => (
              <tr key={i.iterasyonId} className="border-t border-border">
                <th scope="row" className={`${HUCRE} font-normal`}>
                  {i.ad}
                </th>
                {yetkinlikler.map((y) => (
                  <td key={y} className={SAYI}>
                    {hucre(i, y)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {secili.tur !== "kisi" && (
        <p className="text-body-sm text-muted-foreground">
          Parantez içindeki sayı, ortalamaya giren katılımcı sayısıdır.
        </p>
      )}
    </section>
  );
}
