import Link from "next/link";

import { FiltreFormu } from "@/components/FiltreFormu";
import { oturumuOku } from "@/lib/oturum";
import { uyarilariYenile } from "@/lib/supabase/uyari-deposu";
import { formatTarihSaat } from "@/lib/tarih";

import { uyarilaraEris } from "./erisim";
import {
  acikUyarilar,
  degerEsikMetni,
  ekipAdi,
  ekipSecenekleri,
  gecmisUyarilar,
  hesaplanamadiMetni,
  hesaplanamayanTurler,
  KAPANMA_NEDENLERI,
  KARAR_DURUMLARI,
  kaynakBaglantisi,
  KONU_TURLERI,
  suz,
  suzmeCoz,
  turAdi,
  type Suzme,
  type Uyari,
  type UyariTuru,
  type UyariVerisi,
} from "./liste";
import { uyariVerisiniOku } from "./veri";
import { YenileDugmesi } from "./YenileDugmesi";

const DURUM_METINLERI = {
  401: "Bu ekranı görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
} as const;

const secimSinifi =
  "rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring";

type Parametre = string | string[] | undefined;

/**
 * Uyarılar sayfası (E7-T04). Yalnızca Direktörlüğe açık; bildirim yalnızca
 * uygulama içindedir. Açılışta ve "Yenile"de E7-T01'in hesaplaması çalışır,
 * sonra kayıt okunur. Açık uyarılar en yeniden eskiye; kapananlar kapanma
 * zamanıyla "Geçmiş uyarılar"da. Süzme (tür, ekip, konu türü, karar durumu)
 * iki listeye de uygulanır.
 */
export async function UyarilarEkrani(
  parametreler: Record<keyof Suzme, Parametre>,
) {
  const suzme = suzmeCoz(parametreler);
  const sonuc = await uyarilaraEris({
    oturum: await oturumuOku(),
    bagimliliklar: {
      hesapla: (kullaniciId) => uyarilariYenile({ kullaniciId }),
      oku: uyariVerisiniOku,
    },
  });

  if (sonuc.durum !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {DURUM_METINLERI[sonuc.durum]}
        </p>
      </main>
    );
  }

  const { veri, hesaplandi } = sonuc;

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-heading-lg">Uyarılar</h1>
          <p className="text-body-md text-muted-foreground">
            Program boyunca dikkat isteyen durumlar. Sayfa açılınca ve
            “Yenile”ye basılınca yeniden hesaplanır.
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <YenileDugmesi />
          <p className="text-body-sm text-muted-foreground">
            Son hesaplama:{" "}
            <span className="tabular-nums">
              {veri?.sonHesaplama
                ? formatTarihSaat(veri.sonHesaplama.zaman)
                : "—"}
            </span>
          </p>
        </div>
      </header>

      {!hesaplandi && (
        <p role="status" className="text-body-sm text-foreground nokta-warning">
          Uyarılar yeniden hesaplanamadı; son hesaplamanın sonuçları
          gösteriliyor.
        </p>
      )}

      {veri === null ? (
        <section className="rounded-md border border-border bg-card p-4 shadow-card">
          <p className="text-body-md text-muted-foreground">
            Uyarılar okunamadı.
          </p>
        </section>
      ) : (
        <Icerik veri={veri} suzme={suzme} />
      )}
    </main>
  );
}

function Icerik({ veri, suzme }: { veri: UyariVerisi; suzme: Suzme }) {
  const { uyarilar, turler } = veri;
  const suzulmus = suz(uyarilar, suzme);
  const acik = acikUyarilar(suzulmus);
  const gecmis = gecmisUyarilar(suzulmus);
  const hesaplanamayan = hesaplanamayanTurler(
    turler,
    veri.sonHesaplama,
    veri.sonBasarili,
  );

  return (
    <>
      {hesaplanamayan.length > 0 && (
        <ul className="flex flex-col gap-1" aria-label="Hesaplanamayan türler">
          {hesaplanamayan.map((t) => (
            <li
              key={t.anahtar}
              className="text-body-sm text-foreground nokta-warning"
            >
              {t.ad} · {hesaplanamadiMetni(t)}
            </li>
          ))}
        </ul>
      )}

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
        <Suzgec
          turler={turler}
          ekipler={ekipSecenekleri(uyarilar, veri.ekipAdlari)}
          suzme={suzme}
        />

        <h2 className="font-heading text-heading-md">
          Açık uyarılar{" "}
          <span className="text-muted-foreground tabular-nums">
            ({acik.length})
          </span>
        </h2>
        {acik.length === 0 ? (
          <p className="text-body-md text-muted-foreground">
            {uyarilar.some((u) => u.kapanma === null)
              ? "Bu seçimde açık uyarı yok."
              : "Açık uyarı yok."}
          </p>
        ) : (
          <UyariTablosu
            uyarilar={acik}
            turler={turler}
            ekipAdlari={veri.ekipAdlari}
            gecmis={false}
          />
        )}
      </section>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
        <h2 className="font-heading text-heading-md">
          Geçmiş uyarılar{" "}
          <span className="text-muted-foreground tabular-nums">
            ({gecmis.length})
          </span>
        </h2>
        {gecmis.length === 0 ? (
          <p className="text-body-md text-muted-foreground">
            Kapanan uyarı yok.
          </p>
        ) : (
          <UyariTablosu
            uyarilar={gecmis}
            turler={turler}
            ekipAdlari={veri.ekipAdlari}
            gecmis
          />
        )}
      </section>
    </>
  );
}

function Suzgec({
  turler,
  ekipler,
  suzme,
}: {
  turler: readonly UyariTuru[];
  ekipler: readonly { id: string; ad: string }[];
  suzme: Suzme;
}) {
  return (
    <FiltreFormu className="flex flex-wrap items-end gap-3" role="search">
      <label className="flex flex-col gap-1 text-label text-muted-foreground">
        Uyarı türü
        <select
          name="tur"
          defaultValue={suzme.tur ?? ""}
          className={secimSinifi}
        >
          <option value="">Hepsi</option>
          {turler.map((t) => (
            <option key={t.anahtar} value={t.anahtar}>
              {t.ad}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-label text-muted-foreground">
        Ekip
        <select
          name="ekip"
          defaultValue={suzme.ekip ?? ""}
          className={secimSinifi}
        >
          <option value="">Hepsi</option>
          {ekipler.map((e) => (
            <option key={e.id} value={e.id}>
              {e.ad}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-label text-muted-foreground">
        Konu türü
        <select
          name="konu"
          defaultValue={suzme.konu ?? ""}
          className={secimSinifi}
        >
          <option value="">Hepsi</option>
          {Object.entries(KONU_TURLERI).map(([anahtar, ad]) => (
            <option key={anahtar} value={anahtar}>
              {ad}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-label text-muted-foreground">
        Karar durumu
        <select
          name="karar"
          defaultValue={suzme.karar ?? ""}
          className={secimSinifi}
        >
          <option value="">Hepsi</option>
          {Object.entries(KARAR_DURUMLARI).map(([anahtar, ad]) => (
            <option key={anahtar} value={anahtar}>
              {ad}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="inline-flex h-8 items-center justify-center rounded-sm bg-primary px-3 text-body-md font-medium text-primary-foreground hover:bg-primary-hover"
      >
        Süz
      </button>
    </FiltreFormu>
  );
}

function UyariTablosu({
  uyarilar,
  turler,
  ekipAdlari,
  gecmis,
}: {
  uyarilar: readonly Uyari[];
  turler: readonly UyariTuru[];
  ekipAdlari: ReadonlyMap<string, string>;
  gecmis: boolean;
}) {
  return (
    <table className="w-full text-left text-body-md">
      <thead className="text-label text-muted-foreground">
        <tr className="border-b border-border">
          <th scope="col" className="px-3 py-2">
            Tür
          </th>
          <th scope="col" className="px-3 py-2">
            Konu
          </th>
          <th scope="col" className="px-3 py-2">
            Ekip
          </th>
          <th scope="col" className="px-3 py-2">
            Açıklama
          </th>
          <th scope="col" className="px-3 py-2">
            Değer / eşik
          </th>
          <th scope="col" className="px-3 py-2">
            Açılma
          </th>
          {gecmis && (
            <th scope="col" className="px-3 py-2">
              Kapanma
            </th>
          )}
          <th scope="col" className="px-3 py-2">
            Karar
          </th>
          <th scope="col" className="px-3 py-2">
            <span className="sr-only">Kaynak ekran</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {uyarilar.map((u) => {
          const baglanti = kaynakBaglantisi(u.kaynak);
          return (
            <tr key={u.id} className="border-b border-border hover:bg-muted">
              <td className="px-3 py-2">{turAdi(turler, u.tur)}</td>
              <td className="px-3 py-2">{KONU_TURLERI[u.konuTuru]}</td>
              <td className="px-3 py-2">
                {u.ekip ? ekipAdi(ekipAdlari, u.ekip) : "—"}
              </td>
              <td className="px-3 py-2">{u.aciklama}</td>
              <td className="px-3 py-2 tabular-nums">{degerEsikMetni(u)}</td>
              <td className="px-3 py-2 tabular-nums">
                {formatTarihSaat(u.acilma)}
              </td>
              {gecmis && (
                <td className="px-3 py-2">
                  <span className="tabular-nums">
                    {u.kapanma ? formatTarihSaat(u.kapanma) : "—"}
                  </span>
                  {u.kapanmaNedeni && (
                    <span className="block text-body-sm text-muted-foreground">
                      {KAPANMA_NEDENLERI[u.kapanmaNedeni]}
                    </span>
                  )}
                </td>
              )}
              <td className="px-3 py-2">{KARAR_DURUMLARI[u.kararDurumu]}</td>
              <td className="px-3 py-2">
                {baglanti ? (
                  <Link
                    href={baglanti}
                    prefetch={false}
                    className="text-body-md font-medium text-foreground underline decoration-primary"
                  >
                    Kaynağa git
                  </Link>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
