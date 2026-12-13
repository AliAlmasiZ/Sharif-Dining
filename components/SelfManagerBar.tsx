"use client";

import React, { useState } from "react";
import type { MealType, Program, Self } from "@/types";
import { getMealTheme, getSelfMealTypes } from "@/utils/meal";
import { EyeIcon, EyeOffIcon, MealIcon, UtensilsIcon } from "./Icons";

interface SelfManagerBarProps {
  selfs: Self[];
  programs?: Record<number, Program[]>;
  mealTypes?: MealType[];
  hiddenSelfIds: Set<number>;
  onToggleHideSelf: (selfId: number) => void;
  onShowAllSelfs: () => void;
}

export const SelfManagerBar: React.FC<SelfManagerBarProps> = ({
  selfs,
  programs,
  mealTypes,
  hiddenSelfIds,
  onToggleHideSelf,
  onShowAllSelfs,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);

  const activeHiddenCount = selfs.filter((s) => hiddenSelfIds.has(s.id)).length;
  const visibleCount = selfs.length - activeHiddenCount;

  return (
    <div className="w-full px-4 sm:px-6 mb-4">
      <div className="p-3 rounded-2xl bg-[var(--panel)] border border-[var(--line)] shadow-2xs transition-all">
        {/* Bar Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)] cursor-pointer hover:text-[var(--accent)] transition-colors"
            >
              <span className="p-1 rounded-md bg-[var(--bg)] border border-[var(--line)]">
                {isExpanded ? (
                  <EyeIcon className="w-3.5 h-3.5 text-[var(--accent)]" />
                ) : (
                  <EyeOffIcon className="w-3.5 h-3.5 text-[var(--mute)]" />
                )}
              </span>
              <span>مدیریت و فیلتر سلف‌ها</span>
              <span className="text-[11px] font-normal text-[var(--mute)]">
                ({visibleCount} سلف فعال از {selfs.length})
              </span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs">
            {activeHiddenCount > 0 && (
              <button
                type="button"
                onClick={onShowAllSelfs}
                className="font-bold text-[var(--accent)] hover:underline cursor-pointer flex items-center gap-1"
              >
                <span>نمایش همه ({selfs.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-[11px] text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
            >
              {isExpanded ? "بستن پنل" : "تنظیم سلف‌ها"}
            </button>
          </div>
        </div>

        {/* Expanded Pills list */}
        {isExpanded && (
          <div className="mt-3 pt-3 border-t border-[var(--line)]/60 flex flex-wrap items-center gap-1.5 animate-in fade-in">
            {selfs.map((self) => {
              const isHidden = hiddenSelfIds.has(self.id);
              const selfMeals = getSelfMealTypes(programs?.[self.id] || [], mealTypes);
              const singleTheme =
                selfMeals.length === 1 ? getMealTheme(selfMeals[0].id) : null;

              const chipStyle = isHidden
                ? "bg-[var(--bg)] text-[var(--mute)] border-[var(--line)] opacity-55 hover:opacity-85 line-through decoration-zinc-400"
                : singleTheme
                ? singleTheme.pillClass
                : selfMeals.length > 1
                ? "bg-emerald-50/60 dark:bg-emerald-950/30 text-[var(--ink)] border-emerald-200/80 dark:border-emerald-800/70 shadow-2xs hover:border-emerald-400"
                : "bg-[var(--bg)] text-[var(--ink)] border-[var(--line)] shadow-2xs hover:border-zinc-400";

              const mealNamesText = selfMeals.map((m) => m.name).join("، ");
              const titleText = isHidden
                ? `نمایش سلف ${self.name}`
                : mealNamesText
                ? `پنهان کردن ${self.name} (${mealNamesText})`
                : `پنهان کردن سلف ${self.name}`;

              return (
                <button
                  key={self.id}
                  type="button"
                  onClick={() => onToggleHideSelf(self.id)}
                  title={titleText}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${chipStyle}`}
                >
                  {selfMeals.length > 0 ? (
                    <span className="inline-flex items-center gap-0.5 shrink-0">
                      {selfMeals.map((mt) => {
                        const theme = getMealTheme(mt.id);
                        return (
                          <MealIcon
                            key={mt.id}
                            kind={theme.icon}
                            className={`w-3 h-3 ${theme.iconClass}`}
                          />
                        );
                      })}
                    </span>
                  ) : (
                    <UtensilsIcon className="w-3 h-3 text-[var(--mute)] shrink-0" />
                  )}

                  <span className="truncate max-w-[180px]">{self.name}</span>

                  {selfMeals.length > 1 && !isHidden && (
                    <span className="text-[10px] text-[var(--mute)] font-normal">
                      ({selfMeals.map((m) => m.name).join(" + ")})
                    </span>
                  )}

                  <span className="text-[10px] opacity-75">
                    {isHidden ? (
                      <EyeOffIcon className="w-3 h-3 text-[var(--mute)]" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
