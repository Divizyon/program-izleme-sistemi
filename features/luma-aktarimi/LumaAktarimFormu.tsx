"use client";

import { useActionState } from "react";

import { AcilirSecim } from "@/components/AcilirSecim";
import { LUMA_CSV_EN_BUYUK_BAYT } from "@/lib/luma";

import { lumaCsvsiniAktarEylemi } from "./actions";
import type { AktarSonucu } from "./aktar";
import { DUGME_BIRINCIL } from "@/components/gorunum";

/** Ekranda gösterilen en çok satır hatası; fazlası sayıyla yazılır. */
const EN_COK_SATIR_HATASI = 20;

const BASLANGIC: AktarSonucu = { durum: "bos" };

export interface AktarimEtkinligi {
  id: string;
  /** "Ad · GG.AA.YYYY SS:dd" */
  etiket: string;
}

/**
 * Luma kayıtlarını içe aktarma (E10-T06). Direktörlük etkinliği ortak
 * etkinlik listesinden seçer ve Luma'dan indirdiği CSV'yi yükler. Aynı
 * etkinliğin yeni dosyası o etkinliğin kayıtlarını değiştirir. Doğrulama
 * sunucuda; geçersiz satırlar satır numarası ve nedeniyle listelenir.
 */
export function LumaAktarimFormu({
  etkinlikler,
}: {
  etkinlikler: AktarimEtkinligi[];
}) {
  const [sonuc, eylem, bekliyor] = useActionState(
    lumaCsvsiniAktarEylemi,
    BASLANGIC,
  );

  return (
    // Her zaman açık kutu (deneme/ui-ux, 16 Aralık): katlanmaz.
    <section
      aria-label="Luma kayıtlarını içe aktar"
      className="flex h-full w-full flex-col gap-3 rounded-md border border-border bg-card p-5 shadow-card"
    >
      {/* tasarim-kurallari-yoksay: İçe aktar kutusunun büyük başlığı (istisna, DESIGN_RULES §13). */}
      <h2 className="flex items-center gap-2 font-heading text-heading-lg text-foreground before:h-6 before:w-1 before:bg-baslik-cizgi">
        İçe aktar · Luma kayıtları (CSV)
      </h2>
      {etkinlikler.length === 0 ? (
        <p className="mt-3 text-body-md text-muted-foreground">
          Seçilecek etkinlik yok. Luma etkinliğinin önce ortak etkinlik
          listesine girilmesi gerekiyor.
        </p>
      ) : (
        <form action={eylem} className="mt-3 flex flex-col gap-3">
          <div className="flex flex-col items-start gap-3">
            {/* Sitenin açılır seçimi (tikli liste); tarayıcı listesi yerine
                (deneme/ui-ux, 16 Aralık). Değer gizli alanla gönderilir. */}
            <div className="flex w-full flex-col gap-1">
              <span className="text-label text-muted-foreground">Etkinlik</span>
              <AcilirSecim
                name="etkinlik"
                required
                aria-label="Etkinlik"
                yerTutucu="Etkinlik seçin"
                className="w-full"
                secenekler={etkinlikler.map((e) => ({
                  deger: e.id,
                  etiket: e.etiket,
                }))}
              />
            </div>
            <label className="flex flex-col gap-1 text-label text-muted-foreground">
              Luma CSV dosyası
              <input
                name="dosya"
                type="file"
                accept=".csv,text/csv"
                required
                className="w-full text-body-md text-foreground"
              />
            </label>
            <button
              type="submit"
              disabled={bekliyor}
              className={DUGME_BIRINCIL}
            >
              {bekliyor ? "Aktarılıyor…" : "İçe aktar"}
            </button>
          </div>
          <p className="text-body-sm text-muted-foreground">
            Dosya tek etkinliğin kayıtlarını içermeli (en çok{" "}
            {LUMA_CSV_EN_BUYUK_BAYT / 1024} KB). Aynı etkinliğe yeni dosya
            yüklenirse eski kayıtların yerini alır. Kayıt olan yalnız onaylı
            (approved) kayıtlardır.
          </p>
          <AktarimSonucu sonuc={sonuc} />
        </form>
      )}
    </section>
  );
}

export function AktarimSonucu({ sonuc }: { sonuc: AktarSonucu }) {
  return (
    <div aria-live="polite" className="flex flex-col gap-1">
      {(sonuc.durum === "hata" || sonuc.durum === "reddedildi") && (
        <p
          role="alert"
          className="text-body-md text-foreground nokta-destructive"
        >
          {sonuc.mesaj}
        </p>
      )}
      {(sonuc.durum === 401 || sonuc.durum === 403) && (
        <p
          role="alert"
          className="text-body-md text-foreground nokta-destructive"
        >
          {sonuc.durum === 401
            ? "Aktarmak için giriş yapın."
            : "403 Yetkisiz Erişim"}
        </p>
      )}
      {sonuc.durum === "aktarildi" && (
        <>
          <p
            role="status"
            className="text-body-md text-foreground nokta-success"
          >
            {sonuc.satir} satır aktarıldı: {sonuc.onayli} kayıt olan (onaylı)
            {sonuc.eslesmeyen > 0
              ? `, ${sonuc.eslesmeyen} kişinin e-postası katılımcı listesinde yok`
              : ""}
            .
          </p>
          {sonuc.satirHatalari.length > 0 && (
            <div className="flex flex-col gap-1">
              <p className="text-body-md text-foreground nokta-warning">
                {sonuc.satirHatalari.length} satır alınmadı:
              </p>
              <ul className="flex flex-col gap-0.5 text-body-sm text-muted-foreground">
                {sonuc.satirHatalari.slice(0, EN_COK_SATIR_HATASI).map((h) => (
                  <li key={h.satir}>
                    Satır <span className="tabular-nums">{h.satir}</span>:{" "}
                    {h.neden}
                  </li>
                ))}
                {sonuc.satirHatalari.length > EN_COK_SATIR_HATASI && (
                  <li>
                    … ve {sonuc.satirHatalari.length - EN_COK_SATIR_HATASI}{" "}
                    satır daha
                  </li>
                )}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
