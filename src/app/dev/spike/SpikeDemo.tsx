"use client";

import dynamic from "next/dynamic";

const Spike = dynamic(() => import("../../../features/garden/spike/Spike"), {
  ssr: false,
  loading: () => <p className="p-6">Loading garden…</p>,
});

export default function SpikeDemo() {
  return <Spike />;
}
