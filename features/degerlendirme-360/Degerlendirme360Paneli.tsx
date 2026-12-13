"use client";

import { useState, useTransition } from "react";

import { formatTarihSaat } from "@/lib/tarih";

import { DisaAktarmaDugmeleri } from "./DisaAktarmaDugmeleri";
import { EnvanterIlerlemesi } from "./EnvanterIlerlemesi";
import { degerlendirmeyiYenile } from "./actions";
import {
  secilenDonemler,
  seciliSecenek,
  sonYayimlananMetni,
  tarihAraligiMetni,
} from "./donem-secimi";
import type { DonemSonuclari } from "./donem-sonuclari";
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
} from "./okuma";

// 360'ın verdiği değer olduğu gibi gösterilir (yuvarlanmaz, PO 7 Aralık).
const puanBicimi = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 20,
});
const puanYaz = (p: number | null) => (p === null ? "—" : puanBicimi.format(p));

const HATA_MESAJLARI: Record<Exclude<OkumaSonucu["durum"], 200>, string> = {
  401: "Oturumunuz sona ermiş. Yeniden giriş yapın.",
  403: "403 Yetkisiz Erişim",
  502: "360° sonuçları okunamadı. Son okunan veri gösteriliyor.",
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

const TABLO = "w-full text-left text-body-md";
const BASLIK = "py-2 pr-4 text-label text-muted-foreground";
const HUCRE = "py-2 pr-4";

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
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={yenile}
          disabled={yenileniyor}
          className="inline-flex h-8 items-center justify-center rounded-sm bg-primary px-3 text-body-md text-primary-foreground hover:bg-primary-hover disabled:opacity-50 font-medium"
        >
          {yenileniyor ? "Yenileniyor…" : "Yenile"}
        </button>
        {veri && (
          <p className="text-body-md text-muted-foreground">
            Son başarılı okuma: {formatTarihSaat(veri.okunduguAn)}
          </p>
        )}
        {veri && (
          <p className="text-body-md text-muted-foreground">
            {sonYayimlananMetni(veri.sonYayimlanan)}
          </p>
        )}
      </div>

      {veri && veri.donemSecenekleri.length > 0 && secenek && (
        <div className="flex flex-wrap items-end gap-4">
          <label className="flex flex-col gap-1 text-label text-muted-foreground">
            Dönem
            <select
              value={secenek.anahtar}
              onChange={(e) => setSeciliAnahtar(e.target.value)}
              className="min-w-72 rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring"
            >
              {veri.donemSecenekleri.map((s) => (
                <option key={s.anahtar} value={s.anahtar}>
                  {s.ad}
                </option>
              ))}
            </select>
          </label>
          <p
            className="pb-2 text-body-md text-muted-foreground tabular-nums"
            aria-live="polite"
          >
            {tarihAraligiMetni(secenek) ?? "Tarih aralığı bilinmiyor"}
          </p>
          {/* E5-T08: seçili dönemin ekip ve program sonuçları; kişi düzeyi girmez. */}
          <div className="ml-auto pb-1">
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
              }}
            />
          </div>
        </div>
      )}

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
        // Hiç başarılı okuma yoksa (F4.4) "veri yok".
        <p className="text-body-md text-muted-foreground">360° verisi yok.</p>
      )}

      {/* E5-T07: seçili dönem ve öncesindeki işaretler; dönem değişince görünüm sıfırlanır. */}
      {veri && secenek && (
        <section className="flex flex-col gap-3 rounded-md border border-border bg-card p-4 shadow-card">
          {ilerleme === null ? (
            <>
              <h2 className="text-heading-md">
                {ILERLEMEYEN_METINLERI.baslik}
              </h2>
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
        <section className="flex flex-col gap-2">
          <h2 className="text-heading-md">Hata raporu</h2>
          {veri.eslesmeyenSayisi > 0 && (
            <p className="text-body-md text-foreground nokta-warning">
              {veri.eslesmeyenSayisi} kayıttaki kişi ortak listede yok ya da
              pasif; bu kayıtlar gösterilmiyor ve eşleşmeyen kayıtlara yazıldı.
            </p>
          )}
          {veri.hatalar.length > 0 && (
            <table className={TABLO}>
              <thead>
                <tr>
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
                    className="border-t border-border"
                  >
                    <td className={HUCRE}>{GORUNUM_ADLARI[h.gorunum]}</td>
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
            </table>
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
            className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card"
          >
            <header className="flex flex-col gap-1">
              <h2 className="text-heading-md">{d.baslik}</h2>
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
        <section className="flex flex-col gap-2 rounded-md border border-border bg-card p-4 shadow-card">
          <h2 className="text-heading-md">Kim kimi değerlendirdi</h2>
          {veri.iliskiler.length === 0 ? (
            <p className="text-body-md text-muted-foreground">Kayıt yok.</p>
          ) : (
            <table className={TABLO}>
              <thead>
                <tr>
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
                  <tr key={n} className="border-t border-border">
                    <td className={HUCRE}>{i.donem}</td>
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
            </table>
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
      <h3 className="text-label text-muted-foreground">{baslik}</h3>
      {satirlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">Kayıt yok.</p>
      ) : (
        <table className={TABLO}>
          <thead>
            <tr>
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
              <tr key={n} className="border-t border-border">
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
        </table>
      )}
    </div>
  );
}

/** Kişi puanları; boş hücre 360'ın o puanı vermediğini gösterir. */
function PuanTablosu({ satirlar }: { satirlar: KisiPuanSatiri[] }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-label text-muted-foreground">Katılımcı puanları</h3>
      {satirlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">Kayıt yok.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className={TABLO}>
              <thead>
                <tr>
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
                  <tr key={n} className="border-t border-border">
                    <td className={HUCRE}>{s.katilimci}</td>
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
            </table>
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
      <h3 className="text-label text-muted-foreground">Role göre seviyeler</h3>
      {satirlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">Kayıt yok.</p>
      ) : (
        <>
          <table className={TABLO}>
            <thead>
              <tr>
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
                <tr key={n} className="border-t border-border">
                  <td className={HUCRE}>{s.katilimci}</td>
                  <td className={HUCRE}>{s.yetkinlik}</td>
                  <td className={HUCRE}>{s.rol}</td>
                  <td className={HUCRE}>{puanYaz(s.puan)}</td>
                  <td className={HUCRE}>{s.seviye ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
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
      <h3 className="text-label text-muted-foreground">
        Öz değerlendirme farkı (kör nokta / gizli güç)
      </h3>
      {satirlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">Kayıt yok.</p>
      ) : (
        <table className={TABLO}>
          <thead>
            <tr>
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
              <tr key={n} className="border-t border-border">
                <td className={HUCRE}>{s.katilimci}</td>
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
        </table>
      )}
    </div>
  );
}

/** Açık uçlu metinler (yalnız Direktörlük); değerlendirenin adı gösterilmez. */
function MetinListesi({ satirlar }: { satirlar: DonemGorunumu["metinler"] }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-label text-muted-foreground">Açık uçlu metinler</h3>
      {satirlar.length === 0 ? (
        <p className="text-body-md text-muted-foreground">Kayıt yok.</p>
      ) : (
        <table className={TABLO}>
          <thead>
            <tr>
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
              <tr key={n} className="border-t border-border align-top">
                <td className={HUCRE}>{s.katilimci}</td>
                <td className={HUCRE}>{s.rol}</td>
                <td className={HUCRE}>{s.yetkinlik}</td>
                <td className={HUCRE}>{s.soru}</td>
                <td className={`${HUCRE} whitespace-pre-wrap`}>
                  {s.metin ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
