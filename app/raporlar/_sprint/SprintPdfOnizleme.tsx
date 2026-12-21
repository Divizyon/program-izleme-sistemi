"use client";

import { formatOran } from "@/lib/devam";

import { PdfPenceresi, type KagitBoyutu } from "../_aylik/PdfPenceresi";
import { useYorum } from "./DirektorYorumu";
import { gunMetni, type SayiKarti, type SprintRaporuModeli } from "./model";
import { DURUM_ZEMINI, EKIP_DURUMU, KART_ZEMINI, ekipZemini } from "./renkler";

// Sprint raporunun PDF sayfaları (Sprint raporu V1, tuvaldeki "PDF önizleme").
// A4'te iki sayfa (1: başlık, plan, tamamlanma · 2: zaman, risk, ekip,
// kapanış), A3'te tek sayfa. Bölümler sayfanın boş yüksekliğine yayılır.

type Bolum =
  "ust" | "plan" | "tamamlanma" | "zaman" | "risk" | "ekip" | "kapanis";

const DUZEN: Record<KagitBoyutu, Bolum[][]> = {
  A4: [
    ["ust", "plan", "tamamlanma"],
    ["zaman", "risk", "ekip", "kapanis"],
  ],
  A3: [["ust", "plan", "tamamlanma", "zaman", "risk", "ekip", "kapanis"]],
};

/** A4'ün ilk sayfasına sığan epic satırı; fazlası "ve N epic daha". */
const EPIC_SINIRI = 8;

function Kartlar({ kartlar }: { kartlar: SayiKarti[] }) {
  return (
    <div
      className="pdf-kartlar"
      style={{ gridTemplateColumns: `repeat(${kartlar.length}, 1fr)` }}
    >
      {kartlar.map((k) => (
        <div key={k.etiket} className="pdf-kart">
          <span
            aria-hidden="true"
            className={`pdf-kart-serit ${KART_ZEMINI[k.renk]}`}
          />
          <span className="pdf-kucuk">{k.etiket}</span>
          <span className="pdf-kart-deger pdf-kart-deger-kucuk">
            {k.deger ?? "Veri yok"}
            {k.deger !== null && k.ek && <em>{k.ek}</em>}
          </span>
          <span className="pdf-kucuk">{k.alt}</span>
        </div>
      ))}
    </div>
  );
}

function Sayfa({
  model,
  hazirlanma,
  yorum,
  boyut,
  bolumler,
  no,
  toplam,
}: {
  model: SprintRaporuModeli;
  hazirlanma: string;
  yorum: string;
  boyut: KagitBoyutu;
  bolumler: Bolum[];
  no: number;
  toplam: number;
}) {
  const var_ = (b: Bolum) => bolumler.includes(b);
  const epicler = model.epicler.slice(0, EPIC_SINIRI);
  const kalanEpic = model.epicler.length - epicler.length;
  return (
    <article
      className="pdf-kagit"
      data-rapor="sprint"
      data-boyut={boyut}
      aria-label={`Sayfa ${no} / ${toplam}`}
    >
      {var_("ust") && (
        <div className="pdf-ust">
          <div>
            <div className="pdf-ust-etiket">DİVİZYON · PROGRAM İZLEME</div>
            <div className="pdf-ust-baslik">Sprint raporu</div>
            <div className="pdf-ust-ay">
              {model.baslik} · {model.aralik}
            </div>
          </div>
          <div className="pdf-ust-tarih">
            <span>Rapor tarihi</span>
            <b>{hazirlanma}</b>
          </div>
        </div>
      )}

      {var_("plan") && (
        <div className="pdf-sprint-bolum">
          <div className="pdf-bolum">Sprint hedefi ve plan</div>
          <Kartlar kartlar={model.plan} />
        </div>
      )}

      {var_("tamamlanma") && (
        <div className="pdf-sprint-bolum">
          <div className="pdf-bolum">Tamamlanma durumu</div>
          <Kartlar kartlar={model.tamamlanma} />
          <div className="pdf-alt-baslik">
            Durum dağılımı · {model.toplam} kart
          </div>
          <div className="pdf-yigin">
            {model.durumlar.map((d) => (
              <i
                key={d.ad}
                className={DURUM_ZEMINI[d.renk]}
                style={{ flexGrow: d.sayi }}
              />
            ))}
          </div>
          <div className="pdf-lejant">
            {model.durumlar.map((d) => (
              <div key={d.ad}>
                <i className={DURUM_ZEMINI[d.renk]} />
                <span>{d.ad}</span>
                <b>{d.sayi}</b>
              </div>
            ))}
          </div>
          <div className="pdf-alt-baslik">Epic bazında ve toplam ilerleme</div>
          {epicler.map((e) => (
            <div key={e.anahtar} className="pdf-tur">
              <div className="pdf-tur-satir">
                <i className={ekipZemini(e.ekipSirasi)} />
                <span>
                  {e.ad} · {e.kapanan} / {e.toplam}
                </span>
                <b>
                  {formatOran(
                    e.toplam === 0 ? null : (e.kapanan / e.toplam) * 100,
                  )}
                </b>
              </div>
              <div className="pdf-tur-cubuk">
                <i
                  className={ekipZemini(e.ekipSirasi)}
                  style={{
                    width: `${e.toplam === 0 ? 0 : (e.kapanan / e.toplam) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))}
          {kalanEpic > 0 && (
            <p className="pdf-kucuk">ve {kalanEpic} epic daha</p>
          )}
          <div className="pdf-tur">
            <div className="pdf-tur-satir">
              <i className="bg-foreground" />
              <span>
                <b>Toplam</b> · {model.tamamlanan} / {model.toplam}
              </span>
              <b>{formatOran(model.ilerleme)}</b>
            </div>
            <div className="pdf-tur-cubuk">
              <i
                className="bg-foreground"
                style={{ width: `${model.ilerleme ?? 0}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {var_("zaman") && (
        <div className="pdf-sprint-bolum">
          <div className="pdf-bolum">
            Zaman performansı ·{" "}
            {model.ortalamaGecikme === null
              ? "geciken iş yok"
              : `ortalama gecikme ${gunMetni(model.ortalamaGecikme)}`}
          </div>
          <Kartlar kartlar={model.zaman} />
        </div>
      )}

      {var_("risk") && (
        <div className="pdf-sprint-bolum">
          <div className="pdf-bolum">Risk ve engeller · Dış bağımlılıklar</div>
          <div className="pdf-satir pdf-baslik-satiri pdf-satir-iki">
            <span>Dış bağımlılık</span>
            <span>Bağımlı olunan taraf</span>
          </div>
          <div className="pdf-satir pdf-satir-iki">
            <span>Dış bağımlılık kaydı henüz tutulmuyor.</span>
            <span />
          </div>
        </div>
      )}

      {var_("ekip") && (
        <div className="pdf-sprint-bolum">
          <div className="pdf-bolum">Ekip görünümü</div>
          <div className="pdf-satir pdf-baslik-satiri pdf-satir-ekip">
            <span>Ekip</span>
            <span>US</span>
            <span>İlerleme</span>
            <span>Devam</span>
            <span>Durum</span>
          </div>
          {model.ekipler.map((e, i) => (
            <div key={e.anahtar} className="pdf-satir pdf-satir-ekip">
              <span className="pdf-ad">
                <i className={ekipZemini(i)} />
                {e.ad}
              </span>
              <span>
                {e.kapanan} / {e.toplam}
              </span>
              <b>{formatOran(e.ilerleme)}</b>
              <b>{formatOran(e.devam)}</b>
              <span className={`pdf-durum ${EKIP_DURUMU[e.durum].nokta}`}>
                {e.durum}
              </span>
            </div>
          ))}
          <div className="pdf-satir pdf-satir-ekip pdf-toplam">
            <span className="pdf-ad">Program ortalaması</span>
            <span>
              {model.tamamlanan} / {model.toplam}
            </span>
            <b>{formatOran(model.ilerleme)}</b>
            <b>{formatOran(model.programDevam)}</b>
            <span />
          </div>
          {model.geride.length > 0 && (
            <>
              <div className="pdf-alt-baslik">Geride kalan ekipler</div>
              {model.geride.map((g) => (
                <div key={g.ad} className="pdf-metin">
                  <b>{g.ad}</b> · {g.aciklama}
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {var_("kapanis") && (
        <div className="pdf-sprint-bolum">
          <div className="pdf-bolum">Sprint kapanışı</div>
          <Kartlar kartlar={model.kapanis} />
          <div className="pdf-alt-baslik">Direktör yorumu</div>
          <div className="pdf-yorum">{yorum}</div>
        </div>
      )}

      <div className="pdf-alt">
        <span>Program İzleme · Sprint raporu · {model.baslik}</span>
        <span>
          Sayfa {no} / {toplam}
        </span>
      </div>
    </article>
  );
}

export function SprintPdfOnizleme({
  model,
  hazirlanma,
}: {
  model: SprintRaporuModeli;
  /** "21.12.2026" */
  hazirlanma: string;
}) {
  const yorum = useYorum();
  return (
    <PdfPenceresi
      altBaslik={`Sprint raporu · ${model.baslik}`}
      sayfaSayisi={(boyut) => DUZEN[boyut].length}
      sayfalar={(boyut) =>
        DUZEN[boyut].map((bolumler, i) => (
          <Sayfa
            key={i}
            model={model}
            hazirlanma={hazirlanma}
            yorum={yorum}
            boyut={boyut}
            bolumler={bolumler}
            no={i + 1}
            toplam={DUZEN[boyut].length}
          />
        ))
      }
    />
  );
}
