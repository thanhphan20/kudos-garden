"use client";

import Script from "next/script";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { turnstileSiteKey } from "@/lib/turnstile";

type TurnstileApi = {
  render: (container: HTMLElement, options: {
    sitekey: string;
    size: "normal" | "compact";
    "response-field": boolean;
    callback: (token: string) => void;
    "error-callback": () => void;
    "expired-callback": () => void;
    "timeout-callback": () => void;
  }) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

function getApi() {
  return (window as Window & { turnstile?: TurnstileApi }).turnstile;
}

export type TurnstileHandle = { reset: () => void };

export function Turnstile({
  onToken,
  ref,
}: {
  onToken: (token: string | undefined) => void;
  ref: Ref<TurnstileHandle>;
}) {
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<string>(undefined);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string>();

  useImperativeHandle(ref, () => ({
    reset() {
      onToken(undefined);
      if (widget.current !== undefined) getApi()?.reset(widget.current);
    },
  }), [onToken]);

  useEffect(() => {
    const api = getApi();
    if (!ready || !turnstileSiteKey || !api || !container.current) return;

    function fail(message: string) {
      onToken(undefined);
      setError(message);
    }

    const id = api.render(container.current, {
      sitekey: turnstileSiteKey,
      size: container.current.clientWidth < 300 ? "compact" : "normal",
      "response-field": false,
      callback(token) {
        setError(undefined);
        onToken(token);
      },
      "error-callback": () => fail("The security check couldn’t finish. Reload the page if it keeps failing."),
      "expired-callback": () => fail("The security check expired. Please complete it again."),
      "timeout-callback": () => fail("The security check timed out. Please try again."),
    });
    widget.current = id;
    return () => {
      api.remove(id);
      widget.current = undefined;
    };
  }, [onToken, ready]);

  if (!turnstileSiteKey) return null;

  function scriptReady() {
    if (getApi()) setReady(true);
    else scriptError();
  }

  function scriptError() {
    setError("The security check couldn’t load. Reload the page to try again.");
  }

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={scriptReady}
        onLoad={scriptReady}
        onError={scriptError}
      />
      <div ref={container} />
      {error && <p role="alert" className="text-sm text-alarm">{error}</p>}
    </>
  );
}
