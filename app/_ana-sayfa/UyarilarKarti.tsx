import Link from "next/link";

import { Ikon } from "@/components/Ikon";
import { PanoKarti, PanoMesaji } from "@/components/PanoKarti";
import { anaSayfaEkipOzeti } from "@/features/ekip-ozeti/ana-sayfa";
import { anaSayfaEtkinlikleri } from "@/features/etkinlikler/ana-sayfa";
import { anaSayfaIlerlemesi } from "@/features/program-ilerlemesi/ana-sayfa";
import { DUSUK_KATILIM_ESIGI } from "@/lib/etkinlik-katilim-ozeti";
import { SUREKLI_DUSUS_ETIKETI } from "@/lib/surekli-dusus";
import { EKRANLAR } from "@/lib/yetki";

import { ekipKisaltmasi } from "./metinler";

/** Kartta en çok bu kadar uyarı; fazlası "+N uyarı daha". */
const EN_COK = 6;

interface Uyari {
  anahtar: string;
  kisaltma: string;
  baslik: string;
  nedenler: string[];
  /** Sağdaki kısa etiket ve tonu. */
  etiket: string;
  ton: "destructive" | "warning";
}

const TON: Record<Uyari["ton"], string> = {
  destructive: "bg-destructive-subtle nokta-destructive",
  warning: "bg-warning-subtle nokta-warning",
};

/**
 * Ana sayfadaki "Dikkat gerektirenler" (eski adıyla Uyarılar) kartı (deneme/ui-ux). Yeni kural yok; var olan
 * işaretler tek listede:
 * - Program İlerlemesi'nin dikkat nedenleri (E6-T05): Katılım: Kritik,
 *   Üretim: Geride, Gelişim; seçili (aktif) sprint için.
 * - Ekip özetinin sürekli düşüş eğilimi (T-33.1).
 * - Bu ay düşük katılımlı etkinlikler (E10-T05, eşik %20).
 * Aynı ekibin uyarıları birleşir. Yalnızca ekip ve etkinlik düzeyi.
 */
export async function UyarilarKarti({ sira = 0 }: { sira?: number }) {
  const [ilerleme, ekipOzeti, etkinlikler] = await Promise.all([
    anaSayfaIlerlemesi(),
    anaSayfaEkipOzeti(),
    anaSayfaEtkinlikleri(),
  ]);
  const okunabilen = [ilerleme, ekipOzeti, etkinlikler].filter(
    (v) => v.durum !== "yetkisiz",
  );
  if (okunabilen.length === 0) return null;

  const ekipler = new Map<string, Uyari>();
  const ekle = (
    ad: string,
    neden: string,
    ton: Uyari["ton"],
    etiket: string,
  ) => {
    const mevcut = ekipler.get(ad);
    if (mevcut) {
      mevcut.nedenler.push(neden);
      if (ton === "destructive") {
        mevcut.ton = ton;
        mevcut.etiket = etiket;
      }
      return;
    }
    ekipler.set(ad, {
      anahtar: `ekip:${ad}`,
      kisaltma: ekipKisaltmasi(ad),
      baslik: ad,
      nedenler: [neden],
      etiket,
      ton,
    });
  };

  if (ilerleme.durum === "tamam") {
    for (const e of ilerleme.ekipler) {
      for (const n of e.nedenler) {
        ekle(
          e.ad,
          n.metin,
          n.sutun === "gelisim" ? "warning" : "destructive",
          n.sutun === "katilim"
            ? "Kritik"
            : n.sutun === "uretim"
              ? "Geride"
              : "Gelişim",
        );
      }
    }
  }
  if (ekipOzeti.durum === "tamam") {
    for (const s of ekipOzeti.satirlar) {
      if (s.surekliDusus) {
        ekle(
          s.ad,
          `${SUREKLI_DUSUS_ETIKETI}${s.surekliDususMetni ? ` (${s.surekliDususMetni})` : ""}`,
          "warning",
          "Düşüş",
        );
      }
    }
  }

  const uyarilar: Uyari[] = [...ekipler.values()];
  if (etkinlikler.durum === "tamam" && etkinlikler.dusukKatilimli > 0) {
    uyarilar.push({
      anahtar: "etkinlik",
      kisaltma: "ET",
      baslik: "Düşük katılımlı etkinlik",
      nedenler: [
        `Bu ay ${etkinlikler.dusukKatilimli} etkinlikte katılım %${DUSUK_KATILIM_ESIGI}'nin altında`,
      ],
      etiket: "Dikkat",
      ton: "warning",
    });
  }
  const okunamayan = okunabilen.some((v) => v.durum === "hata");
  const gorunen = uyarilar.slice(0, EN_COK);

  return (
    <PanoKarti
      baslik="Dikkat gerektirenler"
      adres={EKRANLAR.program_ilerlemesi.adres}
      adresAdi="Program İlerlemesi"
      sira={sira}
      yuzey="siyah"
      sag={
        <span className="bg-muted px-2.5 py-0.5 text-body-sm font-semibold text-foreground tabular-nums">
          {uyarilar.length} uyarı
        </span>
      }
    >
      {uyarilar.length === 0 ? (
        <p className="bg-muted px-4 py-3 text-body-md text-foreground">
          {okunamayan
            ? "Bazı veriler alınamadı; okunabilenlerde uyarı yok."
            : "Şu an dikkat gerektiren bir durum yok."}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {gorunen.map((u, i) => (
            <li
              key={u.anahtar}
              style={{ animationDelay: `${i * 50}ms` }}
              className="flex items-center gap-3 border border-border bg-card px-3.5 py-3 text-foreground transition-colors duration-200 ease-out hover:bg-muted motion-safe:animate-belir motion-reduce:transition-none"
            >
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center bg-brand font-heading text-label text-siyah"
              >
                {u.kisaltma}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-body-md font-semibold">
                  {u.baslik}
                </span>
                <span className="text-body-sm text-muted-foreground">
                  {u.nedenler.join(" · ")}
                </span>
              </span>
              <span
                className={`shrink-0 px-2.5 py-0.5 text-label text-foreground ${TON[u.ton]}`}
              >
                {u.etiket}
              </span>
            </li>
          ))}
        </ul>
      )}
      {uyarilar.length > EN_COK && (
        <p className="text-body-sm font-medium text-muted-foreground">
          +{uyarilar.length - EN_COK} uyarı daha
        </p>
      )}
      {okunamayan && uyarilar.length > 0 && (
        <PanoMesaji>Bazı veriler alınamadı; liste eksik olabilir.</PanoMesaji>
      )}
      <Link
        href={EKRANLAR.program_ilerlemesi.adres}
        prefetch={false}
        className="group/ac mt-auto inline-flex h-11 items-center justify-center gap-2 bg-petrol px-5 text-body-md font-medium text-petrol-metin transition-colors duration-200 ease-out hover:bg-petrol-hover motion-reduce:transition-none"
      >
        Bütün uyarıları gör
        <Ikon
          ad="ok"
          className="size-4 transition-transform duration-200 ease-out group-hover/ac:translate-x-0.5 motion-reduce:transition-none"
        />
      </Link>
    </PanoKarti>
  );
}
