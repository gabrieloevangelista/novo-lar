"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BrandLogo } from "@/components/BrandLogo";

const PRELOADER_SESSION_KEY = "novo-lar:preloader-seen";
const ARCHITECTURAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function BrandPreloader() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (prefersReduced) return;

    // Aberto como app instalado (tela inicial do celular): splash a cada abertura
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    try {
      if (!isStandalone && window.sessionStorage.getItem(PRELOADER_SESSION_KEY) === "1") {
        return;
      }
      window.sessionStorage.setItem(PRELOADER_SESSION_KEY, "1");
    } catch {
      // Se sessionStorage estiver indisponível, exibe uma vez normalmente
    }

    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 1450);

    return () => window.clearTimeout(timer);
  }, [prefersReduced]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="novo-lar-preloader"
          role="status"
          aria-label="Carregando Novo Lar"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -18 }}
          transition={{ duration: 0.55, ease: ARCHITECTURAL_EASE }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#182932] px-6"
        >
          <div className="flex flex-col items-center gap-6">
            <BrandLogo size={54} animated animationStyle="draw" tone="light" />

            <div className="h-[2px] w-40 overflow-hidden rounded-full bg-white/10">
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: "0%" }}
                transition={{ duration: 1.25, ease: ARCHITECTURAL_EASE }}
                className="h-full w-full rounded-full bg-[#5cd5d9]"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
