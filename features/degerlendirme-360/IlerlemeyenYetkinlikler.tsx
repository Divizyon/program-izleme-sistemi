"use client";

import { useState } from "react";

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
      className={
        secili
          ? "rounded-sm bg-nav-active px-3 py-1.5 text-body-md font-semibold text-foreground"
          : "rounded-sm px-3 py-1.5 text-body-md text-muted-foreground hover:bg-muted hover:text-foreground"
      }
    >
      {children}
    </button>
  );
}

function TurRozeti({ i }: { i: Isaret }) {
  return (
    <span
      className={`text-body-sm ${i.tur === "geriledi" ? "nokta-destructive" : "nokta-warning"}`}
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
      className={`border-b border-border ${secili ? "bg-nav-active" : "hover:bg-muted"}`}
    >
      <th scope="row" className="px-2 py-1.5 text-left font-normal">
        <button
          type="button"
          onClick={sec}
          aria-pressed={secili}
          className="text-left font-medium underline decoration-primary underline-offset-2 hover:decoration-2"
        >
          {ad}
        </button>
      </th>
      <td className="px-2 py-1.5">
        <TurRozeti i={i} />
      </td>
      <td
        className={`px-2 py-1.5 ${i.ardisikDonem > 1 ? "font-semibold" : "text-muted-foreground"}`}
      >
        {M.ardisik(i.ardisikDonem)}
      </td>
      <td className="px-2 py-1.5 text-muted-foreground">
        {KAYNAK_ADLARI[i.kaynak]}
      </td>
      <td className="px-2 py-1.5 text-right tabular-nums">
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
    <table className="w-full text-body-md">
      <caption className="sr-only">{baslik}</caption>
      <thead className="text-label text-muted-foreground">
        <tr className="border-b border-border text-left">
          <th scope="col" className="px-2 py-1.5">
            Ad
          </th>
          <th scope="col" className="px-2 py-1.5">
            Durum
          </th>
          <th scope="col" className="px-2 py-1.5">
            Süre
          </th>
          <th scope="col" className="px-2 py-1.5">
            Karşılaştırma
          </th>
          <th scope="col" className="px-2 py-1.5 text-right">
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
  );
}

function OzetKarti({
  etiket,
  deger,
  ac,
}: {
  etiket: string;
  deger: number;
  ac: () => void;
}) {
  return (
    <button
      type="button"
      onClick={ac}
      className="flex min-w-36 flex-col gap-1 rounded-md border border-border bg-card p-4 text-left shadow-card hover:bg-muted"
    >
      <span className="text-label text-muted-foreground">{etiket}</span>
      <span className="font-heading text-display tabular-nums">{deger}</span>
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
      <h2 id="ilerlemeyen-baslik" className="font-heading text-heading-md">
        {M.baslik}
      </h2>

      <div aria-live="polite" className="flex flex-wrap gap-4">
        <OzetKarti
          etiket="İlerleme yok · yetkinlik"
          deger={ozet.yetkinlik.ilerlemeYok}
          ac={() => ac("program", "ilerleme_yok")}
        />
        <OzetKarti
          etiket="Geriledi · yetkinlik"
          deger={ozet.yetkinlik.geriledi}
          ac={() => ac("program", "geriledi")}
        />
        <OzetKarti
          etiket="İlerleme yok · ekip"
          deger={ozet.ekip.ilerlemeYok}
          ac={() => ac("ekip", "ilerleme_yok")}
        />
        <OzetKarti
          etiket="Geriledi · ekip"
          deger={ozet.ekip.geriledi}
          ac={() => ac("ekip", "geriledi")}
        />
        <OzetKarti
          etiket="İlerleme yok · katılımcı"
          deger={ozet.katilimci.ilerlemeYok}
          ac={() => ac("katilimci", "ilerleme_yok")}
        />
        <OzetKarti
          etiket="Geriledi · katılımcı"
          deger={ozet.katilimci.geriledi}
          ac={() => ac("katilimci", "geriledi")}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Düzey"
          className="inline-flex gap-1 rounded-md border border-border bg-card p-1"
        >
          {SEKMELER.map(([s, ad]) => (
            <Dugme key={s} secili={sekme === s} onClick={() => ac(s, filtre)}>
              {ad}{" "}
              <span className="tabular-nums text-muted-foreground">
                ({ozet.duzeyler[s].ilerlemeYok} / {ozet.duzeyler[s].geriledi})
              </span>
            </Dugme>
          ))}
        </div>
        <div
          role="group"
          aria-label="Durum"
          className="inline-flex gap-1 rounded-md border border-border bg-card p-1"
        >
          {FILTRELER.map(([f, ad]) => (
            <Dugme key={f} secili={filtre === f} onClick={() => setFiltre(f)}>
              {ad}
            </Dugme>
          ))}
        </div>
      </div>
      <p className="text-body-sm text-muted-foreground">
        Düzey düğmelerindeki sayılar: ilerleme yok / geriledi.
      </p>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_22rem]">
        <div className="flex min-w-0 flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card">
          {sekme !== "program" &&
            (yetkinlikId !== null ||
              ekipId !== null ||
              katilimciId !== null) && (
              <button
                type="button"
                onClick={() => ac(sekme, filtre)}
                className="self-start text-body-sm underline underline-offset-2"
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
              <ul className="flex flex-wrap gap-2">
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
                  <div
                    role="group"
                    aria-label="Sıralama"
                    className="inline-flex w-fit gap-1"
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
                  </div>
                  <ul className="flex flex-col divide-y divide-border">
                    {katilimcilar.map((k) => (
                      <li key={k.katilimciId} className="py-1.5">
                        <button
                          type="button"
                          onClick={() => setKatilimciId(k.katilimciId)}
                          className="text-left underline decoration-primary underline-offset-2 hover:decoration-2"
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
            className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card"
          >
            <h3 id="kirilim-baslik" className="font-heading text-heading-sm">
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
                          <span className="ml-2 text-body-sm nokta-warning">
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
              className="self-start text-body-sm underline underline-offset-2"
            >
              Kapat
            </button>
          </aside>
        )}
      </div>
    </section>
  );
}
