import { FiltreFormu } from "@/components/FiltreFormu";
import Link from "next/link";

import { DonemKisayollari } from "@/components/DonemKisayollari";
import { EkipCokluSecim } from "@/components/EkipCokluSecim";
import { FiltreleriSifirla } from "@/components/FiltreleriSifirla";
import { TarihAraligiSecici } from "@/components/TarihAraligiSecici";
import { BOS_SONUC_MESAJLARI, sifirlaGosterilsinMi } from "@/lib/bos-sonuc";
import {
  filtreyiDegistir,
  ORTAK_FILTRE_VARSAYILAN,
  ortakFiltreSorgusu,
  type AdresParametreleri,
} from "@/lib/ortak-filtre";
import { DurumEtiketiRozeti } from "@/components/DurumEtiketi";
import { IlkYuklemeHatasi } from "@/components/IlkYuklemeHatasi";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import { KritikFiltresiDugmesi } from "@/components/KritikFiltresiDugmesi";
import { GizliFiltreAlanlari } from "@/components/GizliFiltreAlanlari";
import { SiralamaBasligi } from "@/components/SiralamaBasligi";
import { SiralanabilirTablo } from "@/components/SiralanabilirTablo";
import { DEVAM_SIRALAMA_ALANI } from "@/lib/devam-siralamasi";
import { oturumuOku } from "@/lib/oturum";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";

import {
  ETIKET_METINLERI,
  mentorMetni,
  type KritikEtiketi,
} from "@/lib/kritik-devamsizlik";

import { katilimciListesineEris } from "./erisim";
import { listeVerisiniOku } from "./veri";

const UYARILAR = {
  401: "Bu ekranı görmek için giriş yapın.",
  403: "403 Yetkisiz Erişim",
  503: "Erişim kaydı yazılamadığı için liste gösterilemiyor.",
} as const;

/**
 * Katılımcı devam listesi ekranı (T-21.1, US-21). Rol sunucuda kontrol edilir;
 * Direktörlük dışındaki hesaplara ekran hiç render edilmez. Listede görünen
 * her katılımcı için erişim kaydı yazılır.
 */
/**
 * Uyarı etiketleri (T-27.1). Metin her zaman yazılı; durum rengi yalnızca
 * ikonda ve tonlu zeminde, yazı text rengindedir (DESIGN_RULES §4, §8 ".state").
 */
const UYARI_GORUNUMU: Record<
  KritikEtiketi,
  { zemin: string; ikonRengi: string; ikon: string }
> = {
  kritik_devamsizlik: {
    zemin: "bg-destructive-subtle",
    ikonRengi: "text-destructive",
    ikon: "▼",
  },
  kayit_eksik: {
    zemin: "bg-warning-subtle",
    ikonRengi: "text-warning",
    ikon: "!",
  },
};

function UyariRozeti({ etiket }: { etiket: KritikEtiketi }) {
  const g = UYARI_GORUNUMU[etiket];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-body-sm font-medium text-foreground ${g.zemin}`}
    >
      <span aria-hidden="true" className={g.ikonRengi}>
        {g.ikon}
      </span>
      {ETIKET_METINLERI[etiket]}
    </span>
  );
}

export async function KatilimciListesiEkrani({
  parametreler,
}: {
  parametreler: AdresParametreleri;
}) {
  const sonuc = await katilimciListesineEris({
    oturum: await oturumuOku(),
    parametreler,
    veriOku: listeVerisiniOku,
    depo: erisimKaydiDeposu,
  });
  // Son güncelleme okumanın kendisinden (Performans 2); okumadan sonra.
  const sonGuncelleme = await okumaGuncellemesi("gunluk");

  if (sonuc.durum !== 200) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p
          role="alert"
          className="text-heading-md text-foreground nokta-destructive"
        >
          {UYARILAR[sonuc.durum]}
        </p>
      </main>
    );
  }

  const {
    veriDurumu,
    secenekler,
    filtre,
    sinir,
    kisayol,
    bosSonuc,
    kritikBosMetni,
    satirlar,
  } = sonuc;
  const kayitEksikVar = satirlar.some((s) => s.kayitEksikEtkinlik > 0);

  return (
    <main className="flex flex-1 flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-heading-lg">
          Katılımcı devam listesi
        </h1>
        <p className="text-body-md text-muted-foreground">
          Seçilen ekiplerdeki ya da tüm programdaki katılımcıların katıldığı ve
          devamsız olduğu etkinlikler ile devam oranı. Her katılımcı için
          programa başladığı tarihten sonraki etkinlikler sayılır. Haftalık
          değişim, son biten haftanın oranının bir önceki haftaya göre farkıdır
          (puan).
        </p>
      </header>

      <section className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <DonemKisayollari filtre={filtre} girdi={kisayol} />
          <KritikFiltresiDugmesi filtre={filtre} />
        </div>
        <FiltreFormu className="flex flex-wrap items-end gap-3">
          <EkipCokluSecim
            key={filtre.ekipler.join("|")}
            secenekler={secenekler}
            secili={filtre.ekipler}
          />
          <TarihAraligiSecici
            key={ortakFiltreSorgusu(
              filtreyiDegistir(ORTAK_FILTRE_VARSAYILAN, {
                tarih: filtre.tarih,
              }),
            )}
            tarih={filtre.tarih}
            sinir={sinir}
          />
          <GizliFiltreAlanlari filtre={filtre} />
          <button
            type="submit"
            className="inline-flex h-8 items-center justify-center rounded-sm bg-primary px-3 text-body-md text-primary-foreground hover:bg-primary-hover font-medium"
          >
            Göster
          </button>
          <FiltreleriSifirla
            filtre={filtre}
            gorunur={sifirlaGosterilsinMi(filtre, bosSonuc)}
          />
        </FiltreFormu>

        {veriDurumu === "gorunum_yok" && (
          <p className="text-body-sm text-muted-foreground">
            Dijital Günlük katılım görünümü henüz yok; oranlar &quot;—&quot;
            görünüyor.
          </p>
        )}

        <OrtakYenileme
          hata={veriDurumu === "hata"}
          sonGuncelleme={sonGuncelleme}
          kaynak="Dijital Günlük"
          bos={<IlkYuklemeHatasi metin="Katılımcıların devam oranları" />}
        >
          {veriDurumu === "hata" ? null : veriDurumu === "yetkisiz" ? (
            <p
              role="alert"
              className="text-body-md text-foreground nokta-destructive"
            >
              Katılım verisini görme izniniz yok.
            </p>
          ) : bosSonuc !== null ? (
            <p role="status" className="text-body-md text-muted-foreground">
              {BOS_SONUC_MESAJLARI[bosSonuc]}
            </p>
          ) : kritikBosMetni !== null ? (
            <p role="status" className="text-body-md text-muted-foreground">
              {kritikBosMetni}
            </p>
          ) : (
            <SiralanabilirTablo
              filtre={filtre}
              className="w-full text-left text-body-md"
              baslik={
                <thead className="text-label text-muted-foreground">
                  <tr className="border-b border-border">
                    <th scope="col" className="px-3 py-2">
                      Ad Soyad
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Rol
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Ekip
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      Katıldığı Etkinlik
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      Devamsız Olduğu Etkinlik
                    </th>
                    <SiralamaBasligi
                      filtre={filtre}
                      alan={DEVAM_SIRALAMA_ALANI}
                    >
                      Devam Oranı (%)
                    </SiralamaBasligi>
                    <th scope="col" className="px-3 py-2">
                      Durum
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      Haftalık Değişim
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Uyarı
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Mentor
                    </th>
                  </tr>
                </thead>
              }
              // Sıralama tarayıcıda (T-0.16); satırlar sunucuda ilk sıralamayla.
              satirlar={satirlar.map((s) => ({
                anahtar: s.id,
                devam: { oran: s.oran, devamsiz: s.devamsizEtkinlik },
                satir: (
                  <tr className="border-b border-border hover:bg-muted">
                    <td className="px-3 py-2">
                      {/* Etkinlik bazlı katılım detayı (T-22.1). */}
                      <Link
                        prefetch={false}
                        href={`/katilim/katilimcilar/${s.id}`}
                        className="font-medium text-foreground underline-offset-2 hover:underline"
                      >
                        {s.ad}
                      </Link>
                    </td>
                    <td className="px-3 py-2">{s.rol}</td>
                    <td className="px-3 py-2">{s.ekip ?? "—"}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {s.katildigiEtkinlik}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {s.devamsizEtkinlik}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {s.oranMetni}
                    </td>
                    <td className="px-3 py-2">
                      {/* Dönem oranına göre (T-26.0, T-27.1); tarih aralığından bağımsız. */}
                      <DurumEtiketiRozeti durum={s.durum} />
                    </td>
                    <td
                      className={
                        s.degisim === null
                          ? "px-3 py-2 text-right text-muted-foreground"
                          : s.degisim.yon === "artis"
                            ? "px-3 py-2 text-right"
                            : s.degisim.yon === "dusus"
                              ? "px-3 py-2 text-right"
                              : "px-3 py-2 text-right"
                      }
                    >
                      {s.degisimIkonu && (
                        <span aria-hidden="true" className="mr-1">
                          {s.degisimIkonu}
                        </span>
                      )}
                      <span className="tabular-nums">{s.degisimMetni}</span>
                    </td>
                    <td className="px-3 py-2">
                      {s.etiketler.length === 0 ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <span className="flex flex-wrap gap-1">
                          {s.etiketler.map((e) => (
                            <UyariRozeti key={e} etiket={e} />
                          ))}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2">{mentorMetni(s)}</td>
                  </tr>
                ),
              }))}
            />
          )}
        </OrtakYenileme>

        {kayitEksikVar && (
          <p className="text-body-sm text-muted-foreground">
            Kaydı eksik olan etkinlikler (kaynağın o etkinlik için başarılı
            senkronu yok) katıldığı ya da devamsız etkinliklere ve orana
            sayılmaz.
          </p>
        )}
      </section>
    </main>
  );
}
