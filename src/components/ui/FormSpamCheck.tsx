"use client";

import { useEffect, useRef } from "react";

const honeypotName = "website";
const minimumFillMs = 1500;

export function useFormSpamCheck() {
  const openedAt = useRef(0);
  useEffect(() => {
    openedAt.current = performance.now();
  }, []);

  return (data: FormData) =>
    Boolean(data.get(honeypotName)) || performance.now() - openedAt.current < minimumFillMs;
}

export function FormHoneypot() {
  return (
    <div className="sr-only" aria-hidden="true">
      <input name={honeypotName} type="text" tabIndex={-1} autoComplete="off" />
    </div>
  );
}
