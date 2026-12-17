import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import {
  IskeletCubugu,
  IskeletSatirlari,
  IskeletSayfasi,
} from "@/components/EkranIskeleti";
import { BOLUM_BASLIGI, DUGME_BIRINCIL, KUTU } from "@/components/gorunum";
import { Ikon } from "@/components/Ikon";
import { TABLO_BASLIK } from "@/components/tablo";

import { DEGERLENDIRME_BASLIGI } from "./Degerlendirme360Ekrani";

const TABLO = "w-full border-separate border-spacing-0 text-left text-body-md";

/** Bölümdeki tablo: başlık satırı şerit, gövde çubuk (sütunlar veriye göre). */
function BolumTablosu({ sutun, satir }: { sutun: number; satir: number }) {
  return (
    <table className={TABLO}>
      <thead>
        <tr className="bg-krem">
          {Array.from({ length: sutun }, (_, i) => (
            <th key={i} scope="col" className={TABLO_BASLIK}>
              <IskeletCubugu className="h-4 w-20" />
            </th>
          ))}
        </tr>
      </thead>
      <IskeletSatirlari sutun={sutun} satir={satir} />
    </table>
  );
}

/** 360° sonuçları yüklenirken ekranın kendisi: araç kartı ve bölümler. */
export function Degerlendirme360Iskeleti() {
  return (
    <IskeletSayfasi>
      <header>
        <BaslikIpucu {...DEGERLENDIRME_BASLIGI} />
      </header>
      <div className="flex flex-col gap-5">
        <div className={`flex flex-col gap-4 ${KUTU}`}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className={DUGME_BIRINCIL}>
              <Ikon ad="yenile" />
              Yenile
            </span>
            <p className="flex items-center gap-1 text-body-sm text-muted-foreground">
              Son başarılı okuma: <IskeletCubugu className="h-4 w-28" />
            </p>
            <IskeletCubugu className="h-6 w-80 max-w-full" />
          </div>
          <AcilirFiltre
            etkinSayisi={0}
            sol={
              <p className="inline-flex items-center gap-2 text-body-md text-muted-foreground">
                Gösterilen: <IskeletCubugu className="h-7 w-32" />
                <IskeletCubugu className="h-4 w-40" />
              </p>
            }
            sag={
              <div className="flex items-center gap-2">
                <span className={DUGME_BIRINCIL}>CSV indir</span>
                <span className={DUGME_BIRINCIL}>PDF indir</span>
              </div>
            }
          >
            {null}
          </AcilirFiltre>
        </div>
        <section className={`flex flex-col gap-4 ${KUTU}`}>
          <h2 className={BOLUM_BASLIGI}>Program ve ekip sonuçları</h2>
          <BolumTablosu sutun={5} satir={4} />
        </section>
        <section className={`flex flex-col gap-5 ${KUTU}`}>
          <IskeletCubugu className="h-6 w-64" />
          <BolumTablosu sutun={6} satir={5} />
        </section>
      </div>
    </IskeletSayfasi>
  );
}
