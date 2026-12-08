import React from "react";
import type { Metadata } from "next";
import { AdminPanelView } from "@/components/admin/AdminPanelView";

export const metadata: Metadata = {
  title: "Gestão Interna | Novo Lar",
  robots: {
    index: false,
    follow: false,
  },
};

export default function HiddenAdminPage() {
  return <AdminPanelView />;
}
