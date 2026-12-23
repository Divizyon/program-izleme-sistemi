"use client";

import { useEffect, useRef, useState } from "react";

import { Ikon } from "@/components/Ikon";
import { yetkinlikAdi } from "@/lib/yetkinlik-adlari";
import type {
  DonemGorunumu,
  KisiPuanSatiri,
} from "@/lib/degerlendirme-360/okuma";

import { KATILIMCI_DETAYI_METINLERI as M } from "./katilimci-detayi";
import { envanterDegisimi, KOR_NOKTA, kisiEtiketleri } from "./sonuc-sayfalari";
import {
  AD_HUCRESI,
  BASLIK,
  Bos,
  farkYaz,
  HUCRE,
  isaretRengi,
  KART,
  KART_BASLIGI,
  puanYazOndalikli,
  Rozet,
  SAYI,
  Sayfalama,
  TabloKabi,
} from "./sonuc-parcalari";

/** Sayfa kaydırılmadan sığan satır sayısı (PO, 22 Aralık). */
const SAYFA_BOYU = 8;
const GRUP =
  "border-b border-sonuc-vurgu/50 px-2 pb-1.5 text-center text-label font-bold text-sonuc-vurgu";
const SAYI_HUCRE = `${HUCRE} text-center font-medium text-foreground ${SAYI}`;
const SAYI_BASLIK = `${BASLIK} text-center`;

/** 2. sayfa: kişi başına 360 ve envanter puanları, 360'ın açık uçlu cevapları. */
export function KatilimciPuanlari({
  donemler,
  metinGorunur,
}: {
  donemler: readonly DonemGorunumu[];
  /** Açık uçlu cevaplar yalnız Direktörlükte. */
  metinGorunur: boolean;
}) {
  const satirlar = donemler.flatMap((d) => d.kisiPuanlari);
  const etiketler = kisiEtiketleri(donemler);
  const [acik, setAcik] = useState<KisiPuanSatiri | null>(null);
  const [sayfaNo, setSayfaNo] = useState(1);
  const sayfaSayisi = Math.max(1, Math.ceil(satirlar.length / SAYFA_BOYU));
  const sayfa = Math.min(sayfaNo, sayfaSayisi);
  const bas = (sayfa - 1) * SAYFA_BOYU;
  const gorunen = satirlar.slice(bas, bas + SAYFA_BOYU);

  return (
    <section
      aria-labelledby="katilimci-puanlari"
      className={`${KART} flex flex-col gap-4`}
    >
      <h2 id="katilimci-puanlari" className={KART_BASLIGI}>
        Katılımcı puanları
      </h2>
      {satirlar.length === 0 ? (
        <Bos>{M.katilimciYok}</Bos>
      ) : (
        <>
          <TabloKabi className="envanter-sigar">
            <thead>
              <tr>
                <td colSpan={2} />
                <th scope="colgroup" colSpan={4} className={GRUP}>
                  360° puanları
                </th>
                <td colSpan={2} />
                <th scope="colgroup" colSpan={3} className={GRUP}>
                  Envanter
                </th>
                <td colSpan={2} />
              </tr>
              <tr>
                <th scope="col" className={BASLIK}>
                  Katılımcı
                </th>
                <th scope="col" className={BASLIK}>
                  Ekip · alan
                </th>
                {["Öz", "Akran", "Mentor", "Yürütücü", "Teknik"].map((b) => (
                  <th key={b} scope="col" className={SAYI_BASLIK}>
                    {b}
                  </th>
                ))}
                <th scope="col" className={BASLIK}>
                  Genel dönem puanı
                </th>
                {["Başı", "Sonu", "Fark"].map((b) => (
                  <th key={b} scope="col" className={SAYI_BASLIK}>
                    {b}
                  </th>
                ))}
                <th scope="col" className={BASLIK}>
                  Öz algı
                </th>
                <th scope="col" className={BASLIK}>
                  Açık uçlu
                </th>
              </tr>
            </thead>
            <tbody>
              {gorunen.map((s) => {
                const p = s.puanlar;
                const fark = envanterDegisimi(s);
                return (
                  <tr key={`${s.katilimciId}|${s.ekip}`}>
                    <th scope="row" className={AD_HUCRESI}>
                      {s.katilimci}
                    </th>
                    <td
                      // Dar dizüstünde satır büyümesin: ad tek satırda kısalır.
                      title={
                        s.teknikAlan ? `${s.ekip} · ${s.teknikAlan}` : s.ekip
                      }
                      className={`${HUCRE} text-label font-normal text-sonuc-soluk lg:max-[90rem]:w-full lg:max-[90rem]:max-w-0 lg:max-[90rem]:truncate`}
                    >
                      {s.teknikAlan ? `${s.ekip} · ${s.teknikAlan}` : s.ekip}
                    </td>
                    <td className={SAYI_HUCRE}>
                      {puanYazOndalikli(p.self_score)}
                    </td>
                    <td className={SAYI_HUCRE}>
                      {puanYazOndalikli(p.teammate_score)}
                    </td>
                    <td className={SAYI_HUCRE}>
                      {puanYazOndalikli(p.mentor_score)}
                    </td>
                    <td className={SAYI_HUCRE}>
                      {puanYazOndalikli(p.program_team_score)}
                    </td>
                    <td className={SAYI_HUCRE}>
                      {puanYazOndalikli(p.technical_score)}
                    </td>
                    <td className={HUCRE}>
                      <span className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="hidden h-1.5 w-10 shrink-0 min-[90rem]:block min-[100rem]:w-20 overflow-hidden rounded-hap bg-sonuc-gelismeli/60"
                        >
                          <span
                            className="block h-full rounded-hap bg-canli"
                            style={{
                              width: `${((p.overall_score ?? 0) / 5) * 100}%`,
                            }}
                          />
                        </span>
                        <span className={`font-bold text-foreground ${SAYI}`}>
                          {puanYazOndalikli(p.overall_score)}
                        </span>
                      </span>
                    </td>
                    <td
                      className={`${HUCRE} text-center font-medium text-sonuc-soluk ${SAYI}`}
                    >
                      {puanYazOndalikli(p.baseline_inventory_score)}
                    </td>
                    <td className={SAYI_HUCRE}>
                      {puanYazOndalikli(p.end_inventory_score)}
                    </td>
                    <td
                      className={`${HUCRE} text-center font-medium ${SAYI} ${isaretRengi(fark)}`}
                    >
                      {farkYaz(fark)}
                    </td>
                    <td className={HUCRE}>
                      <span className="flex items-center gap-1">
                        {(etiketler.get(s.katilimciId) ?? []).map((e) => (
                          <Rozet
                            key={e}
                            tur={e === KOR_NOKTA ? "olumsuz" : "olumlu"}
                          >
                            {e}
                          </Rozet>
                        ))}
                      </span>
                    </td>
                    <td className={HUCRE}>
                      {metinGorunur ? (
                        <button
                          type="button"
                          onClick={() => setAcik(s)}
                          aria-label={`${s.katilimci} · cevapları gör`}
                          className="inline-flex h-7 items-center rounded-hap border border-sonuc-gelismeli px-3 text-label font-bold whitespace-nowrap text-foreground transition-colors duration-200 hover:border-sonuc-vurgu motion-reduce:transition-none"
                        >
                          Cevapları gör
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TabloKabi>
          <Sayfalama sayfa={sayfa} sayfaSayisi={sayfaSayisi} git={setSayfaNo}>
            {`${bas + 1}–${bas + gorunen.length} / ${satirlar.length} katılımcı`}
          </Sayfalama>
        </>
      )}
      {acik && (
        <CevapPenceresi
          kisi={acik}
          donemler={donemler}
          kapat={() => setAcik(null)}
        />
      )}
    </section>
  );
}

function CevapPenceresi({
  kisi,
  donemler,
  kapat,
}: {
  kisi: KisiPuanSatiri;
  donemler: readonly DonemGorunumu[];
  kapat: () => void;
}) {
  const pencere = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    pencere.current?.showModal();
  }, []);
  const metinler = donemler
    .flatMap((d) => d.metinler)
    .filter((m) => m.katilimciId === kisi.katilimciId);

  return (
    <dialog
      ref={pencere}
      aria-label={`${kisi.katilimci} · açık uçlu cevaplar`}
      onClose={kapat}
      // Karartılmış alana tıklanınca kapanır; Esc tarayıcıdan.
      onClick={(e) => {
        if (e.target === e.currentTarget) pencere.current?.close();
      }}
      className="m-auto max-h-full w-full max-w-2xl overflow-y-auto bg-transparent p-4 backdrop:bg-page/70"
    >
      <div className="flex flex-col gap-4 rounded-sonuc border border-sonuc-cizgi bg-sonuc-zemin p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className={KART_BASLIGI}>
            {kisi.katilimci} · açık uçlu cevaplar
          </h2>
          <button
            type="button"
            aria-label="Kapat"
            onClick={() => pencere.current?.close()}
            className="inline-flex size-9 items-center justify-center rounded-sonuc-ic border border-sonuc-cizgi text-foreground hover:bg-sonuc-ic"
          >
            <Ikon ad="kapat" />
          </button>
        </div>
        {metinler.length === 0 ? (
          <Bos>360° değerlendirmesinde açık uçlu cevap yok.</Bos>
        ) : (
          <ul className="flex flex-col gap-3">
            {metinler.map((m, i) => (
              <li
                key={i}
                className="ic-kutu rounded-sonuc-ic border border-sonuc-cizgi p-3"
              >
                <p className="text-label text-muted-foreground">
                  {m.rol} · {yetkinlikAdi(m.yetkinlik)} · {m.soru}
                </p>
                <p className="mt-1 text-body-md whitespace-pre-wrap text-foreground">
                  {m.metin ?? "—"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}
