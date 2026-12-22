"use client";

import { formatOran } from "@/lib/devam";
import { turGrubuBilgisi } from "@/lib/etkinlik-turu";

import { PdfPenceresi, type KagitBoyutu } from "./PdfPenceresi";
import {
  DOKUM_DURUMLARI,
  type AylikRaporModeli,
  type DokumSatiri,
} from "./model";

// Aylık raporun PDF sayfaları (Aylık rapor V1, tuvaldeki "PDF önizleme").
// Pencere ve indirme PdfPenceresi'nde.

/** İlk sayfada özet bölümlerinin altına sığan ve sonraki sayfalara sığan satır. */
const SATIR_SINIRI: Record<KagitBoyutu, { ilk: number; sonraki: number }> = {
  A4: { ilk: 14, sonraki: 34 },
  A3: { ilk: 36, sonraki: 50 },
};

/** Etkinlik dökümünü sayfalara böler; ilk sayfa özetle paylaşılır. */
export function sayfalaraBol<T>(
  satirlar: readonly T[],
  boyut: KagitBoyutu,
): T[][] {
  const { ilk, sonraki } = SATIR_SINIRI[boyut];
  const sayfalar: T[][] = [satirlar.slice(0, ilk)];
  for (let i = ilk; i < satirlar.length; i += sonraki) {
    sayfalar.push(satirlar.slice(i, i + sonraki));
  }
  return sayfalar;
}

const KART_RENGI = [
  "bg-chart-1",
  "bg-chart-2",
  "bg-chart-7",
  "bg-chart-3",
] as const;
const EKIP_RENGI = [
  "bg-chart-1",
  "bg-chart-2",
  "bg-chart-3",
  "bg-chart-4",
  "bg-chart-5",
  "bg-chart-6",
] as const;
const DURUM_YAZISI: Record<DokumSatiri["durum"], string> = {
  gerceklesti: "nokta-success",
  planlandi: "nokta-notr",
  kayit_yok: "nokta-warning",
};

function farkMetni(fark: number | null) {
  if (fark === null) return "—";
  return fark > 0 ? `▲ +${fark} puan` : fark < 0 ? `▼ ${fark} puan` : "0 puan";
}

function Sayfa({
  model,
  hazirlanma,
  boyut,
  satirlar,
  no,
  toplam,
}: {
  model: AylikRaporModeli;
  hazirlanma: string;
  boyut: KagitBoyutu;
  satirlar: DokumSatiri[];
  no: number;
  toplam: number;
}) {
  const ilk = no === 1;
  return (
    <article
      className="pdf-kagit"
      data-boyut={boyut}
      aria-label={`Sayfa ${no} / ${toplam}`}
    >
      {ilk && (
        <>
          <div className="pdf-ust">
            <div>
              <div className="pdf-ust-etiket">DİVİZYON · PROGRAM İZLEME</div>
              <div className="pdf-ust-baslik">Aylık rapor</div>
              <div className="pdf-ust-ay">{model.baslik}</div>
            </div>
            <div className="pdf-ust-tarih">
              <span>Hazırlanma tarihi</span>
              <b>{hazirlanma}</b>
            </div>
          </div>
          <div className="pdf-kartlar">
            {model.kartlar.map((k, i) => (
              <div key={k.etiket} className="pdf-kart">
                <span
                  aria-hidden="true"
                  className={`pdf-kart-serit ${KART_RENGI[i] ?? "bg-chart-1"}`}
                />
                <span className="pdf-kucuk">{k.etiket}</span>
                <span className="pdf-kart-deger">
                  {k.deger ?? "Veri yok"}
                  {k.ek && <em>{k.ek}</em>}
                </span>
                {k.alt && <span className="pdf-kucuk">{k.alt}</span>}
              </div>
            ))}
          </div>
          <div className="pdf-iki">
            <div>
              <div className="pdf-bolum">Ekip karşılaştırması</div>
              {model.karsilastirma ? (
                <>
                  <div className="pdf-ekip pdf-baslik-satiri">
                    <span>Ekip</span>
                    <span>{model.karsilastirma.onceki}</span>
                    <span>{model.karsilastirma.son}</span>
                    <span>Fark</span>
                  </div>
                  {model.karsilastirma.satirlar.map((s, i) => (
                    <div key={s.id} className="pdf-ekip">
                      <span className="pdf-ad">
                        <i
                          className={
                            EKIP_RENGI[Math.min(i, EKIP_RENGI.length - 1)]
                          }
                        />
                        {s.ad}
                      </span>
                      <span>{formatOran(s.onceki)}</span>
                      <b>{formatOran(s.son)}</b>
                      <span>{farkMetni(s.fark)}</span>
                    </div>
                  ))}
                  <div className="pdf-ekip pdf-toplam">
                    <span className="pdf-ad">Program ortalaması</span>
                    <span>
                      {formatOran(model.karsilastirma.program.onceki)}
                    </span>
                    <b>{formatOran(model.karsilastirma.program.son)}</b>
                    <span>{farkMetni(model.karsilastirma.program.fark)}</span>
                  </div>
                </>
              ) : (
                <p className="pdf-kucuk">Veri yok</p>
              )}
            </div>
            <div>
              <div className="pdf-bolum">
                Planlanan ve gerçekleşen · {model.plan.gerceklesen} /{" "}
                {model.plan.planlanan}
              </div>
              {model.plan.turler.map((t) => {
                const renk = turGrubuBilgisi(t.kod).zemin;
                const doluluk =
                  t.planlanan === 0 ? 0 : (t.gerceklesen / t.planlanan) * 100;
                return (
                  <div key={t.kod} className="pdf-tur">
                    <div className="pdf-tur-satir">
                      <i className={renk} />
                      <span>{t.ad}</span>
                      <b>
                        {t.gerceklesen} / {t.planlanan}
                      </b>
                    </div>
                    <div className="pdf-tur-cubuk">
                      <i className={renk} style={{ width: `${doluluk}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      <div className={`pdf-bolum ${ilk ? "pdf-bolum-bosluk" : ""}`}>
        {ilk ? "Etkinlik dökümü" : "Etkinlik dökümü (devam)"}
      </div>
      <div className="pdf-etkinlik pdf-baslik-satiri">
        <span>Tarih</span>
        <span>Saat</span>
        <span>Etkinlik</span>
        <span>Durum</span>
      </div>
      {satirlar.length === 0 && ilk && (
        <p className="pdf-kucuk">Bu ay planlanan etkinlik yok.</p>
      )}
      {satirlar.map((s) => (
        <div key={s.id} className="pdf-etkinlik">
          <span>{s.gun}</span>
          <span>{s.saat}</span>
          <span className="pdf-ad">
            <i className={turGrubuBilgisi(s.turGrubu).zemin} />
            {s.ad}
          </span>
          <span className={`pdf-durum ${DURUM_YAZISI[s.durum]}`}>
            {DOKUM_DURUMLARI.find((d) => d.kod === s.durum)?.ad}
          </span>
        </div>
      ))}

      <div className="pdf-alt">
        <span>Program İzleme · Aylık rapor · {model.baslik}</span>
        <span>
          Sayfa {no} / {toplam}
        </span>
      </div>
    </article>
  );
}

function Sayfalar(props: {
  model: AylikRaporModeli;
  hazirlanma: string;
  boyut: KagitBoyutu;
}) {
  const sayfalar = sayfalaraBol(props.model.dokum, props.boyut);
  return sayfalar.map((satirlar, i) => (
    <Sayfa
      key={i}
      {...props}
      satirlar={satirlar}
      no={i + 1}
      toplam={sayfalar.length}
    />
  ));
}

export function PdfOnizleme({
  model,
  hazirlanma,
}: {
  model: AylikRaporModeli;
  /** "20.12.2026" */
  hazirlanma: string;
}) {
  return (
    <PdfPenceresi
      altBaslik={`Aylık rapor · ${model.baslik}`}
      sayfaSayisi={(boyut) => sayfalaraBol(model.dokum, boyut).length}
      sayfalar={(boyut) => (
        <Sayfalar model={model} hazirlanma={hazirlanma} boyut={boyut} />
      )}
    />
  );
}
