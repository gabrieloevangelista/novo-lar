import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getClientBySessionToken, SESSION_COOKIE_NAME } from "@/lib/clientAuth";
import { ConnectAssistant } from "@/components/ConnectAssistant";

export const metadata: Metadata = {
  title: "Conectar Claude ou ChatGPT | Novo Lar",
  robots: { index: false, follow: false },
};

export default async function ConnectPage() {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!(await getClientBySessionToken(token))) redirect("/entrar");
  return <ConnectAssistant />;
}
