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
      className="relative z-10 ms-2 inline-flex items-center bg-clickup/12 px-2.5 py-0.5 text-body-sm font-medium whitespace-nowrap text-clickup-metin transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px hover:bg-clickup/22 motion-reduce:transition-none"
    >
      ClickUp&apos;ta aç ↗
      <span className="sr-only"> (yeni sekmede açılır)</span>
    </a>
  );
}
