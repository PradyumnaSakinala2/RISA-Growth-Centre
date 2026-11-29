"use client";

import React, { useEffect, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { useStore } from "@/store/useStore";
import { MeridianMark } from "@/components/ui/MeridianLogo";
import { MeridianAiChatCore } from "@/components/ai/MeridianAiChatCore";

export function FloatingMeridianAi() {
  const { currentWorkspace } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onNavHome = () => {
      setIsOpen(false);
      setIsFullscreen(false);
    };
    window.addEventListener("meridian-navigate-home", onNavHome);
    return () => window.removeEventListener("meridian-navigate-home", onNavHome);
  }, []);

  // Full chat workspace is already active on RISA_AI_INTELLIGENCE
  if (currentWorkspace === "RISA_AI_INTELLIGENCE" && !isOpen) {
    return null;
  }

  return (
    <>
      {/* Persistent Fixed MERIDIAN AI Floating Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          title="Ask Meridian AI"
          aria-label="Ask Meridian AI"
          className="fixed bottom-9 right-6 z-50 group flex items-center gap-2.5 pl-3 pr-4 py-2.5 rounded-full bg-white border border-orange-300 shadow-[0_8px_28px_rgba(234,88,12,0.22)] hover:shadow-[0_12px_32px_rgba(234,88,12,0.32)] hover:scale-[1.03] transition-all duration-200"
        >
          <span className="w-8 h-8 rounded-full bg-orange-50 border border-orange-200 flex items-center justify-center shrink-0">
            <MeridianMark size={18} />
          </span>
          <span className="text-xs font-bold text-[#EA580C] tracking-tight">Meridian AI</span>
        </button>
      )}

      {/* Contextual Side / Expandable Fullscreen Conversational Panel */}
      {isOpen && (
        <div
          className={`fixed z-50 bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden transition-all duration-200 ${
            isFullscreen
              ? "inset-4 rounded-2xl"
              : "top-16 bottom-8 right-4 w-[420px] max-w-[calc(100vw-2rem)] rounded-2xl"
          }`}
        >
          <MeridianAiChatCore
            compact={!isFullscreen}
            onClose={() => {
              setIsOpen(false);
              setIsFullscreen(false);
            }}
            extraHeaderActions={
              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900"
                title={isFullscreen ? "Compact drawer" : "Expand fullscreen"}
              >
                {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
            }
          />
        </div>
      )}
    </>
  );
}
