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
      className="ms-2 inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-body-sm whitespace-nowrap text-foreground transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-muted-hover motion-reduce:transition-none"
    >
      ClickUp&apos;ta aç ↗
      <span className="sr-only"> (yeni sekmede açılır)</span>
    </a>
  );
}
