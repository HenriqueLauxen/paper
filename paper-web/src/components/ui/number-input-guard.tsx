"use client";

import { useEffect } from "react";

export function NumberInputGuard() {
  useEffect(() => {
    function preventNumberInputWheel(event: WheelEvent) {
      if (event.target instanceof HTMLInputElement && event.target.type === "number") {
        event.preventDefault();
      }
    }

    document.addEventListener("wheel", preventNumberInputWheel, { passive: false });
    return () => document.removeEventListener("wheel", preventNumberInputWheel);
  }, []);

  return null;
}
