import { durumAdi, type EtkinlikDurumu } from "./etkinlikler";

// Etkinlik durumu rozeti (DESIGN_RULES §8 ".state"): nokta + tonlu zemin +
// text renginde yazı. Durum her zaman yazıyla görünür; renk tek başına bilgi
// taşımaz (US-10.1.5). Gerçekleşmiş ama Günlük'te katılım kaydı olmayan
// etkinlik "Kayıt yok" (20 Aralık QA). Dar hücrede yazı kesilir, taşmaz.
export function DurumRozeti({
  durum,
  kayitYok = false,
}: {
  durum: EtkinlikDurumu;
  kayitYok?: boolean;
}) {
  const gerceklesti = durum === "gerceklesti";
  const kayitsiz = gerceklesti && kayitYok;
  return (
    <span
      className={`inline-flex max-w-full min-w-0 items-center gap-1 px-2.5 py-0.5 text-body-sm font-medium whitespace-nowrap text-foreground ${
        gerceklesti && !kayitsiz ? "bg-success-subtle" : "bg-muted"
      }`}
    >
      <span
        aria-hidden="true"
        className={
          gerceklesti && !kayitsiz ? "text-success" : "text-muted-foreground"
        }
      >
        {gerceklesti ? "●" : "○"}
      </span>
      <span className="truncate">
        {kayitsiz ? "Kayıt yok" : durumAdi(durum)}
      </span>
    </span>
  );
}
