"use client";

import { useState } from "react";

import { KayanSecim } from "@/components/KayanSecim";
import { Ikon } from "@/components/Ikon";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";

import {
  degerlendiriciKirilimi,
  ekipListesi,
  genelOzet,
  guncelIsaretler,
  ILERLEMEYEN_METINLERI as M,
  ISARET_ADLARI,
  KAYNAK_ADLARI,
  katilimciListesi,
  kisininYaDaEkibinIsaretleri,
  programListesi,
  yetkinlikteEkipler,
  yetkinlikteKatilimcilar,
  type IlerlemeGirdisi,
  type Isaret,
  type TurFiltresi,
} from "./ilerlemeyen-yetkinlikler";

// İlerlemeyen yetkinlikler görünümü · E5-T07 (US-5.4.1–5.4.7). Kurallar
// ilerlemeyen-yetkinlikler.ts'te. Veri E5-T06'nın işaretlerinden gelir; panel
// bağlantısı E5-T01/T02/T06 dev'e girince yapılır.

type Sekme = "program" | "ekip" | "katilimci";

const SEKMELER: [Sekme, string][] = [
  ["program", "Program"],
  ["ekip", "Ekipler"],
  ["katilimci", "Katılımcılar"],
];

const FILTRELER: [TurFiltresi, string][] = [
  ["hepsi", "Hepsi"],
  ["ilerleme_yok", ISARET_ADLARI.ilerleme_yok],
  ["geriledi", ISARET_ADLARI.geriledi],
];

const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";

const sayi = (n: number) =>
  n.toLocaleString("tr-TR", {
    maximumFractionDigits: 2,
    signDisplay: "exceptZero",
  });

function Dugme({
  secili,
  onClick,
  children,
}: {
  secili: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={secili}
      onClick={onClick}
      className={`inline-flex min-h-8 items-center rounded-full px-4 py-1 text-body-sm font-medium transition-[background-color,color,box-shadow] duration-200 ease-out motion-reduce:transition-none ${
        secili
          ? "bg-card font-semibold text-foreground shadow-card"
          : "text-muted-foreground hover:bg-card/60 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function TurRozeti({ i }: { i: Isaret }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-body-sm whitespace-nowrap text-foreground ${i.tur === "geriledi" ? "bg-destructive-subtle nokta-destructive" : "bg-warning-subtle nokta-warning"}`}
    >
      {ISARET_ADLARI[i.tur]}
    </span>
  );
}

/** İşaret satırı: ad, tür, kaç dönemdir, kaynak, eşik ve değişim. */
function IsaretSatiri({
  i,
  ad,
  secili,
  sec,
}: {
  i: Isaret;
  ad: string;
  secili: boolean;
  sec: () => void;
}) {
  return (
    <tr
      className={`${SATIR} motion-safe:animate-belir [&>*]:border-b [&>*]:border-border [&>*]:px-3 [&>*]:py-3 ${secili ? "bg-primary/6" : ""}`}
    >
      <th scope="row" className={`text-left font-normal ${ILK_HUCRE}`}>
        <span className={`flex items-center gap-2 ${ILK_HUCRE_ICERIK}`}>
          <button
            type="button"
            onClick={sec}
            aria-pressed={secili}
            className="rounded-sm text-left font-medium text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
          >
            {ad}
          </button>
        </span>
      </th>
      <td>
        <TurRozeti i={i} />
      </td>
      <td
        className={
          i.ardisikDonem > 1
            ? "font-semibold text-foreground"
            : "text-muted-foreground"
        }
      >
        {M.ardisik(i.ardisikDonem)}
      </td>
      <td className="text-muted-foreground">{KAYNAK_ADLARI[i.kaynak]}</td>
      <td className="text-right whitespace-nowrap tabular-nums">
        {sayi(i.degisim)}{" "}
        <span className="text-body-sm text-muted-foreground">
          (eşik {sayi(i.esik)}
          {i.varsayilanEsik ? `, ${M.varsayilanEsik}` : ""})
        </span>
      </td>
    </tr>
  );
}

function IsaretTablosu({
  liste,
  ad,
  secili,
  sec,
  baslik,
}: {
  liste: readonly Isaret[];
  ad: (i: Isaret) => string;
  secili: Isaret | null;
  sec: (i: Isaret) => void;
  baslik: string;
}) {
  if (liste.length === 0)
    return (
      <p className="text-body-md text-muted-foreground">
        Bu seçimde işaretli yetkinlik yok.
      </p>
    );
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full border-separate border-spacing-0 text-left text-body-md">
        <caption className="sr-only">{baslik}</caption>
        <thead>
          <tr className="bg-krem">
            <th scope="col" className={BASLIK}>
              Ad
            </th>
            <th scope="col" className={BASLIK}>
              Durum
            </th>
            <th scope="col" className={BASLIK}>
              Süre
            </th>
            <th scope="col" className={BASLIK}>
              Karşılaştırma
            </th>
            <th scope="col" className={`${BASLIK} text-right`}>
              Değişim
            </th>
          </tr>
        </thead>
        <tbody>
          {liste.map((i) => (
            <IsaretSatiri
              key={[i.duzey, i.ekipId, i.katilimciId, i.yetkinlikId].join("|")}
              i={i}
              ad={ad(i)}
              secili={secili === i}
              sec={() => sec(i)}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function OzetKarti({
  sira,
  etiket,
  deger,
  ac,
}: {
  sira: number;
  etiket: string;
  deger: number;
  ac: () => void;
}) {
  return (
    <button
      type="button"
      onClick={ac}
      style={{ animationDelay: `${sira * 60}ms` }}
      className="bento-kart relative isolate flex flex-col items-start gap-2 rounded-2xl border border-border bg-card p-3.5 text-left shadow-card transition-[translate,box-shadow] duration-200 ease-out before:absolute before:inset-0 before:-z-10 before:rounded-2xl before:bg-linear-to-br before:from-brand/5 before:to-brand/25 before:opacity-0 before:transition-opacity before:duration-200 before:ease-out hover:-translate-y-0.5 hover:shadow-md hover:before:opacity-100 motion-safe:animate-belir motion-reduce:transition-none motion-reduce:before:transition-none"
    >
      <span className="rounded-full bg-brand px-2.5 py-0.5 font-heading text-heading-sm text-primary-foreground">
        {etiket}
      </span>
      <span className="font-heading text-heading-lg text-foreground tabular-nums">
        {deger}
      </span>
    </button>
  );
}

export function IlerlemeyenYetkinlikler({ girdi }: { girdi: IlerlemeGirdisi }) {
  const isaretler = guncelIsaretler(girdi);
  const ozet = genelOzet(isaretler);

  const [sekme, setSekme] = useState<Sekme>("program");
  const [filtre, setFiltre] = useState<TurFiltresi>("hepsi");
  const [ekipId, setEkipId] = useState<string | null>(null);
  const [katilimciId, setKatilimciId] = useState<string | null>(null);
  const [yetkinlikId, setYetkinlikId] = useState<string | null>(null);
  const [siralama, setSiralama] = useState<"ad" | "sayi">("ad");
  const [secili, setSecili] = useState<Isaret | null>(null);

  if (isaretler.length === 0) {
    return <p className="text-body-md text-muted-foreground">{M.hicYok}</p>;
  }

  const ac = (s: Sekme, f: TurFiltresi) => {
    setSekme(s);
    setFiltre(f);
    setEkipId(null);
    setKatilimciId(null);
    setYetkinlikId(null);
    setSecili(null);
  };

  const yetkinlikSec = (i: Isaret) => {
    setSecili(i);
    setYetkinlikId(i.yetkinlikId);
  };

  const ekipler = ekipListesi(isaretler);
  const katilimcilar = katilimciListesi(isaretler, siralama);

  return (
    <section
      aria-labelledby="ilerlemeyen-baslik"
      className="flex flex-col gap-4"
    >
      <h2
        id="ilerlemeyen-baslik"
        className="flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:rounded-full before:bg-primary"
      >
        {M.baslik}
      </h2>

      <div
        aria-live="polite"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6"
      >
        <OzetKarti
          sira={0}
          etiket="İlerleme yok · yetkinlik"
          deger={ozet.yetkinlik.ilerlemeYok}
          ac={() => ac("program", "ilerleme_yok")}
        />
        <OzetKarti
          sira={1}
          etiket="Geriledi · yetkinlik"
          deger={ozet.yetkinlik.geriledi}
          ac={() => ac("program", "geriledi")}
        />
        <OzetKarti
          sira={2}
          etiket="İlerleme yok · ekip"
          deger={ozet.ekip.ilerlemeYok}
          ac={() => ac("ekip", "ilerleme_yok")}
        />
        <OzetKarti
          sira={3}
          etiket="Geriledi · ekip"
          deger={ozet.ekip.geriledi}
          ac={() => ac("ekip", "geriledi")}
        />
        <OzetKarti
          sira={4}
          etiket="İlerleme yok · katılımcı"
          deger={ozet.katilimci.ilerlemeYok}
          ac={() => ac("katilimci", "ilerleme_yok")}
        />
        <OzetKarti
          sira={5}
          etiket="Geriledi · katılımcı"
          deger={ozet.katilimci.geriledi}
          ac={() => ac("katilimci", "geriledi")}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <KayanSecim
          as="div"
          role="group"
          aria-label="Düzey"
          className="inline-flex w-fit flex-wrap items-center gap-1 rounded-full bg-muted p-1"
        >
          {SEKMELER.map(([s, ad]) => (
            <Dugme key={s} secili={sekme === s} onClick={() => ac(s, filtre)}>
              {ad}{" "}
              <span className="tabular-nums text-muted-foreground">
                ({ozet.duzeyler[s].ilerlemeYok} / {ozet.duzeyler[s].geriledi})
              </span>
            </Dugme>
          ))}
        </KayanSecim>
        <KayanSecim
          as="div"
          role="group"
          aria-label="Durum"
          className="inline-flex w-fit flex-wrap items-center gap-1 rounded-full bg-muted p-1"
        >
          {FILTRELER.map(([f, ad]) => (
            <Dugme key={f} secili={filtre === f} onClick={() => setFiltre(f)}>
              {ad}
            </Dugme>
          ))}
        </KayanSecim>
      </div>
      <p className="text-body-sm text-muted-foreground">
        Düzey düğmelerindeki sayılar: ilerleme yok / geriledi.
      </p>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_22rem]">
        <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4">
          {sekme !== "program" &&
            (yetkinlikId !== null ||
              ekipId !== null ||
              katilimciId !== null) && (
              <button
                type="button"
                onClick={() => ac(sekme, filtre)}
                className="inline-flex h-8 items-center gap-1 self-start rounded-full border border-border bg-card px-3 text-body-sm font-medium text-foreground transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-muted motion-reduce:transition-none"
              >
                ← {sekme === "ekip" ? "Ekip listesine" : "Katılımcı listesine"}{" "}
                dön
              </button>
            )}
          {sekme === "program" && (
            <IsaretTablosu
              baslik="Program düzeyinde işaretli yetkinlikler"
              liste={programListesi(isaretler, filtre)}
              ad={(i) => i.yetkinlikAdi}
              secili={secili}
              sec={yetkinlikSec}
            />
          )}

          {sekme === "ekip" && (
            <>
              <ul className="flex flex-wrap gap-1 rounded-2xl bg-muted p-1">
                {ekipler.map((e) => (
                  <li key={e.ekipId}>
                    <Dugme
                      secili={ekipId === e.ekipId}
                      onClick={() => {
                        setEkipId(e.ekipId);
                        setYetkinlikId(null);
                        setSecili(null);
                      }}
                    >
                      {e.ekipAdi}{" "}
                      <span className="tabular-nums">
                        · {e.ilerlemeYok} ilerleme yok
                      </span>
                      {e.geriledi > 0 && (
                        <span className="tabular-nums">
                          {" "}
                          · {e.geriledi} geriledi
                        </span>
                      )}
                    </Dugme>
                  </li>
                ))}
              </ul>
              {yetkinlikId !== null ? (
                <IsaretTablosu
                  baslik="Seçilen yetkinlikte ilerlemeyen ekipler"
                  liste={yetkinlikteEkipler(isaretler, yetkinlikId, filtre)}
                  ad={(i) => `${i.ekipAdi ?? ""} · ${i.yetkinlikAdi}`}
                  secili={secili}
                  sec={setSecili}
                />
              ) : ekipId !== null ? (
                <IsaretTablosu
                  baslik="Seçilen ekibin işaretli yetkinlikleri"
                  liste={kisininYaDaEkibinIsaretleri(
                    isaretler,
                    { duzey: "ekip", ekipId },
                    filtre,
                  )}
                  ad={(i) => i.yetkinlikAdi}
                  secili={secili}
                  sec={yetkinlikSec}
                />
              ) : (
                <p className="text-body-md text-muted-foreground">
                  Bir ekip seçin. Yetkinliğe tıklayınca o yetkinlikte
                  ilerlemeyen bütün ekipler görünür.
                </p>
              )}
            </>
          )}

          {sekme === "katilimci" && (
            <>
              {yetkinlikId !== null ? (
                yetkinlikteKatilimcilar(isaretler, yetkinlikId, filtre).map(
                  (g) => (
                    <IsaretTablosu
                      key={g.ekipId ?? ""}
                      baslik={`${g.ekipAdi}: seçilen yetkinlikte ilerlemeyen katılımcılar`}
                      liste={g.katilimcilar}
                      ad={(i) => `${g.ekipAdi} · ${i.katilimciAdi ?? ""}`}
                      secili={secili}
                      sec={setSecili}
                    />
                  ),
                )
              ) : katilimciId !== null ? (
                <IsaretTablosu
                  baslik="Seçilen katılımcının işaretli yetkinlikleri"
                  liste={kisininYaDaEkibinIsaretleri(
                    isaretler,
                    { duzey: "katilimci", katilimciId },
                    filtre,
                  )}
                  ad={(i) => i.yetkinlikAdi}
                  secili={secili}
                  sec={yetkinlikSec}
                />
              ) : (
                <>
                  <KayanSecim
                    as="div"
                    role="group"
                    aria-label="Sıralama"
                    className="inline-flex w-fit gap-1 rounded-full bg-muted p-1"
                  >
                    <Dugme
                      secili={siralama === "ad"}
                      onClick={() => setSiralama("ad")}
                    >
                      Ada göre
                    </Dugme>
                    <Dugme
                      secili={siralama === "sayi"}
                      onClick={() => setSiralama("sayi")}
                    >
                      Yetkinlik sayısına göre
                    </Dugme>
                  </KayanSecim>
                  <ul className="flex flex-col divide-y divide-border">
                    {katilimcilar.map((k) => (
                      <li key={k.katilimciId} className="py-2.5">
                        <button
                          type="button"
                          onClick={() => setKatilimciId(k.katilimciId)}
                          className="rounded-sm text-left font-medium text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
                        >
                          {k.katilimciAdi}
                        </button>{" "}
                        <span className="text-body-sm text-muted-foreground tabular-nums">
                          {k.ekipAdi ? `${k.ekipAdi} · ` : ""}
                          {k.yetkinlikSayisi} yetkinlik
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </div>

        {secili && (
          <aside
            aria-labelledby="kirilim-baslik"
            className="flex flex-col gap-3 rounded-2xl border border-border bg-krem p-4 motion-safe:animate-belir"
          >
            <h3
              id="kirilim-baslik"
              className="font-heading text-heading-sm text-foreground"
            >
              {secili.yetkinlikAdi} · değerlendirici türüne göre
            </h3>
            <p className="text-body-sm text-muted-foreground">
              <TurRozeti i={secili} /> · {M.ardisik(secili.ardisikDonem)} ·{" "}
              {KAYNAK_ADLARI[secili.kaynak]}
            </p>
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-body-md">
              {degerlendiriciKirilimi(girdi, secili).map((k) => (
                <div key={k.degerlendirici} className="contents">
                  <dt className="text-muted-foreground">{k.ad}</dt>
                  <dd className="text-right tabular-nums">
                    {k.degisim === null ? (
                      <span className="text-muted-foreground">{M.puanYok}</span>
                    ) : (
                      <>
                        {sayi(k.degisim)}
                        {k.esikAltinda && (
                          <span className="ms-2 rounded-full bg-warning-subtle px-2.5 py-0.5 text-body-sm text-foreground nokta-warning">
                            {M.esikAltinda}
                          </span>
                        )}
                      </>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <button
              type="button"
              onClick={() => {
                setSecili(null);
              }}
              className="inline-flex h-8 items-center gap-1.5 self-start rounded-full border border-border bg-card ps-2.5 pe-3.5 text-body-sm font-medium text-foreground transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-muted motion-reduce:transition-none"
            >
              <Ikon ad="kapat" />
              Kapat
            </button>
          </aside>
        )}
      </div>
    </section>
  );
}
