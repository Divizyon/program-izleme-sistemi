import Link from "next/link";

import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { DonemKisayollari } from "@/components/DonemKisayollari";
import { EkipCokluSecim } from "@/components/EkipCokluSecim";
import { FiltreFormu } from "@/components/FiltreFormu";
import { FiltreleriSifirla } from "@/components/FiltreleriSifirla";
import { TarihAraligiSecici } from "@/components/TarihAraligiSecici";
import { BOS_SONUC_MESAJLARI, sifirlaGosterilsinMi } from "@/lib/bos-sonuc";
import { donemKisayollari } from "@/lib/donem-kisayollari";
import {
  filtreyiDegistir,
  ORTAK_FILTRE_VARSAYILAN,
  ortakFiltreSorgusu,
  type AdresParametreleri,
} from "@/lib/ortak-filtre";
import { DurumEtiketiRozeti } from "@/components/DurumEtiketi";
import { Ikon } from "@/components/Ikon";
import { IlkYuklemeHatasi } from "@/components/IlkYuklemeHatasi";
import { OrtakYenileme } from "@/components/OrtakYenileme";
import { KritikFiltresiDugmesi } from "@/components/KritikFiltresiDugmesi";
import { GizliFiltreAlanlari } from "@/components/GizliFiltreAlanlari";
import { SiralamaBasligi } from "@/components/SiralamaBasligi";
import { SiralanabilirTablo } from "@/components/SiralanabilirTablo";
import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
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

// Başlık hücresi: Ekip özeti tablosuyla aynı tek şerit (krem bant, büyük ve
// koyu Montserrat, uçları yuvarlak). globals.css'teki thead taban stilinin
// yerine geçer.
const BASLIK =
  "border-b-0 px-4 py-3 font-heading text-heading-sm whitespace-nowrap text-foreground";

/** Ad ve soyadın baş harfleri (ör. "Ayşe Yılmaz" → "AY"). */
function basHarfler(ad: string): string {
  return ad
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toLocaleUpperCase("tr"))
    .join("");
}

function UyariRozeti({ etiket }: { etiket: KritikEtiketi }) {
  const g = UYARI_GORUNUMU[etiket];
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-body-sm font-medium text-foreground ${g.zemin}`}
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
  // Kutudaki etkin filtreler: ekip seçimi ve kısayola uymayan özel tarih.
  const ozelTarih =
    filtre.tarih.tur === "aralik" &&
    !donemKisayollari(filtre, kisayol).some((k) => k.secili);
  const etkinFiltre = (filtre.ekipler.length > 0 ? 1 : 0) + (ozelTarih ? 1 : 0);

  return (
    <main className="flex flex-1 flex-col gap-5 p-6">
      <header className="motion-safe:animate-belir">
        <BaslikIpucu
          baslik="Katılımcı devam listesi"
          aciklama={[
            "Seçilen ekiplerdeki ya da tüm programdaki katılımcıların katıldığı ve devamsız olduğu etkinlikler ile devam oranı.",
            "Her katılımcı için programa başladığı tarihten sonraki etkinlikler sayılır.",
            "Haftalık değişim, son biten haftanın oranının bir önceki haftaya göre farkıdır (puan).",
          ]}
        />
      </header>

      {/* Filtreler: dönem kısayolları ve kritik filtresi her zaman görünür;
          ekip ve tarih seçimi "Filtrele" ile açılan kutuda. */}
      <section
        aria-label="Filtreler"
        className="kart border border-border bg-card p-5 shadow-card motion-safe:animate-belir"
      >
        <AcilirFiltre
          sol={<DonemKisayollari filtre={filtre} girdi={kisayol} />}
          sag={<KritikFiltresiDugmesi filtre={filtre} />}
          etkinSayisi={etkinFiltre}
        >
          <FiltreFormu className="flex flex-col gap-2">
            <div className="flex flex-col gap-2 divide-y divide-border">
              <EkipCokluSecim
                // Anahtar filtre değişince bileşeni sıfırlar; ön ek, iki seçicinin
                // anahtarı boşken çakışmasını önler.
                key={`ekip:${filtre.ekipler.join("|")}`}
                secenekler={secenekler}
                secili={filtre.ekipler}
              />
              <TarihAraligiSecici
                key={`tarih:${ortakFiltreSorgusu(
                  filtreyiDegistir(ORTAK_FILTRE_VARSAYILAN, {
                    tarih: filtre.tarih,
                  }),
                )}`}
                tarih={filtre.tarih}
                sinir={sinir}
              />
            </div>
            <GizliFiltreAlanlari filtre={filtre} />
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-1 pt-2">
              <FiltreleriSifirla
                filtre={filtre}
                gorunur={sifirlaGosterilsinMi(filtre, bosSonuc)}
              />
              <button
                type="submit"
                className="group/goster inline-flex h-9 items-center justify-center gap-2 bg-primary ps-4 pe-3 text-body-md font-medium text-primary-foreground shadow-card transition-[background-color,translate,box-shadow] duration-200 ease-out hover:-translate-y-px hover:bg-primary-hover hover:shadow-md active:translate-y-0 motion-reduce:transition-none"
              >
                Göster
                <span className="transition-transform duration-200 ease-out group-hover/goster:translate-x-0.5 motion-reduce:transition-none">
                  <Ikon ad="ok" />
                </span>
              </button>
            </div>
          </FiltreFormu>
        </AcilirFiltre>
      </section>

      <section className="kart flex flex-col gap-4 border border-border bg-card p-5 shadow-card motion-safe:animate-belir">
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
            <div className="-mx-1 overflow-x-auto px-1">
              <SiralanabilirTablo
                filtre={filtre}
                className="w-full border-separate border-spacing-0 text-left text-body-md"
                baslik={
                  <thead>
                    <tr className="bg-krem">
                      <th scope="col" className={BASLIK}>
                        Ad Soyad
                      </th>
                      <th scope="col" className={BASLIK}>
                        Rol
                      </th>
                      <th scope="col" className={BASLIK}>
                        Ekip
                      </th>
                      <th scope="col" className={`${BASLIK} text-right`}>
                        Katıldığı Etkinlik
                      </th>
                      <th scope="col" className={`${BASLIK} text-right`}>
                        Devamsız Olduğu Etkinlik
                      </th>
                      <SiralamaBasligi
                        filtre={filtre}
                        alan={DEVAM_SIRALAMA_ALANI}
                        className={`${BASLIK} text-right`}
                      >
                        Devam Oranı (%)
                      </SiralamaBasligi>
                      <th scope="col" className={BASLIK}>
                        Durum
                      </th>
                      <th scope="col" className={`${BASLIK} text-right`}>
                        Haftalık Değişim
                      </th>
                      <th scope="col" className={BASLIK}>
                        Uyarı
                      </th>
                    </tr>
                  </thead>
                }
                // Sıralama tarayıcıda (T-0.16); satırlar sunucuda ilk sıralamayla.
                satirlar={satirlar.map((s, i) => ({
                  anahtar: s.id,
                  devam: { oran: s.oran, devamsiz: s.devamsizEtkinlik },
                  satir: (
                    <tr
                      style={{ animationDelay: `${Math.min(i, 20) * 30}ms` }}
                      className={`${SATIR} motion-safe:animate-belir [&>td]:border-b [&>td]:border-border [&>td]:px-4 [&>td]:py-3`}
                    >
                      <td className={ILK_HUCRE}>
                        {/* Etkinlik bazlı katılım detayı (T-22.1). */}
                        <Link
                          prefetch={false}
                          href={`/katilim/katilimcilar/${s.id}`}
                          className={`group/ad flex items-center gap-3 font-medium whitespace-nowrap text-foreground ${ILK_HUCRE_ICERIK}`}
                        >
                          <span
                            aria-hidden="true"
                            className="flex size-8 shrink-0 items-center justify-center bg-muted font-heading text-label text-foreground transition-colors duration-200 group-hover/satir:bg-primary group-hover/satir:text-primary-foreground"
                          >
                            {basHarfler(s.ad)}
                          </span>
                          <span className="flex min-w-0 flex-col">
                            <span className="underline-offset-4 group-hover/ad:underline group-hover/ad:decoration-primary group-hover/ad:decoration-2">
                              {s.ad}
                            </span>
                            {/* Mentor ayrı sütun değil, adın altında. */}
                            <span className="text-body-sm font-normal text-muted-foreground">
                              <span className="sr-only">Mentor: </span>
                              {mentorMetni(s)}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="text-muted-foreground">{s.rol}</td>
                      <td>{s.ekip ?? "—"}</td>
                      <td className="text-right tabular-nums">
                        {s.katildigiEtkinlik}
                      </td>
                      <td className="text-right tabular-nums">
                        {s.devamsizEtkinlik}
                      </td>
                      <td className="text-right font-medium tabular-nums">
                        {s.oranMetni}
                      </td>
                      <td>
                        {/* Dönem oranına göre (T-26.0, T-27.1); tarih aralığından bağımsız. */}
                        <DurumEtiketiRozeti durum={s.durum} />
                      </td>
                      <td
                        className={
                          s.degisim === null
                            ? "text-right text-muted-foreground"
                            : "text-right"
                        }
                      >
                        {s.degisimIkonu && (
                          <span aria-hidden="true" className="me-1">
                            {s.degisimIkonu}
                          </span>
                        )}
                        <span className="tabular-nums">{s.degisimMetni}</span>
                      </td>
                      <td>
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
                    </tr>
                  ),
                }))}
              />
            </div>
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
