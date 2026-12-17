"use client";

import { useState, useTransition, type ReactNode } from "react";

import { AcilirFiltre } from "@/components/AcilirFiltre";
import { Ikon } from "@/components/Ikon";
import { TekliSecimListesi } from "@/components/TekliSecimListesi";
import {
  ILK_HUCRE,
  ILK_HUCRE_ICERIK,
  SATIR,
  TABLO_BASLIK,
} from "@/components/tablo";

import {
  varsayilanSecim,
  type Degerlendirici,
  type KarsilastirmaSecimi,
} from "@/lib/donem-karsilastirma";
import { KAYNAK_ULASILAMIYOR, VERI_YOK } from "@/lib/kaynak-uyarisi";
import { formatTarihSaat } from "@/lib/tarih";

import { DisaAktarmaDugmeleri } from "./DisaAktarmaDugmeleri";
import { DonemKarsilastirmasi } from "./DonemKarsilastirmasi";
import { EnvanterIlerlemesi } from "./EnvanterIlerlemesi";
import { degerlendirmeyiYenile } from "./actions";
import {
  secilenDonemler,
  seciliSecenek,
  sonYayimlananMetni,
  tarihAraligiMetni,
} from "@/lib/degerlendirme-360/donem-secimi";
import type { DonemSonuclari } from "@/lib/degerlendirme-360/donem-sonuclari";
import { ProgramEkipSonuclari } from "./ProgramEkipSonuclari";
import { IlerlemeyenYetkinlikler } from "./IlerlemeyenYetkinlikler";
import { KATILIMCI_DETAYI_METINLERI } from "./katilimci-detayi";
import { KatilimciDetayi } from "./KatilimciDetayi";
import {
  ILERLEMEYEN_METINLERI,
  karsilastirmaDonemleri,
  type IlerlemeVerisi,
} from "./ilerlemeyen-yetkinlikler";
import {
  DONEM_KAYNAKLARI,
  PUAN_ALANLARI,
  PUANLAR,
  type Degerlendirme360Verisi,
  type Gorunum,
  type KisiPuanSatiri,
  type DonemGorunumu,
  type OkumaSonucu,
  type SeviyeSatiri,
} from "@/lib/degerlendirme-360/okuma";
import {
  ALT_BASLIK,
  BOLUM_BASLIGI,
  DUGME_BIRINCIL,
  KUTU,
} from "@/components/gorunum";

// 360'ın verdiği değer olduğu gibi gösterilir (yuvarlanmaz, PO 7 Aralık).
const puanBicimi = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 20,
});
const puanYaz = (p: number | null) => (p === null ? "—" : puanBicimi.format(p));

const HATA_MESAJLARI: Record<Exclude<OkumaSonucu["durum"], 200>, string> = {
  401: "Oturumunuz sona ermiş. Yeniden giriş yapın.",
  403: "403 Yetkisiz Erişim",
  // E4-T07: ortak uyarı alanının metni.
  502: `${KAYNAK_ULASILAMIYOR.degerlendirme} Son okunan veri gösteriliyor.`,
  503: "Erişim kaydı yazılamadığı için yeni veri gösterilemiyor. Son okunan veri gösteriliyor.",
};

const GORUNUM_ADLARI: Record<Gorunum, string> = {
  sonuc: "Sonuçlar",
  iliski: "Değerlendirme ilişkileri",
  seviye: "Seviye listesi",
  tur: "Role göre seviyeler",
  metin: "Açık uçlu metinler",
  ozFarki: "Öz değerlendirme farkı",
  donem: "Dönem bilgisi",
};

// Tablolar öteki sayfalarla aynı görünümde: krem başlık şeridi, alt çizgili
// satırlar ve hover'da öne çıkan ilk hücre (components/tablo.ts).
const TABLO = "w-full border-separate border-spacing-0 text-left text-body-md";
const BASLIK = TABLO_BASLIK;
const HUCRE = "border-b border-border px-3 py-3";
const ILK = `${HUCRE} ${ILK_HUCRE}`;
const ILK_ICERIK = `flex items-center gap-2 ${ILK_HUCRE_ICERIK}`;
const SATIR_SINIFI = `${SATIR} motion-safe:animate-belir`;
const KART = KUTU;
const H2 = BOLUM_BASLIGI;
const H3 = ALT_BASLIK;

function Tablo({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className={TABLO}>{children}</table>
    </div>
  );
}

/**
 * Okunan veriyi gösterir ve "Yenile"yi yönetir. Yenileme başarısız olursa
 * hata mesajı çıkar, son okunan veri ekranda kalır (T-3.3).
 */
export function Degerlendirme360Paneli({
  ilkVeri,
  ilkHata,
  ilerleme = null,
}: {
  ilkVeri: Degerlendirme360Verisi | null;
  ilkHata: string | null;
  /** E5-T07: "ilerleme yok" işaretleri ve kırılım (E5-T06); gelene kadar null. */
  ilerleme?: IlerlemeVerisi | null;
}) {
  const [veri, setVeri] = useState(ilkVeri);
  const [hata, setHata] = useState(ilkHata);
  const [yenileniyor, baslat] = useTransition();
  // Seçili dönem seçeneği (E5-T01). Yenile sonrası seçenek listede kaldıysa
  // korunur; kalktıysa (yayından kaldırıldı) en son döneme dönülür.
  const [seciliAnahtar, setSeciliAnahtar] = useState<string | null>(null);
  const secenek = veri
    ? seciliSecenek(veri.donemSecenekleri, seciliAnahtar)
    : null;

  const seciliVeri: Degerlendirme360Verisi | null = veri
    ? {
        ...veri,
        donemler: secilenDonemler(veri.donemler, secenek),
        iliskiler:
          veri.iliskiler === null
            ? null
            : secilenDonemler(veri.iliskiler, secenek),
      }
    : null;
  // E5-T04: iki dönem karşılaştırmasının seçimi; CSV/PDF de bunu izler
  // (E5-T08 takip). Yenile seçenekleri değiştirirse açılış seçimine dönülür.
  const karsilastirmaAnahtari =
    veri?.karsilastirma?.secenekler.map((s) => s.anahtar).join("|") ?? "";
  const [karsilastirmaDurumu, setKarsilastirmaDurumu] = useState<{
    anahtar: string;
    secim: KarsilastirmaSecimi;
    tur: Degerlendirici;
  } | null>(null);
  const karsilastirma = veri?.karsilastirma
    ? karsilastirmaDurumu?.anahtar === karsilastirmaAnahtari
      ? karsilastirmaDurumu
      : {
          anahtar: karsilastirmaAnahtari,
          secim: varsayilanSecim(veri.karsilastirma.secenekler),
          tur: "genel" as const,
        }
    : null;

  // E5-T02: sunucuda seçenek başına hesaplanmış sonuç (okuma.ts).
  const programEkip =
    veri && secenek
      ? (veri.programEkipSonuclari[secenek.anahtar] ?? null)
      : null;

  function yenile() {
    baslat(async () => {
      try {
        const sonuc = await degerlendirmeyiYenile();
        if (sonuc.durum === 200) {
          setVeri(sonuc.veri);
          setHata(null);
        } else {
          setHata(HATA_MESAJLARI[sonuc.durum]);
        }
      } catch {
        setHata(HATA_MESAJLARI[502]);
      }
    });
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Araç kartı: Yenile, son okuma ve dönem seçici bir arada. */}
      <div className={`flex flex-col gap-4 ${KART}`}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            onClick={yenile}
            disabled={yenileniyor}
            className={DUGME_BIRINCIL}
          >
            <span
              className={yenileniyor ? "motion-safe:animate-spin" : undefined}
            >
              <Ikon ad="yenile" />
            </span>
            {yenileniyor ? "Yenileniyor…" : "Yenile"}
          </button>
          {veri && (
            <p className="text-body-sm text-muted-foreground">
              Son başarılı okuma: {formatTarihSaat(veri.okunduguAn)}
            </p>
          )}
          {veri && (
            <p className="bg-muted px-2.5 py-0.5 text-body-sm text-muted-foreground">
              {sonYayimlananMetni(veri.sonYayimlanan)}
            </p>
          )}
        </div>

        {veri && veri.donemSecenekleri.length > 0 && secenek && (
          // Dönem filtresi (deneme/ui-ux, ortak filtre kavramı): "Filtrele"
          // kutusunda dönem listesi; seçim hemen uygulanır. Adrese
          // yazılmaz, sayfa içi durumdur; form seçili döneme göre yeniden
          // kurulur (Yenile sonrası seçim değişirse tik de değişir).
          <form
            key={secenek.anahtar}
            // Seçim hemen uygulanır (TL, PR #261): Göster yok.
            onChange={(e) => e.currentTarget.requestSubmit()}
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget).get("donem");
              if (typeof d === "string") setSeciliAnahtar(d);
            }}
          >
            <AcilirFiltre
              etkinSayisi={
                secenek.anahtar === veri.donemSecenekleri[0].anahtar ? 0 : 1
              }
              sol={
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <p className="inline-flex flex-wrap items-center gap-2 text-body-md text-muted-foreground">
                    Gösterilen:{" "}
                    <span className="inline-flex items-center gap-1.5 bg-muted px-3 py-1 text-body-sm font-medium text-foreground">
                      <Ikon
                        ad="takvim"
                        className="size-3.5 text-muted-foreground"
                      />
                      {secenek.ad}
                    </span>
                  </p>
                  <p
                    className="text-body-md text-muted-foreground tabular-nums"
                    aria-live="polite"
                  >
                    {tarihAraligiMetni(secenek) ?? "Tarih aralığı bilinmiyor"}
                  </p>
                </div>
              }
              sag={
                // E5-T08: seçili dönemin ekip ve program sonuçları; kişi düzeyi girmez.
                <DisaAktarmaDugmeleri
                  girdi={{
                    donemAdi: secenek.ad,
                    tarihAraligi: tarihAraligiMetni(secenek),
                    donemSonuclari: programEkip,
                    envanter: veri.envanter,
                    sprintId:
                      seciliVeri?.donemler.find((d) => d.sprintId !== null)
                        ?.sprintId ?? null,
                    ilerleme:
                      ilerleme === null
                        ? null
                        : {
                            donemler: karsilastirmaDonemleri(
                              veri.donemSecenekleri,
                              secenek.anahtar,
                            ),
                            isaretler: ilerleme.isaretler,
                          },
                    // E5-T04 bölümü ekranda yoksa (kişi düzeyi yetkisi yok) dosyada da yok.
                    degisim:
                      veri.karsilastirma && karsilastirma
                        ? {
                            veri: veri.karsilastirma,
                            secim: karsilastirma.secim,
                            tur: karsilastirma.tur,
                          }
                        : null,
                  }}
                />
              }
            >
              <div className="flex flex-col gap-2 divide-y divide-border">
                <fieldset className="flex flex-col gap-2 pb-2">
                  <legend className="flex w-full items-center justify-between px-2 pb-2 font-heading text-heading-sm text-foreground">
                    Dönem
                    <span className="font-sans text-body-sm font-normal text-muted-foreground">
                      {veri.donemSecenekleri.length} seçenek
                    </span>
                  </legend>
                  <TekliSecimListesi
                    name="donem"
                    secili={secenek.anahtar}
                    secenekler={veri.donemSecenekleri.map((s) => ({
                      deger: s.anahtar,
                      etiket: s.ad,
                    }))}
                  />
                </fieldset>
              </div>
            </AcilirFiltre>
          </form>
        )}
      </div>

      {hata && (
        <p
          role="alert"
          className="text-body-md text-foreground nokta-destructive"
        >
          {hata}
        </p>
      )}

      {seciliVeri ? (
        <>
          <Sonuclar veri={seciliVeri} programEkip={programEkip} />
          {/* E5-T03: yalnız kişi düzeyi yetkisinde; dönem değişince seçim sıfırlanır. */}
          {seciliVeri.kisiDuzeyiGosteriliyor && (
            <KatilimciDetayi
              key={secenek?.anahtar ?? "tum"}
              donemler={seciliVeri.donemler}
              iliskiler={seciliVeri.iliskiler}
            />
          )}
        </>
      ) : (
        // Hiç başarılı okuma yoksa (F4.4, E4-T07) ortak "Veri yok".
        <p className="text-body-md text-muted-foreground">{VERI_YOK}</p>
      )}

      {/* E5-T04: kendi iki dönem seçicisi var; üstteki dönem seçicisinden bağımsız. */}
      {veri?.karsilastirma && karsilastirma && (
        <DonemKarsilastirmasi
          key={karsilastirmaAnahtari}
          veri={veri.karsilastirma}
          secim={karsilastirma.secim}
          tur={karsilastirma.tur}
          secimDegisti={(secim) =>
            setKarsilastirmaDurumu({ ...karsilastirma, secim })
          }
          turDegisti={(tur) =>
            setKarsilastirmaDurumu({ ...karsilastirma, tur })
          }
        />
      )}

      {/* E5-T07: seçili dönem ve öncesindeki işaretler; dönem değişince görünüm sıfırlanır. */}
      {veri && secenek && (
        <section className={`flex flex-col gap-3 ${KART}`}>
          {ilerleme === null ? (
            <>
              <h2 className={H2}>{ILERLEMEYEN_METINLERI.baslik}</h2>
              <p className="text-body-md text-muted-foreground">
                {ILERLEMEYEN_METINLERI.veriYok}
              </p>
            </>
          ) : (
            <IlerlemeyenYetkinlikler
              key={secenek.anahtar}
              girdi={{
                donemler: karsilastirmaDonemleri(
                  veri.donemSecenekleri,
                  secenek.anahtar,
                ),
                ...ilerleme,
              }}
            />
          )}
        </section>
      )}
    </div>
  );
}

function Sonuclar({
  veri,
  programEkip,
}: {
  veri: Degerlendirme360Verisi;
  programEkip: DonemSonuclari | null;
}) {
  return (
    <>
      {(veri.hatalar.length > 0 || veri.eslesmeyenSayisi > 0) && (
        <section className={`flex flex-col gap-4 ${KART}`}>
          <h2 className={H2}>Hata raporu</h2>
          {veri.eslesmeyenSayisi > 0 && (
            <p className="text-body-md text-foreground nokta-warning">
              {veri.eslesmeyenSayisi} kayıttaki kişi ortak listede yok ya da
              pasif; bu kayıtlar gösterilmiyor ve eşleşmeyen kayıtlara yazıldı.
            </p>
          )}
          {veri.hatalar.length > 0 && (
            <Tablo>
              <thead>
                <tr className="bg-krem">
                  <th scope="col" className={BASLIK}>
                    Görünüm
                  </th>
                  <th scope="col" className={BASLIK}>
                    Kayıt
                  </th>
                  <th scope="col" className={BASLIK}>
                    Alan
                  </th>
                  <th scope="col" className={BASLIK}>
                    Hata
                  </th>
                </tr>
              </thead>
              <tbody>
                {veri.hatalar.map((h) => (
                  <tr
                    key={`${h.gorunum}-${h.sira}-${h.alan}-${h.kod}`}
                    className={SATIR_SINIFI}
                  >
                    <td className={ILK}>
                      <span className={ILK_ICERIK}>
                        {GORUNUM_ADLARI[h.gorunum]}
                      </span>
                    </td>
                    <td className={HUCRE}>{h.sira}. kayıt</td>
                    <td className={HUCRE}>{h.alan || "—"}</td>
                    <td
                      className={`${HUCRE} text-foreground nokta-destructive`}
                    >
                      {h.kod} · {h.mesaj}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Tablo>
          )}
        </section>
      )}

      {veri.seviyeKarsilastirmasi?.durum === "bekleniyor" && (
        // Rol bazlı seviyeler ve sprintler arası karşılaştırma (T-3.4) 360'ın
        // değerlendirici rolü ve yetkinlik tanımı alanlarını bekliyor.
        <p role="status" className="text-body-md text-muted-foreground">
          Role göre seviyeler ve sprintler arası seviye karşılaştırması:{" "}
          {veri.seviyeKarsilastirmasi.metin}.
        </p>
      )}

      {veri.donemler.length === 0 ? (
        <p className="text-body-md text-muted-foreground">
          Yayımlanmış 360° dönemi yok.
        </p>
      ) : (
        <ProgramEkipSonuclari sonuc={programEkip} />
      )}

      {veri.donemler.length > 0 &&
        veri.donemler.map((d) => (
          <section
            key={`${d.donemId}-${d.kaynak}`}
            className={`flex flex-col gap-5 ${KART}`}
          >
            <header className="flex flex-col gap-1">
              <h2 className={H2}>{d.baslik}</h2>
              <p className="text-body-md text-muted-foreground">
                Kaynak: {DONEM_KAYNAKLARI[d.kaynak]} · Güncellendi:{" "}
                {formatTarihSaat(d.guncellenme)}
              </p>
            </header>
            <SeviyeTablosu
              baslik="Ekip seviyeleri"
              satirlar={d.ekipSeviyeleri}
            />
            {veri.kisiDuzeyiGosteriliyor && (
              <>
                <SeviyeTablosu
                  baslik="Katılımcı seviyeleri"
                  satirlar={d.kisiSeviyeleri}
                  kisi
                />
                <PuanTablosu satirlar={d.kisiPuanlari} />
                <RolSeviyeTablosu satirlar={d.rolSeviyeleri} />
                <OzFarkiTablosu satirlar={d.ozFarklari} />
                {veri.iliskiler !== null && (
                  <MetinListesi satirlar={d.metinler} />
                )}
              </>
            )}
          </section>
        ))}

      {veri.envanter !== null && (
        <EnvanterIlerlemesi
          veri={veri.envanter}
          // Sonuclar yalnız seçili seçeneğin dönemlerini alır; hepsi aynı
          // sprintin ekip dönemleri.
          sprintId={
            veri.donemler.find((d) => d.sprintId !== null)?.sprintId ?? null
          }
        />
      )}

      {veri.iliskiler && (
        <section className={`flex flex-col gap-4 ${KART}`}>
          <h2 className={H2}>Kim kimi değerlendirdi</h2>
          {veri.iliskiler.length === 0 ? (
            <p className="text-body-md text-muted-foreground">Kayıt yok.</p>
          ) : (
            <Tablo>
              <thead>
                <tr className="bg-krem">
                  <th scope="col" className={BASLIK}>
                    Dönem
                  </th>
                  <th scope="col" className={BASLIK}>
                    Değerlendirilen
                  </th>
                  <th scope="col" className={BASLIK}>
                    Değerlendiren
                  </th>
                  <th scope="col" className={BASLIK}>
                    Tür
                  </th>
                  <th scope="col" className={BASLIK}>
                    Ortalama
                  </th>
                  <th scope="col" className={BASLIK}>
                    Yetkinlik puanları
                  </th>
                </tr>
              </thead>
              <tbody>
                {veri.iliskiler.map((i, n) => (
                  <tr key={n} className={SATIR_SINIFI}>
                    <td className={ILK}>
                      <span className={ILK_ICERIK}>{i.donem}</span>
                    </td>
                    <td className={HUCRE}>{i.degerlendirilen}</td>
                    <td className={HUCRE}>{i.degerlendiren}</td>
                    <td className={HUCRE}>{i.tur}</td>
                    <td className={HUCRE}>{puanYaz(i.ortalama)}</td>
                    <td className={HUCRE}>
                      {i.yetkinlikPuanlari.length === 0
                        ? "—"
                        : i.yetkinlikPuanlari
                            .map((p) => `${p.yetkinlik}: ${puanYaz(p.puan)}`)
                            .join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Tablo>
          )}
        </section>
      )}
    </>
  );
}

function SeviyeTablosu({
  baslik,
  satirlar,
  kisi = false,
}: {
  baslik: string;
  satirlar: SeviyeSatiri[];
  kisi?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className={H3}>{baslik}</h3>
      {satirlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">Kayıt yok.</p>
      ) : (
        <Tablo>
          <thead>
            <tr className="bg-krem">
              {kisi && (
                <th scope="col" className={BASLIK}>
                  Katılımcı
                </th>
              )}
              <th scope="col" className={BASLIK}>
                Ekip
              </th>
              <th scope="col" className={BASLIK}>
                Yetkinlik
              </th>
              <th scope="col" className={BASLIK}>
                Seviye
              </th>
              <th scope="col" className={BASLIK}>
                {kisi ? "Yetkinlik puanı" : "Ekip ortalaması"}
              </th>
            </tr>
          </thead>
          <tbody>
            {satirlar.map((s, n) => (
              <tr key={n} className={SATIR_SINIFI}>
                {kisi && <td className={HUCRE}>{s.katilimci}</td>}
                <td className={HUCRE}>{s.ekip}</td>
                <td className={HUCRE}>{s.yetkinlik}</td>
                <td className={HUCRE}>{s.seviye}</td>
                <td className={HUCRE}>
                  {puanYaz(kisi ? s.puan : s.ekipPuani)}
                </td>
              </tr>
            ))}
          </tbody>
        </Tablo>
      )}
    </div>
  );
}

/** Kişi puanları; boş hücre 360'ın o puanı vermediğini gösterir. */
function PuanTablosu({ satirlar }: { satirlar: KisiPuanSatiri[] }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className={H3}>Katılımcı puanları</h3>
      {satirlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">Kayıt yok.</p>
      ) : (
        <>
          <div className="flex flex-col">
            <Tablo>
              <thead>
                <tr className="bg-krem">
                  <th scope="col" className={BASLIK}>
                    Katılımcı
                  </th>
                  <th scope="col" className={BASLIK}>
                    Ekip
                  </th>
                  <th scope="col" className={BASLIK}>
                    Teknik alan
                  </th>
                  {PUAN_ALANLARI.map((alan) => (
                    <th key={alan} scope="col" className={BASLIK}>
                      {PUANLAR[alan]}
                    </th>
                  ))}
                  <th scope="col" className={BASLIK}>
                    Envanter farkı
                  </th>
                </tr>
              </thead>
              <tbody>
                {satirlar.map((s, n) => (
                  <tr key={n} className={SATIR_SINIFI}>
                    <td className={ILK}>
                      <span className={ILK_ICERIK}>{s.katilimci}</span>
                    </td>
                    <td className={HUCRE}>{s.ekip}</td>
                    <td className={HUCRE}>{s.teknikAlan ?? "—"}</td>
                    {PUAN_ALANLARI.map((alan) => (
                      <td key={alan} className={HUCRE}>
                        {s.akranEsigiAltinda &&
                        (alan === "teammate_score" || alan === "overall_score")
                          ? KATILIMCI_DETAYI_METINLERI.akranYetersiz
                          : puanYaz(s.puanlar[alan])}
                      </td>
                    ))}
                    <td className={HUCRE}>{puanYaz(s.envanterFarki)}</td>
                  </tr>
                ))}
              </tbody>
            </Tablo>
          </div>
          <p className="text-body-md text-muted-foreground">
            “—”: 360 bu puanı vermedi. Akran değerlendirmesi üçten azsa akran
            puanı ve genel puan yerine “Akran sayısı yetersiz” yazar, envanter
            farkı verilmez; öz, mentor ve program yürütücüsü puanları görünür.
            Envanter farkı = genel − başlangıç envanteri (360&apos;ın verdiği
            gibi).
          </p>
        </>
      )}
    </div>
  );
}

/** Değerlendirici rolüne göre puan ve seviye (pizle_360_tur_v1). */
function RolSeviyeTablosu({
  satirlar,
}: {
  satirlar: DonemGorunumu["rolSeviyeleri"];
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className={H3}>Role göre seviyeler</h3>
      {satirlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">Kayıt yok.</p>
      ) : (
        <>
          <Tablo>
            <thead>
              <tr className="bg-krem">
                <th scope="col" className={BASLIK}>
                  Katılımcı
                </th>
                <th scope="col" className={BASLIK}>
                  Yetkinlik
                </th>
                <th scope="col" className={BASLIK}>
                  Değerlendirici
                </th>
                <th scope="col" className={BASLIK}>
                  Puan
                </th>
                <th scope="col" className={BASLIK}>
                  Seviye
                </th>
              </tr>
            </thead>
            <tbody>
              {satirlar.map((s, n) => (
                <tr key={n} className={SATIR_SINIFI}>
                  <td className={ILK}>
                    <span className={ILK_ICERIK}>{s.katilimci}</span>
                  </td>
                  <td className={HUCRE}>{s.yetkinlik}</td>
                  <td className={HUCRE}>{s.rol}</td>
                  <td className={HUCRE}>{puanYaz(s.puan)}</td>
                  <td className={HUCRE}>{s.seviye ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </Tablo>
          <p className="text-body-md text-muted-foreground">
            Seviye 360&apos;ın rol seviyesidir; vermezse “—” (hesaplanmaz).
          </p>
        </>
      )}
    </div>
  );
}

/** Öz değerlendirme farkı; eşik altında akran, karşılaştırma, fark ve etiket boş. */
function OzFarkiTablosu({
  satirlar,
}: {
  satirlar: DonemGorunumu["ozFarklari"];
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className={H3}>Öz değerlendirme farkı (kör nokta / gizli güç)</h3>
      {satirlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">Kayıt yok.</p>
      ) : (
        <Tablo>
          <thead>
            <tr className="bg-krem">
              {[
                "Katılımcı",
                "Yetkinlik",
                "Öz",
                "Akran",
                "Mentor",
                "Karşılaştırma",
                "Fark",
                "Etiket",
              ].map((b) => (
                <th key={b} scope="col" className={BASLIK}>
                  {b}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {satirlar.map((s, n) => (
              <tr key={n} className={SATIR_SINIFI}>
                <td className={ILK}>
                  <span className={ILK_ICERIK}>{s.katilimci}</span>
                </td>
                <td className={HUCRE}>{s.yetkinlik}</td>
                <td className={HUCRE}>{puanYaz(s.oz)}</td>
                <td className={HUCRE}>{puanYaz(s.akran)}</td>
                <td className={HUCRE}>{puanYaz(s.mentor)}</td>
                <td className={HUCRE}>{puanYaz(s.karsilastirma)}</td>
                <td className={HUCRE}>{puanYaz(s.fark)}</td>
                <td className={HUCRE}>{s.etiket ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </Tablo>
      )}
    </div>
  );
}

/** Açık uçlu metinler (yalnız Direktörlük); değerlendirenin adı gösterilmez. */
function MetinListesi({ satirlar }: { satirlar: DonemGorunumu["metinler"] }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className={H3}>Açık uçlu metinler</h3>
      {satirlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">Kayıt yok.</p>
      ) : (
        <Tablo>
          <thead>
            <tr className="bg-krem">
              {[
                "Katılımcı",
                "Değerlendirici",
                "Yetkinlik",
                "Soru",
                "Metin",
              ].map((b) => (
                <th key={b} scope="col" className={BASLIK}>
                  {b}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {satirlar.map((s, n) => (
              <tr key={n} className={`${SATIR_SINIFI} align-top`}>
                <td className={ILK}>
                  <span className={ILK_ICERIK}>{s.katilimci}</span>
                </td>
                <td className={HUCRE}>{s.rol}</td>
                <td className={HUCRE}>{s.yetkinlik}</td>
                <td className={HUCRE}>{s.soru}</td>
                <td className={`${HUCRE} whitespace-pre-wrap`}>
                  {s.metin ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </Tablo>
      )}
    </div>
  );
}
