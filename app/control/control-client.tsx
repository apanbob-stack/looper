"use client";

import { useEffect, useMemo, useState } from "react";
import type { AppState } from "@/lib/state";
import type { MediaItem } from "@/lib/media";
import "./control.css";

type ControlClientProps = {
  experienceNames: string[];
};

export default function ControlClient({ experienceNames }: ControlClientProps) {
  const [state, setState] = useState<AppState | null>(null);
  const [mediaList, setMediaList] = useState<MediaItem[]>([]);
  const [selectedPanel, setSelectedPanel] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const [nextState, nextMedia] = await Promise.all([
        fetch("/api/state", { cache: "no-store" }).then((response) => response.json()),
        fetch("/api/media", { cache: "no-store" }).then((response) => response.json()),
      ]);

      if (!cancelled) {
        setState(nextState);
        setMediaList(nextMedia);
        setSelectedPanel((current) => current ?? nextState.activeExperience);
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

  const activeConfig = useMemo(() => {
    if (!state || !selectedPanel) {
      return null;
    }

    return (
      state.experiences[selectedPanel] ?? {
        mode: "all" as const,
        selected: null,
        loopCount: 3,
      }
    );
  }, [selectedPanel, state]);

  async function pushUpdate(update: Partial<AppState>) {
    const response = await fetch("/api/state", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify(update),
    });

    const nextState = await response.json();
    setState(nextState);
  }

  async function activateExperience(name: string) {
    setSelectedPanel(name);

    await pushUpdate({
      activeExperience: name,
      experiences: {
        [name]: state?.experiences[name] ?? {
          mode: "all",
          selected: null,
          loopCount: 3,
        },
      },
    });
  }

  async function updateExperience(
    name: string,
    patch: Partial<AppState["experiences"][string]>
  ) {
    const current = state?.experiences[name] ?? {
      mode: "all" as const,
      selected: null,
      loopCount: 3,
    };

    const next = {
      ...current,
      ...patch,
    };

    if (next.mode === "all") {
      next.selected = null;
    }

    await pushUpdate({
      experiences: {
        [name]: next,
      },
    });
  }

  return (
    <main className="controlPage">
      <header className="controlHeader">
        <h1>Experiences</h1>
        <p>Pick an experience, then update what the display should play.</p>
      </header>

      <section className="experienceButtons" aria-label="Experience list">
        {experienceNames.map((name) => {
          const isActive = state?.activeExperience === name;

          return (
            <button
              key={name}
              type="button"
              className={isActive ? "isActive" : ""}
              onClick={() => void activateExperience(name)}
            >
              {name}
            </button>
          );
        })}
      </section>

      {selectedPanel && activeConfig ? (
        <section className="controlPanel">
          <div className="panelHeader">
            <h2>{selectedPanel}</h2>
            <button type="button" className="backButton" onClick={() => setSelectedPanel(null)}>
              Back
            </button>
          </div>

          <label>
            <span>Mode</span>
            <select
              value={activeConfig.mode}
              onChange={(event) =>
                void updateExperience(selectedPanel, {
                  mode: event.target.value as "all" | "single",
                })
              }
            >
              <option value="all">all</option>
              <option value="single">single</option>
            </select>
          </label>

          {activeConfig.mode === "single" ? (
            <label>
              <span>Media</span>
              <select
                value={activeConfig.selected ?? ""}
                onChange={(event) =>
                  void updateExperience(selectedPanel, {
                    selected: event.target.value || null,
                  })
                }
              >
                <option value="">Choose media</option>
                {mediaList.map((item) => (
                  <option key={item.src} value={item.src}>
                    {item.src}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label>
            <span>Loop count</span>
            <input
              type="number"
              min={1}
              value={activeConfig.loopCount}
              onChange={(event) =>
                void updateExperience(selectedPanel, {
                  loopCount: Math.max(1, Number(event.target.value) || 1),
                })
              }
            />
          </label>
        </section>
      ) : null}
    </main>
  );
}
