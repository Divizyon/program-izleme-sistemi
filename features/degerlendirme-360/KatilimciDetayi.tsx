"use client";

import { useState, type ReactNode } from "react";

import { AcilirFiltre } from "@/components/AcilirFiltre";
import { GosterSatiri } from "@/components/GosterSatiri";
import { Ikon } from "@/components/Ikon";
import { SayacKarti } from "@/components/SayacKarti";
import { TekliSecimListesi } from "@/components/TekliSecimListesi";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";

import {
  KATILIMCI_DETAYI_METINLERI as M,
  katilimciDetayi,
  katilimciSecenekleri,
  type KatilimciDetayiVerisi,
  type PuanHucresi,
} from "./katilimci-detayi";
import type { DonemGorunumu, IliskiGorunumu } from "./okuma";

// 360'ın verdiği değer olduğu gibi gösterilir (yuvarlanmaz, PO 7 Aralık).
const puanBicimi = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 20,
});
const farkBicimi = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 20,
  signDisplay: "exceptZero",
});
const puanYaz = (p: number | null) => (p === null ? "—" : puanBicimi.format(p));

function farkYaz(fark: number | null): string {
  if (fark === null) return "—";
  const metin = farkBicimi.format(fark);
  if (fark > 0) return `${metin} (öz puan lehine)`;
  if (fark < 0) return `${metin} (diğerleri lehine)`;
  return metin;
}

function hucreYaz(h: PuanHucresi): string {
  if (h.tur === "akranYetersiz") return M.akranYetersiz;
  return h.tur === "yok" ? "—" : puanBicimi.format(h.deger);
}

const TABLO = "w-full border-separate border-spacing-0 text-left text-body-md";
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground";
const HUCRE = "border-b border-border px-3 py-3";
const ILK = `${HUCRE} ${ILK_HUCRE}`;
const ILK_ICERIK = `flex items-center gap-2 ${ILK_HUCRE_ICERIK}`;
const SATIR_SINIFI = `${SATIR} motion-safe:animate-belir`;
const ALT_BASLIK = "font-heading text-heading-sm text-foreground";
const ACIKLAMA = "text-body-sm text-muted-foreground";

function Tablo({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className={TABLO}>{children}</table>
    </div>
  );
}

function katilimciEtiketi(
  s: { ad: string; ekip: string | null } | undefined,
): string {
  if (!s) return "—";
  return s.ekip ? `${s.ad} · ${s.ekip}` : s.ad;
}

/**
 * Gelişim görünümünde katılımcı detayı (E5-T03). Seçili dönemin
 * katılımcılarından biri seçilir; puanlar, öz algı, kim kime (yalnız
 * Direktörlük) ve açık uçlu cevaplar gösterilir.
 */
export function KatilimciDetayi({
  donemler,
  iliskiler,
}: {
  donemler: readonly DonemGorunumu[];
  /** Yalnız Direktörlük; diğer rollerde null ve kim kime gösterilmez. */
  iliskiler: readonly IliskiGorunumu[] | null;
}) {
  const secenekler = katilimciSecenekleri(donemler);
  const [seciliId, setSeciliId] = useState<string | null>(null);
  const id =
    secenekler.find((s) => s.id === seciliId)?.id ?? secenekler[0]?.id ?? null;
  const detay = id === null ? null : katilimciDetayi(donemler, iliskiler, id);

  return (
    <section className="kart flex flex-col gap-5 border border-border bg-card p-5 shadow-card motion-safe:animate-belir">
      <h2 className="flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:bg-baslik-cizgi">
        {M.baslik}
      </h2>
      {secenekler.length === 0 || id === null ? (
        <p className={ACIKLAMA}>{M.katilimciYok}</p>
      ) : (
        <>
          {/* Katılımcı filtresi (deneme/ui-ux, ortak filtre kavramı): seçim
              "Göster" ile uygulanır; sayfa içi durumdur, adrese yazılmaz. */}
          <form
            key={id}
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget).get("katilimci");
              if (typeof d === "string") setSeciliId(d);
            }}
          >
            <AcilirFiltre
              etkinSayisi={id === secenekler[0].id ? 0 : 1}
              sol={
                <p className="inline-flex flex-wrap items-center gap-2 text-body-md text-muted-foreground">
                  Gösterilen:{" "}
                  <span className="inline-flex items-center gap-1.5 bg-muted px-3 py-1 text-body-sm font-medium text-foreground">
                    <Ikon
                      ad="ekip"
                      className="size-3.5 text-muted-foreground"
                    />
                    {katilimciEtiketi(secenekler.find((s) => s.id === id))}
                  </span>
                </p>
              }
            >
              <div className="flex flex-col gap-2 divide-y divide-border">
                <fieldset className="flex flex-col gap-2 pb-2">
                  <legend className="flex w-full items-center justify-between px-2 pb-2 font-heading text-heading-sm text-foreground">
                    Katılımcı
                    <span className="font-sans text-body-sm font-normal text-muted-foreground">
                      {secenekler.length} katılımcı
                    </span>
                  </legend>
                  <TekliSecimListesi
                    name="katilimci"
                    secili={id}
                    secenekler={secenekler.map((s) => ({
                      deger: s.id,
                      etiket: katilimciEtiketi(s),
                    }))}
                  />
                </fieldset>
                <GosterSatiri />
              </div>
            </AcilirFiltre>
          </form>
          {detay && <Detay detay={detay} />}
        </>
      )}
    </section>
  );
}

export function Detay({ detay }: { detay: KatilimciDetayiVerisi }) {
  return (
    <div className="flex flex-col gap-6" aria-live="polite">
      <div className="flex flex-col gap-3">
        <h3 className={ALT_BASLIK}>Değerlendirici türüne göre puanlar</h3>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {detay.turPuanlari.map((t, i) => (
            <SayacKarti
              key={t.ad}
              sira={i}
              etiket={t.ad}
              deger={hucreYaz(t.puan)}
            />
          ))}
        </dl>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className={ALT_BASLIK}>Genel dönem puanı</h3>
        <p className="font-heading text-display text-foreground tabular-nums">
          {hucreYaz(detay.genelPuan)}
        </p>
        {detay.akranEsigiAltinda && (
          <p className={ACIKLAMA}>
            Bu katılımcıyı üçten az akran değerlendirdi: akran puanı ve genel
            dönem puanı gösterilmez, akran puanını açığa çıkaran fark ve etiket
            de gösterilmez. Öz, mentor ve program yürütücüsü puanları görünür.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <h3 className={ALT_BASLIK}>Yetkinlik puanları</h3>
        {detay.yetkinlikPuanlari.length === 0 ? (
          <p className={ACIKLAMA}>Kayıt yok.</p>
        ) : (
          <Tablo>
            <thead>
              <tr className="bg-krem">
                {["Yetkinlik", "Puan", "Seviye"].map((b) => (
                  <th key={b} scope="col" className={BASLIK}>
                    {b}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {detay.yetkinlikPuanlari.map((s) => (
                <tr key={s.yetkinlik} className={SATIR_SINIFI}>
                  <td className={ILK}>
                    <span className={ILK_ICERIK}>{s.yetkinlik}</span>
                  </td>
                  <td className={`${HUCRE} tabular-nums`}>{puanYaz(s.puan)}</td>
                  <td className={HUCRE}>{s.seviye}</td>
                </tr>
              ))}
            </tbody>
          </Tablo>
        )}
      </div>

      <OzAlgi detay={detay} />

      {detay.kimKime !== null && detay.degerlendirenler !== null && (
        <KimKime
          kimKime={detay.kimKime}
          degerlendirenler={detay.degerlendirenler}
        />
      )}

      <div className="flex flex-col gap-3">
        <h3 className={ALT_BASLIK}>Açık uçlu cevaplar</h3>
        {detay.metinler.length === 0 ? (
          <p className={ACIKLAMA}>Kayıt yok.</p>
        ) : (
          <>
            <Tablo>
              <thead>
                <tr className="bg-krem">
                  {["Değerlendirici", "Yetkinlik", "Soru", "Cevap"].map((b) => (
                    <th key={b} scope="col" className={BASLIK}>
                      {b}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {detay.metinler.map((m, n) => (
                  <tr key={n} className={`${SATIR_SINIFI} align-top`}>
                    <td className={ILK}>
                      <span className={ILK_ICERIK}>{m.rol}</span>
                    </td>
                    <td className={HUCRE}>{m.yetkinlik}</td>
                    <td className={HUCRE}>{m.soru}</td>
                    <td className={`${HUCRE} whitespace-pre-wrap`}>
                      {m.metin ?? (m.gizli ? M.akranYetersiz : "—")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Tablo>
            <p className={ACIKLAMA}>
              Cevaplar puana, değişime ve ilerleme hesaplarına girmez.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function OzAlgi({ detay }: { detay: KatilimciDetayiVerisi }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className={ALT_BASLIK}>Öz algı</h3>
      {detay.ozAlgi.length === 0 ? (
        <p className={ACIKLAMA}>Kayıt yok.</p>
      ) : (
        <>
          <Tablo>
            <thead>
              <tr className="bg-krem">
                {[
                  "Yetkinlik",
                  "Öz puan",
                  "Diğerlerinin ortalaması",
                  "Fark",
                  "Öz algı etiketi",
                ].map((b) => (
                  <th key={b} scope="col" className={BASLIK}>
                    {b}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {detay.ozAlgi.map((s) => (
                <tr key={s.yetkinlik} className={SATIR_SINIFI}>
                  <td className={ILK}>
                    <span className={ILK_ICERIK}>{s.yetkinlik}</span>
                  </td>
                  <td className={`${HUCRE} tabular-nums`}>{puanYaz(s.oz)}</td>
                  <td className={`${HUCRE} tabular-nums`}>
                    {puanYaz(s.digerleri)}
                  </td>
                  <td className={`${HUCRE} tabular-nums`}>
                    {s.neden ?? farkYaz(s.fark)}
                  </td>
                  <td className={HUCRE}>
                    {s.neden !== null ? "—" : (s.etiket ?? "—")}
                  </td>
                </tr>
              ))}
            </tbody>
          </Tablo>
          <p className={ACIKLAMA}>
            Diğerleri: akran (ekip arkadaşı), mentor ve program yürütücüsü.
            Etiket 360&apos;ta hesaplanır: fark öz puan lehine 1,0 ya da daha
            fazlaysa “Kör nokta”, diğerleri lehine 1,0 ya da daha fazlaysa
            “Gizli güç”. Fark 1,0&apos;dan küçükse etiket yoktur. Etiket seviye
            ya da sıralama değildir.
          </p>
        </>
      )}
    </div>
  );
}

function KimKime({
  kimKime,
  degerlendirenler,
}: {
  kimKime: NonNullable<KatilimciDetayiVerisi["kimKime"]>;
  degerlendirenler: NonNullable<KatilimciDetayiVerisi["degerlendirenler"]>;
}) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className={ALT_BASLIK}>Kim kime hangi puanı verdi</h3>
      {degerlendirenler.length === 0 ? (
        <p className={ACIKLAMA}>Kayıt yok.</p>
      ) : (
        <>
          <Tablo>
            <thead>
              <tr className="bg-krem">
                {["Yetkinlik", "Değerlendiren", "Tür", "Puan"].map((b) => (
                  <th key={b} scope="col" className={BASLIK}>
                    {b}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {kimKime.flatMap((y) =>
                y.satirlar.map((s, n) => (
                  <tr key={`${y.yetkinlik}-${n}`} className={SATIR_SINIFI}>
                    <td className={ILK}>
                      <span className={ILK_ICERIK}>
                        {n === 0 ? y.yetkinlik : ""}
                      </span>
                    </td>
                    <td className={HUCRE}>{s.degerlendiren}</td>
                    <td className={HUCRE}>{s.tur}</td>
                    <td className={`${HUCRE} tabular-nums`}>
                      {puanYaz(s.puan)}
                    </td>
                  </tr>
                )),
              )}
              {degerlendirenler.map((d, n) => (
                <tr key={`ortalama-${n}`} className={SATIR_SINIFI}>
                  <td className={ILK}>
                    <span className={ILK_ICERIK}>
                      {n === 0 ? "Ortalama" : ""}
                    </span>
                  </td>
                  <td className={HUCRE}>{d.degerlendiren}</td>
                  <td className={HUCRE}>{d.tur}</td>
                  <td className={`${HUCRE} tabular-nums`}>
                    {puanYaz(d.ortalama)}
                  </td>
                </tr>
              ))}
            </tbody>
          </Tablo>
          <p className={ACIKLAMA}>
            Yalnız Direktörlük görür. Akran eşiği bu tabloda uygulanmaz.
            Değerlendirici kimliği ve puanı ekip ve program görünümlerinde yer
            almaz.
          </p>
        </>
      )}
    </div>
  );
}
