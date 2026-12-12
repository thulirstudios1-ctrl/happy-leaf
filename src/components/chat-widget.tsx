"use client";

import { Leaf, MessageCircle, Send, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ChatReply } from "@/lib/chat";
import { formatPrice } from "@/lib/shop";
import type { Plant, Size } from "@/lib/types";
import { AddToCartButton } from "./add-to-cart";
import { PlantImage } from "./plant-image";
import { SizePills } from "./size-pills";

/** Lets any button on the site open the chat. */
export const OPEN_CHAT_EVENT = "happyleaf:open-chat";

type Message = { from: "user" | "bot"; text: string; plants?: Plant[] };

const SUGGESTIONS = ["Indoor plants under ₹200", "Malli chedi", "Low light pet friendly", "Delivery info"];

function MiniCard({ plant }: { plant: Plant }) {
  const [size, setSize] = useState<Size>("Small");

  return (
    <div className="space-y-2 rounded-xl border border-soil/10 bg-white p-2">
      <Link href={`/plants/${plant.code}`} className="flex gap-2">
        <span className="relative size-14 shrink-0 overflow-hidden rounded-lg">
          <PlantImage src={plant.image} alt="" sizes="56px" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold leading-snug hover:text-leaf">{plant.name}</span>
          <span lang="ta" className="block text-xs text-bronze">{plant.tamilName}</span>
          <span className="block text-sm font-bold">{formatPrice(plant.prices[size])}</span>
        </span>
      </Link>
      <SizePills plant={plant} value={size} onChange={setSize} showPrices />
      <AddToCartButton plant={plant} size={size} className="w-full py-1.5" />
    </div>
  );
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { from: "bot", text: "Vanakkam! Ask me about plants by name, light, budget or category." },
  ]);
  const lastQuestion = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_CHAT_EVENT, show);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, show);
  }, []);

  useEffect(() => {
    if (open) field.current?.focus();
  }, [open]);

  useEffect(() => {
    lastQuestion.current?.scrollIntoView({ block: "start" });
  }, [messages, open]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setMessages((m) => [...m, { from: "user", text: message }]);
    setInput("");
    setBusy(true);
    let reply: Message;
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as ChatReply;
      reply = { from: "bot", text: data.reply, plants: data.plants };
    } catch {
      reply = { from: "bot", text: "Sorry, I couldn't reach the catalog. Please try again." };
    }
    setMessages((m) => [...m, reply]);
    setBusy(false);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Happy Leaf Plant Assistant"
        className="chat-launcher fixed bottom-4 right-4 z-30 flex cursor-pointer items-center gap-2 rounded-full bg-leaf p-4 font-semibold text-white shadow-xl"
      >
        <MessageCircle className="size-6" aria-hidden />
        <span className="hidden sm:inline">Ask Plant Expert</span>
      </button>
    );
  }

  return (
    <section
      aria-label="Happy Leaf Plant Assistant"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      className="fixed inset-x-2 bottom-2 z-50 flex h-[min(36rem,calc(100dvh-1rem))] flex-col overflow-hidden rounded-2xl border border-soil/10 bg-offwhite shadow-2xl sm:bottom-4 sm:left-auto sm:right-4 sm:w-96"
    >
      <header className="flex items-center gap-2 bg-leaf px-4 py-3 text-white">
        <Leaf className="size-5" aria-hidden />
        <h2 className="flex-1 font-semibold">Happy Leaf Plant Assistant</h2>
        <button type="button" aria-label="Close assistant" onClick={() => setOpen(false)} className="cursor-pointer">
          <X className="size-5" aria-hidden />
        </button>
      </header>
      <div role="log" className="flex-1 space-y-3 overflow-y-auto p-3">
        {messages.map((m, i) => (
          <div
            key={i}
            ref={m.from === "user" && i >= messages.length - 2 ? lastQuestion : undefined}
            className="space-y-2"
          >
            <p
              className={`w-fit max-w-[90%] whitespace-pre-line rounded-2xl px-3 py-2 text-sm ${
                m.from === "user" ? "ml-auto bg-leaf text-white" : "bg-white"
              }`}
            >
              {m.text}
            </p>
            {m.plants?.map((p) => <MiniCard key={p.code} plant={p} />)}
          </div>
        ))}
        {busy && <p className="text-sm text-soil/50">Looking…</p>}
      </div>
      <div className="flex shrink-0 gap-2 overflow-x-auto px-3 pb-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => send(s)}
            className="shrink-0 cursor-pointer rounded-full border border-bronze/50 bg-white px-3 py-1 text-xs"
          >
            {s}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex gap-2 border-t border-soil/10 bg-white p-2"
      >
        <input
          ref={field}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={300}
          aria-label="Your question"
          placeholder="Ask in English, Tamil or Tanglish"
          className="min-w-0 flex-1 rounded-full border border-soil/15 px-4 py-2 text-sm outline-none focus:border-leaf"
        />
        <button type="submit" aria-label="Send" disabled={busy || !input.trim()} className="cursor-pointer rounded-full bg-leaf p-2.5 text-white disabled:opacity-40">
          <Send className="size-4" aria-hidden />
        </button>
      </form>
    </section>
  );
}
