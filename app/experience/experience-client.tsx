"use client";

import { useEffect, useRef, useState } from "react";
import type { MediaItem } from "@/lib/media";
import type { AppState } from "@/lib/state";
import "./experience.css";

type MediaConfigMessage = {
  mode: "all" | "single";
  selected: string | null;
  loopCount: number;
  mediaList: MediaItem[];
};

export default function ExperienceClient() {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const lastStateSignatureRef = useRef<string>("");
  const lastMediaSignatureRef = useRef<string>("");
  const lastMessageSignatureRef = useRef<string>("");
  const [state, setState] = useState<AppState | null>(null);
  const [mediaList, setMediaList] = useState<MediaItem[]>([]);
  const [iframeKey, setIframeKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const [nextState, nextMedia] = await Promise.all([
        fetch("/api/state", { cache: "no-store" }).then((response) => response.json()),
        fetch("/api/media", { cache: "no-store" }).then((response) => response.json()),
      ]);

      if (!cancelled) {
        const nextStateSignature = JSON.stringify(nextState);
        const nextMediaSignature = JSON.stringify(nextMedia);

        if (nextStateSignature !== lastStateSignatureRef.current) {
          lastStateSignatureRef.current = nextStateSignature;
          setState(nextState);
        }

        if (nextMediaSignature !== lastMediaSignatureRef.current) {
          lastMediaSignatureRef.current = nextMediaSignature;
          setMediaList(nextMedia);
        }
      }
    }

    void load();

    const interval = window.setInterval(() => {
      void load();
    }, 2500);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    setIframeKey((value) => value + 1);
  }, [state?.activeExperience]);

  useEffect(() => {
    if (!state) {
      return;
    }

    const active = state.experiences[state.activeExperience];
    const message: MediaConfigMessage = {
      mode: active?.mode ?? "all",
      selected: active?.selected ?? null,
      loopCount: active?.loopCount ?? 3,
      mediaList,
    };

    const messageSignature = JSON.stringify({
      activeExperience: state.activeExperience,
      ...message,
    });

    if (messageSignature === lastMessageSignatureRef.current) {
      return;
    }

    lastMessageSignatureRef.current = messageSignature;
    iframeRef.current?.contentWindow?.postMessage(message, window.location.origin);
  }, [mediaList, state, iframeKey]);

  const activeExperience = state?.activeExperience ?? "gif-looper";

  return (
    <main className="experiencePage">
      <iframe
        key={iframeKey}
        ref={iframeRef}
        title={activeExperience}
        src={`/experiences/${activeExperience}/index.html`}
        className="experienceFrame"
        onLoad={() => {
          if (!state) {
            return;
          }

          const active = state.experiences[state.activeExperience];
          const message = {
            mode: active?.mode ?? "all",
            selected: active?.selected ?? null,
            loopCount: active?.loopCount ?? 3,
            mediaList,
          };

          lastMessageSignatureRef.current = JSON.stringify({
            activeExperience: state.activeExperience,
            ...message,
          });

          iframeRef.current?.contentWindow?.postMessage(
            message,
            window.location.origin
          );
        }}
      />
    </main>
  );
}
