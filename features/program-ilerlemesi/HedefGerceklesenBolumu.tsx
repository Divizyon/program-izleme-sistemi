import { CubukGrafik } from "@/components/CubukGrafik";
import { Ikon } from "@/components/Ikon";
import { SayacKarti } from "@/components/SayacKarti";
import { formatGun } from "@/lib/tarih";
import {
  HEDEF_GERCEKLESEN_METINLERI as M,
  type DagilimSatiri,
} from "@/lib/urun-hedef-gerceklesen";

import type { HedefGerceklesenVerisi } from "@/lib/hedef-gerceklesen-oku";

/**
 * Ürün hedefi bölümü (E6-T11 · F6.4 AC-02, AC-03, AC-05). Program İlerlemesi
 * ekranında Talep özetinin altında. Hedef ve gerçekleşen bütün program dönemi
 * içindir (sprint seçiminden bağımsız). Marketplace okunamazsa yalnızca bu
 * bölümde "Veri yok" yazar. Kişi gösterilmez; yalnızca sayılar.
 */
export function HedefGerceklesenBolumu({
  veri,
}: {
  veri: HedefGerceklesenVerisi;
}) {
  return (
    <section
      aria-labelledby="urun-hedefi-baslik"
      style={{ animationDelay: "120ms" }}
      className="flex flex-col gap-4 rounded-md border border-border bg-card p-5 shadow-card motion-safe:animate-belir"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h2
            id="urun-hedefi-baslik"
            className="flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:rounded-full before:bg-primary"
          >
            {M.baslik}
          </h2>
          {veri.durum === "tamam" && (
            <p className="text-body-sm text-muted-foreground">
              Program dönemi: {formatGun(veri.donem.baslangic)} –{" "}
              {formatGun(veri.donem.bitis)}
            </p>
          )}
        </div>
        {veri.durum === "tamam" && veri.sonGuncelleme && (
          <p className="inline-flex items-center gap-1.5 rounded-md bg-muted px-3 py-1 text-body-sm text-muted-foreground">
            <Ikon ad="yenile" className="size-3.5" />
            Son güncelleme:{" "}
            <span className="text-foreground tabular-nums">
              {veri.sonGuncelleme.durum === "var"
                ? veri.sonGuncelleme.zamanMetni
                : veri.sonGuncelleme.metin}
            </span>
          </p>
        )}
      </div>

      {veri.durum === "program_yok" ? (
        <p className="text-body-md text-muted-foreground">{M.programYok}</p>
      ) : veri.durum === "hata" || veri.bolum.durum === "veri_yok" ? (
        <p className="text-body-md text-muted-foreground">{M.veriYok}</p>
      ) : (
        <Icerik bolum={veri.bolum} />
      )}
    </section>
  );
}

function Icerik({
  bolum,
}: {
  bolum: Extract<
    Extract<HedefGerceklesenVerisi, { durum: "tamam" }>["bolum"],
    { durum: "tamam" }
  >;
}) {
  const yuzde = bolum.tamamlanmaYuzdesi;
  return (
    <>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SayacKarti
          sira={0}
          etiket="Hedef"
          deger={bolum.hedef ?? bolum.hedefMetni}
          ek={bolum.hedef !== null ? "ürün" : undefined}
        />
        <SayacKarti
          sira={1}
          etiket="Gerçekleşen"
          deger={bolum.gerceklesen}
          ek="ürün yayımlandı"
        />
        <SayacKarti
          sira={2}
          etiket="Tamamlanma"
          deger={yuzde === null ? "—" : `%${yuzde}`}
          ek={yuzde === null ? bolum.hedefMetni : "gerçekleşen ÷ hedef"}
        />
      </dl>

      {yuzde !== null && (
        <div
          role="progressbar"
          aria-label="Ürün hedefine göre tamamlanma"
          aria-valuenow={yuzde}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 w-full overflow-hidden rounded-md bg-muted"
        >
          <div
            className="h-full origin-left rounded-md bg-brand motion-safe:animate-dolum"
            style={{ width: `${Math.min(100, Math.max(0, yuzde))}%` }}
          />
        </div>
      )}

      {bolum.gerceklesen === 0 ? (
        <p className="text-body-md text-muted-foreground">
          Bu program döneminde henüz yayımlanmış ürün yok.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Dagilim baslik="Sprinte göre" satirlar={bolum.dagilimlar.sprint} />
          <Dagilim baslik="Ekibe göre" satirlar={bolum.dagilimlar.ekip} />
          <Dagilim
            baslik="Olgunluğa göre"
            satirlar={bolum.dagilimlar.olgunluk}
          />
        </div>
      )}

      <p className="flex items-start gap-2 text-body-sm text-muted-foreground">
        <Ikon ad="bilgi" className="mt-0.5 size-4 shrink-0" />
        <span>
          Gerçekleşen: ilk yayın tarihi program dönemine düşen, yayımlanmış
          ürünler. Ekip, ürün üyelerinin bugünkü ekibidir; Ekip projesi ve
          Partner projesi “{M.bireysel}” sayılır.
          {bolum.tarihsizUrunSayisi > 0 &&
            ` ${bolum.tarihsizUrunSayisi} ürünün yayın tarihi eksik olduğu için sayılmadı.`}
        </span>
      </p>
    </>
  );
}

function Dagilim({
  baslik,
  satirlar,
}: {
  baslik: string;
  satirlar: readonly DagilimSatiri[];
}) {
  return (
    <div className="flex flex-col gap-3 self-start">
      <table className="w-full text-left text-body-md">
        <caption className="pb-2 text-left font-heading text-heading-sm text-foreground">
          {baslik}
        </caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Grup</th>
            <th scope="col">Ürün sayısı</th>
          </tr>
        </thead>
        <tbody>
          {satirlar.map((s) => (
            <tr key={s.anahtar} className="border-b border-border">
              <th
                scope="row"
                className={`py-1.5 pr-3 font-normal ${s.ek ? "text-muted-foreground" : "text-foreground"}`}
              >
                {s.ad}
              </th>
              <td className="py-1.5 text-right tabular-nums">{s.sayi}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {/* 182: tablodaki sayılarla aynı kırılım, çubukla. */}
      <CubukGrafik
        ad={`Ürün hedefi kırılımı: ${baslik.toLocaleLowerCase("tr")}`}
        seriler={["Ürün"]}
        satirlar={satirlar.map((s) => ({ ad: s.ad, degerler: [s.sayi] }))}
        bicim={(d) => `${d} ürün`}
        kompakt
      />
    </div>
  );
}
