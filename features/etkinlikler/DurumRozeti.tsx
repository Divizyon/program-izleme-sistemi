import { durumAdi, type EtkinlikDurumu } from "./etkinlikler";

// Etkinlik durumu rozeti (DESIGN_RULES §8 ".state"): nokta + tonlu zemin +
// text renginde yazı. Durum her zaman yazıyla görünür; renk tek başına bilgi
// taşımaz (US-10.1.5).
export function DurumRozeti({ durum }: { durum: EtkinlikDurumu }) {
  const gerceklesti = durum === "gerceklesti";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-body-sm font-medium whitespace-nowrap text-foreground ${
        gerceklesti ? "bg-success-subtle" : "bg-muted"
      }`}
    >
      <span
        aria-hidden="true"
        className={gerceklesti ? "text-success" : "text-muted-foreground"}
      >
        {gerceklesti ? "●" : "○"}
      </span>
      {durumAdi(durum)}
    </span>
  );
}
