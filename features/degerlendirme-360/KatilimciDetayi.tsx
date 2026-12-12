"use client";

import { useState } from "react";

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

const TABLO = "w-full text-left text-body-md";
const BASLIK = "py-2 pr-4 text-label text-muted-foreground";
const HUCRE = "py-2 pr-4";
const ALT_BASLIK = "text-label text-muted-foreground";
const ACIKLAMA = "text-body-md text-muted-foreground";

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
    <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
      <h2 className="text-heading-md">{M.baslik}</h2>
      {secenekler.length === 0 || id === null ? (
        <p className={ACIKLAMA}>{M.katilimciYok}</p>
      ) : (
        <>
          <label className="flex w-fit flex-col gap-1 text-label text-muted-foreground">
            Katılımcı
            <select
              value={id}
              onChange={(e) => setSeciliId(e.target.value)}
              className="min-w-72 rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring"
            >
              {secenekler.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.ekip ? `${s.ad} · ${s.ekip}` : s.ad}
                </option>
              ))}
            </select>
          </label>
          {detay && <Detay detay={detay} />}
        </>
      )}
    </section>
  );
}

export function Detay({ detay }: { detay: KatilimciDetayiVerisi }) {
  return (
    <div className="flex flex-col gap-6" aria-live="polite">
      <div className="flex flex-col gap-2">
        <h3 className={ALT_BASLIK}>Değerlendirici türüne göre puanlar</h3>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
          {detay.turPuanlari.map((t) => (
            <div key={t.ad} className="flex flex-col gap-1">
              <dt className={ALT_BASLIK}>{t.ad}</dt>
              <dd className="text-body-md tabular-nums">{hucreYaz(t.puan)}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex flex-col gap-2">
        <h3 className={ALT_BASLIK}>Genel dönem puanı</h3>
        <p className="text-heading-md tabular-nums">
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

      <div className="flex flex-col gap-2">
        <h3 className={ALT_BASLIK}>Yetkinlik puanları</h3>
        {detay.yetkinlikPuanlari.length === 0 ? (
          <p className={ACIKLAMA}>Kayıt yok.</p>
        ) : (
          <table className={TABLO}>
            <thead>
              <tr>
                {["Yetkinlik", "Puan", "Seviye"].map((b) => (
                  <th key={b} scope="col" className={BASLIK}>
                    {b}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {detay.yetkinlikPuanlari.map((s) => (
                <tr key={s.yetkinlik} className="border-t border-border">
                  <td className={HUCRE}>{s.yetkinlik}</td>
                  <td className={`${HUCRE} tabular-nums`}>{puanYaz(s.puan)}</td>
                  <td className={HUCRE}>{s.seviye}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <OzAlgi detay={detay} />

      {detay.kimKime !== null && detay.degerlendirenler !== null && (
        <KimKime
          kimKime={detay.kimKime}
          degerlendirenler={detay.degerlendirenler}
        />
      )}

      <div className="flex flex-col gap-2">
        <h3 className={ALT_BASLIK}>Açık uçlu cevaplar</h3>
        {detay.metinler.length === 0 ? (
          <p className={ACIKLAMA}>Kayıt yok.</p>
        ) : (
          <>
            <table className={TABLO}>
              <thead>
                <tr>
                  {["Değerlendirici", "Yetkinlik", "Soru", "Cevap"].map((b) => (
                    <th key={b} scope="col" className={BASLIK}>
                      {b}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {detay.metinler.map((m, n) => (
                  <tr key={n} className="border-t border-border align-top">
                    <td className={HUCRE}>{m.rol}</td>
                    <td className={HUCRE}>{m.yetkinlik}</td>
                    <td className={HUCRE}>{m.soru}</td>
                    <td className={`${HUCRE} whitespace-pre-wrap`}>
                      {m.metin ?? (m.gizli ? M.akranYetersiz : "—")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
    <div className="flex flex-col gap-2">
      <h3 className={ALT_BASLIK}>Öz algı</h3>
      {detay.ozAlgi.length === 0 ? (
        <p className={ACIKLAMA}>Kayıt yok.</p>
      ) : (
        <>
          <table className={TABLO}>
            <thead>
              <tr>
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
                <tr key={s.yetkinlik} className="border-t border-border">
                  <td className={HUCRE}>{s.yetkinlik}</td>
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
          </table>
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
    <div className="flex flex-col gap-2">
      <h3 className={ALT_BASLIK}>Kim kime hangi puanı verdi</h3>
      {degerlendirenler.length === 0 ? (
        <p className={ACIKLAMA}>Kayıt yok.</p>
      ) : (
        <>
          <table className={TABLO}>
            <thead>
              <tr>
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
                  <tr
                    key={`${y.yetkinlik}-${n}`}
                    className="border-t border-border"
                  >
                    <td className={HUCRE}>{n === 0 ? y.yetkinlik : ""}</td>
                    <td className={HUCRE}>{s.degerlendiren}</td>
                    <td className={HUCRE}>{s.tur}</td>
                    <td className={`${HUCRE} tabular-nums`}>
                      {puanYaz(s.puan)}
                    </td>
                  </tr>
                )),
              )}
              {degerlendirenler.map((d, n) => (
                <tr key={`ortalama-${n}`} className="border-t border-border">
                  <td className={HUCRE}>{n === 0 ? "Ortalama" : ""}</td>
                  <td className={HUCRE}>{d.degerlendiren}</td>
                  <td className={HUCRE}>{d.tur}</td>
                  <td className={`${HUCRE} tabular-nums`}>
                    {puanYaz(d.ortalama)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
