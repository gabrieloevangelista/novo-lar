import type { Metadata } from "next";
import { ResumeByLink } from "@/components/ResumeByLink";

export const metadata: Metadata = {
  title: "Retomar jornada | Novo Lar",
  robots: { index: false, follow: false },
};

export default function ResumePage() {
  return <ResumeByLink />;
}
