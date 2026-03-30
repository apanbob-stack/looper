export type ExperienceConfig = {
  mode: "all" | "single";
  selected: string | null;
  loopCount: number;
};

export type AppState = {
  activeExperience: string;
  experiences: Record<string, ExperienceConfig>;
};

export const state: AppState = {
  activeExperience: "gif-looper",
  experiences: {
    "gif-looper": {
      mode: "all",
      selected: null,
      loopCount: 3,
    },
  },
};

type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends Record<string, unknown>
    ? DeepPartial<T[K]>
    : T[K];
};

export function mergeState(update: DeepPartial<AppState>) {
  if (update.activeExperience) {
    state.activeExperience = update.activeExperience;
  }

  if (update.experiences) {
    for (const [name, partialConfig] of Object.entries(update.experiences)) {
      const existing = state.experiences[name] ?? {
        mode: "all" as const,
        selected: null,
        loopCount: 3,
      };

      state.experiences[name] = {
        ...existing,
        ...partialConfig,
      };
    }
  }

  return state;
}
