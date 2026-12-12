"use client";

import { MessageCircle } from "lucide-react";
import { OPEN_CHAT_EVENT } from "./chat-widget";

export function AskExpertButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_CHAT_EVENT))}
      className="flex cursor-pointer items-center gap-2 rounded-full border-2 border-white px-6 py-3 font-semibold text-white hover:bg-white/10"
    >
      <MessageCircle className="size-5" aria-hidden /> Ask Plant Expert
    </button>
  );
}
