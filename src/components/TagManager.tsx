"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";

export const GTM_ID = "GTM-MNKPTZLF";
/** Google Analytics 4. Não criar outra tag deste ID dentro do GTM, para não contar em dobro. */
export const GA_ID = "G-9E4KQS85DH";

/** Páginas com link de acesso, token ou área interna: o endereço nunca é enviado ao Google. */
const PRIVATE_PATHS = ["/retomar", "/redefinir-senha", "/conta", "/acesso-gestao-nl-8492", "/admin"];

/** Só carrega depois do aceite de cookies de desempenho no aviso de privacidade. */
function hasConsent(): boolean {
  try {
    const saved = JSON.parse(window.localStorage.getItem("novolar:lgpd-consent-v1") || "null");
    return saved?.analytics === true;
  } catch {
    return false;
  }
}

export function TagManager() {
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const sync = () => setAllowed(hasConsent());
    sync();
    window.addEventListener("novolar:consent", sync);
    return () => window.removeEventListener("novolar:consent", sync);
  }, []);

  if (!allowed || process.env.NODE_ENV !== "production" || PRIVATE_PATHS.some((p) => pathname.startsWith(p))) {
    return null;
  }
  return (
    <>
    <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
    <Script id="ga4" strategy="afterInteractive">
      {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
    </Script>
    <Script id="gtm" strategy="afterInteractive">
      {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`}
    </Script>
    </>
  );
}
