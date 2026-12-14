"use client";

import { useState } from "react";
import { AskDialog, Button, Combobox, Dialog, Dock, Panel } from "@/components/ui";

const options = ["Mina Tran", "Kai Nguyen", "Sam Rivera"].map((label) => ({ value: label.toLowerCase().replace(" ", "-"), label }));
const icon = (path: string) => <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>;

export default function UiShowcasePage() {
  const [person, setPerson] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [notice, setNotice] = useState("");
  return <main className="min-h-screen px-5 pb-32 pt-12 sm:px-10">
    <div className="mx-auto max-w-5xl">
      <p className="text-sm font-semibold uppercase tracking-[.18em] text-moss">Kudos Garden · UI kit</p>
      <h1 className="font-heading mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">A little design system</h1>
      <p className="mt-3 max-w-2xl text-ink-2">Paper, ink, and garden colors, ready to grow into the shared team garden.</p>
      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <Panel className="p-6"><h2 className="font-heading text-xl font-semibold">Color tokens</h2><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">{[["paper", "#ffffff"], ["ink", "#2b2a27"], ["ink-2", "#5d5a54"], ["clay", "#d9623b"], ["rust", "#a8411f"], ["moss", "#4f6a33"], ["alarm", "#a3261b"]].map(([name, value]) => <div key={name} className="border border-[var(--line)]"><div className="h-14" style={{ backgroundColor: value }} /><div className="px-3 py-2 text-xs"><strong>{name}</strong><span className="ml-2 text-ink-2">{value}</span></div></div>)}</div></Panel>
        <Panel className="p-6"><h2 className="font-heading text-xl font-semibold">Type & buttons</h2><p className="font-heading mt-4 text-3xl">Bricolage Grotesque</p><p className="mt-1 text-ink-2">Instrument Sans for clear, comfortable reading.</p><div className="mt-5 flex flex-wrap gap-2"><Button onClick={() => setNotice("Thanks for growing with us.")}>Primary</Button><Button variant="secondary">Secondary</Button><Button variant="quiet">Quiet</Button><Button variant="danger">Danger</Button></div>{notice && <p role="status" className="mt-3 text-sm text-moss">{notice}</p>}</Panel>
        <Panel className="p-6"><h2 className="font-heading text-xl font-semibold">Searchable combobox</h2><label className="mb-2 mt-4 block text-sm font-medium" htmlFor="person-combobox">Choose a gardener</label><Combobox label="Choose a gardener" options={options} value={person} onValueChange={setPerson} placeholder="Find a person…" /><p className="mt-3 text-sm text-ink-2" aria-live="polite">{person ? `Selected: ${options.find((o) => o.value === person)?.label}` : "Type a name or use the arrow keys."}</p></Panel>
        <Panel className="p-6"><h2 className="font-heading text-xl font-semibold">Dialogs</h2><p className="mt-2 text-sm text-ink-2">Responsive dialogs become bottom sheets on narrow screens.</p><div className="mt-5 flex gap-2"><Button onClick={() => setDialogOpen(true)}>Open dialog</Button><Button variant="secondary" onClick={() => setAskOpen(true)}>Ask question</Button></div><Dialog open={dialogOpen} onOpenChange={setDialogOpen} title="Thank someone" description="A few kind words can grow into something lovely." footer={<><Button variant="secondary" onClick={() => setDialogOpen(false)}>Cancel</Button><Button onClick={() => { setDialogOpen(false); setNotice("Your note is ready to grow."); }}>Continue</Button></>}><label className="block text-sm font-medium" htmlFor="note">Your note</label><textarea id="note" maxLength={80} rows={3} className="mt-2 w-full border border-[var(--line)] bg-white p-3 text-sm" placeholder="What are you thankful for?" /></Dialog><AskDialog open={askOpen} onOpenChange={setAskOpen} question="Ready to send this appreciation?" confirmLabel="Send thanks" onConfirm={() => setNotice("Thanks sent!")} /></Panel>
      </div>
      <Panel className="mt-6 p-6"><h2 className="font-heading text-xl font-semibold">Panels & hand drawn detail</h2><p className="mt-2 text-sm text-ink-2">Panels use translucent paper with a soft shadow. SVG strokes can opt into the shared hand filter.</p><svg aria-hidden="true" viewBox="0 0 360 46" className="hand-stroke mt-5 h-12 w-full max-w-sm" fill="none" stroke="var(--moss)" strokeWidth="2"><path d="M4 34c58-27 93 10 145-13s113 5 207-17" /></svg></Panel>
    </div>
    <Dock ariaLabel="Showcase navigation" items={[{ id: "garden", label: "Garden", icon: icon("M10 17V8m0 3c0-4-3-6-7-6 0 4 2 7 7 7Zm0-2c0-4 3-6 7-6 0 4-2 7-7 7Z"), active: true, onSelect: () => setNotice("Garden selected") }, { id: "people", label: "People", icon: icon("M7 15c-3 0-5 1-5 3v1h10v-1c0-2-2-3-5-3Zm0-2a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm6 2c3 0 5 1 5 3v1h-3"), onSelect: () => setNotice("People selected") }, { id: "give", label: "Give thanks", icon: icon("M10 17s-7-4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5-7 9-7 9Z"), onSelect: () => setDialogOpen(true) }]} />
  </main>;
}
