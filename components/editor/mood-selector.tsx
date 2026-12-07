"use client";

import { MOOD_OPTIONS, type MoodOption } from "@/types/diary";

interface MoodSelectorProps {
  value: MoodOption | null;
  onChange: (mood: MoodOption | null) => void;
}

export function MoodSelector({ value, onChange }: MoodSelectorProps) {
  return (
    <div
      className="flex flex-wrap items-center gap-1.5"
      role="group"
      aria-label="Entry mood"
    >
      {MOOD_OPTIONS.map((option) => {
        const isSelected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(isSelected ? null : option.value)}
            aria-pressed={isSelected}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all ${
              isSelected
                ? "border-ink/30 bg-surface text-ink shadow-2xs"
                : "border-transparent bg-transparent text-muted hover:border-border hover:bg-surface/60 hover:text-ink"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full transition-transform ${
                option.dotClass
              } ${isSelected ? "scale-125" : "opacity-70"}`}
            />
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
