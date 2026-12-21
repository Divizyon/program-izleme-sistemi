import {
  bosSonucDurumu,
  etkinlikKaydiVarMi,
  type BosSonuc,
} from "@/lib/bos-sonuc";
import { istanbulGunu } from "@/lib/devam";
import type { KisayolGirdisi } from "@/lib/donem-kisayollari";
import type { TopluErisimKaydiDeposu } from "@/lib/erisim-kaydi";
import {
  ortakFiltreyiOku,
  programGunleriniSuz,
  tarihAraligindaMi,
  type AdresParametreleri,
  type OrtakFiltre,
} from "@/lib/ortak-filtre";
import {
  programSiniri,
  tarihiProgramaSinirla,
  type ProgramSiniri,
} from "@/lib/tarih-araligi";
import type { ErisimDurumu, Oturum } from "@/lib/yetki";

import {
  agacModeli,
  ekipSecenekleri,
  esigiOku,
  trendModeli,
  type AgacModeli,
  type Esik,
  type EkipSecenegi,
  type TrendModeli,
} from "./agac";
import { katilimciListesiErisimi } from "./erisim";
import type { ListeVerisi } from "./liste";
import { devamla } from "@/lib/devam-sayilari";

// Katılımcılar ekranına erişim ve ekranın modeli (196). Sıra: rol kontrolü,
// veri, erişim kaydı, gösterim. Rol kuralı eski liste ekranıyla aynıdır
// (katilimciListesiErisimi); ekran anahtarı `katilimci_listesi` kalır.
//
// Ağaçta görünen her katılımcı için bir erişim kaydı yazılır (kişi adı ve
// oranları istemciye gider; kişi kartı açılmasa da). Kayıtlar tek istekle
// yazılır; yazılamazsa ekran gösterilmez (503). Bu ekranda sistemin kritik
// filtresi uygulanmaz: "Yalnızca kritik" anahtarı kişileri çıkarmaz,
// kritik olmayanları soluklaştırır (istemcide); bu yüzden ağaçtaki herkes
// kayıt altındadır.

export type AgacErisimSonucu =
  | {
      durum: 200;
      veriDurumu: ListeVerisi["durum"];
      secenekler: EkipSecenegi[];
      filtre: OrtakFiltre;
      esik: Esik;
      sinir: ProgramSiniri | null;
      kisayol: KisayolGirdisi;
      bosSonuc: BosSonuc | null;
      agac: AgacModeli;
      trend: TrendModeli;
    }
  /** 401 oturum yok · 403 rol yetmiyor · 503 erişim kaydı yazılamadı */
  | { durum: 401 | 403 | 503 };

export interface AgacErisimGirdisi {
  oturum: Oturum;
  parametreler: AdresParametreleri;
  veriOku: () => Promise<ListeVerisi>;
  depo: TopluErisimKaydiDeposu;
  simdi?: () => Date;
}

const BOS_AGAC: AgacModeli = {
  kisiSayisi: 0,
  ekipSayisi: 0,
  ekipler: [],
  sprintAdi: null,
};

export async function katilimcilarAgaciniKur({
  oturum,
  parametreler,
  veriOku,
  depo,
  simdi = () => new Date(),
}: AgacErisimGirdisi): Promise<AgacErisimSonucu> {
  const erisim: ErisimDurumu = katilimciListesiErisimi(oturum);
  if (erisim === 401 || oturum === null) return { durum: 401 };
  if (erisim !== 200) return { durum: 403 };

  const okuma = await veriOku();
  const veri = "girdi" in okuma ? okuma.girdi : null;
  const secenekler = veri ? ekipSecenekleri(veri.katilimcilar) : [];
  const sinir = veri ? programSiniri(veri.programGunleri) : null;
  // Program dışına taşan aralık Tüm Program'a düşer (T-36.1).
  const filtre = tarihiProgramaSinirla(
    ortakFiltreyiOku(parametreler, { ekipler: secenekler.map((s) => s.ad) }),
    sinir,
  );
  const esik = esigiOku(parametreler.esik);
  const programGunleri = veri
    ? programGunleriniSuz(filtre, veri.programGunleri)
    : [];
  const etkinlikler = veri
    ? veri.etkinlikler.filter((e) => tarihAraligindaMi(filtre, e.gun))
    : [];
  const { agac, bosSonuc } = await devamla(veri, () => {
    const agac = veri
      ? agacModeli(veri, filtre.ekipler, etkinlikler, esik)
      : BOS_AGAC;
    const bosSonuc: BosSonuc | null =
      okuma.durum === "program_yok"
        ? "program_gunu_yok"
        : veri
          ? bosSonucDurumu({
              programGunleri,
              kayitVar:
                okuma.durum === "gorunum_yok" ||
                etkinlikKaydiVarMi({
                  etkinlikler,
                  kayitlar: veri.kayitlar,
                  sayilar: veri.sayilar,
                  katilimciIdleri: agac.ekipler.flatMap((e) =>
                    e.kisiler.map((k) => k.id),
                  ),
                }),
            })
          : null;
    return { agac, bosSonuc };
  });
  // Gösterilecek veri yoksa ağaç çizilmez; kayıt da yazılmaz.
  const gorunen = bosSonuc === null ? agac : BOS_AGAC;

  const kisiler = gorunen.ekipler.flatMap((e) => e.kisiler);
  if (kisiler.length > 0) {
    const zaman = simdi();
    try {
      await depo.ekleHepsi(
        kisiler.map((k) => ({
          kullaniciId: oturum.kullaniciId,
          katilimciId: k.id,
          ekran: "katilimci_listesi" as const,
          zaman,
        })),
      );
    } catch {
      return { durum: 503 };
    }
  }

  return {
    durum: 200,
    veriDurumu: okuma.durum,
    secenekler,
    filtre,
    esik,
    sinir,
    kisayol: { bugun: veri?.bugun ?? istanbulGunu(simdi()), sinir },
    bosSonuc,
    agac: gorunen,
    trend: veri
      ? await devamla(veri, () => trendModeli(veri, filtre, esik))
      : { haftalik: [], sprint: [] },
  };
}
