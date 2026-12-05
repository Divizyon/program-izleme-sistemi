import type { Metadata } from "next";

import { DirektorlukTopluEkrani } from "@/features/direktorluk-toplu/DirektorlukTopluEkrani";

export const metadata: Metadata = {
  title: "Toplu katılım · Program İzleme Sistemi",
};

export default function Page() {
  return <DirektorlukTopluEkrani />;
}
