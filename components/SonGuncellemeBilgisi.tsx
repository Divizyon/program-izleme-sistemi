import type {
  GuncellemeSonucu,
  SonGuncellemeVerisi,
} from "@/lib/son-guncelleme";

const SONUC_SINIFI: Record<GuncellemeSonucu, string> = {
  success:
    "inline-flex items-center rounded-full bg-success-subtle px-2.5 py-0.5 text-label text-foreground nokta-success",
  partial:
    "inline-flex items-center rounded-full bg-warning-subtle px-2.5 py-0.5 text-label text-foreground nokta-warning",
  failed:
    "inline-flex items-center rounded-full bg-destructive-subtle px-2.5 py-0.5 text-label text-foreground nokta-destructive",
};

/**
 * Katılım ekranlarının üst bilgisinde son güncelleme zamanı ve sonucunu
 * gösterir (T-24.1, AC-24.1, AC-24.2).
 */
export function SonGuncellemeBilgisi({
  bilgi,
  etiket = "Son güncelleme",
}: {
  bilgi: SonGuncellemeVerisi;
  /** Başlık; ortak yenilemede "Son başarılı güncelleme" (T-52.2). */
  etiket?: string;
}) {
  if (bilgi.durum === "yok") {
    return (
      <p className="text-body-sm text-muted-foreground">
        {etiket}: {bilgi.metin}
      </p>
    );
  }

  return (
    <p className="flex flex-wrap items-center gap-2 text-body-sm text-muted-foreground">
      <span>
        {etiket}:{" "}
        <span className="tabular-nums text-foreground">{bilgi.zamanMetni}</span>
      </span>
      {bilgi.sonuc && bilgi.sonucMetni && (
        <span className={SONUC_SINIFI[bilgi.sonuc]}>{bilgi.sonucMetni}</span>
      )}
    </p>
  );
}
