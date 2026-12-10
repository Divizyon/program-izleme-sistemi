import { clickupAdresi } from "./gecikmis";

/**
 * Kartı ClickUp'ta yeni sekmede açan küçük bağlantı (T-58.1). Başlık kart
 * detayına gider (T-54.2); ClickUp bağlantısı ayrı durur.
 */
export function ClickUpBaglantisi({ kartId }: { kartId: string }) {
  return (
    <a
      href={clickupAdresi(kartId)}
      target="_blank"
      rel="noopener noreferrer"
      className="ml-2 whitespace-nowrap text-body-sm text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
    >
      ClickUp&apos;ta aç ↗
      <span className="sr-only"> (yeni sekmede açılır)</span>
    </a>
  );
}
