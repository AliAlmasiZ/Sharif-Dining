"use client";

import React from "react";
import type { MealType, Program } from "@/types";
import {
  formatPersianDateTime,
  formatPersianMoney,
  formatPersianNumber,
} from "@/utils/date";
import {
  getMealTheme,
  getProgramAverageScore,
  getProgramMealName,
  getProgramMealTypeId,
  getProgramVoteCount,
} from "@/utils/meal";
import { StarIcon, CheckCircleIcon } from "./Icons";

interface FoodItemProps {
  program: Program;
  selfId: number;
  isReserved: boolean;
  isConsumed?: boolean;
  isActionLoading: boolean;
  mealTypes?: MealType[];
  onToggleReserve: (program: Program, selfId: number, isReserved: boolean) => void;
}

export const FoodItem: React.FC<FoodItemProps> = ({
  program,
  selfId,
  isReserved,
  isConsumed = false,
  isActionLoading,
  mealTypes,
  onToggleReserve,
}) => {
  const averageScore = getProgramAverageScore(program);
  const voteCount = getProgramVoteCount(program);
  const priceInToman = Math.round(program.price / 10);
  const priorDeadline = formatPersianDateTime(program.priorReserveDate);

  const mealTypeId = getProgramMealTypeId(program);
  const mealBadgeLabel = getProgramMealName(program, mealTypes);
  const mealTheme = getMealTheme(mealTypeId);

  const isRuleLocked =
    isConsumed ||
    (isReserved
      ? program.cancelRuleViolated === true
      : program.reserveRuleViolated === true);

  const actionLabel = isConsumed
    ? "مصرف شده"
    : isReserved
    ? program.cancelRuleViolated
      ? "مهلت لغو گذشته"
      : "لغو رزرو"
    : program.reserveRuleViolated
    ? "مهلت رزرو گذشته"
    : "رزرو غذا";

  return (
    <div
      className={`group relative flex flex-col justify-between gap-2.5 p-3 rounded-xl border transition-all duration-200 ${
        isReserved
          ? "bg-[var(--reserved-bg)] border-[var(--reserved-border)] ring-1 ring-[var(--reserved-border)] shadow-xs"
          : "bg-[var(--panel)] border-[var(--line)] hover:border-emerald-600/50 dark:hover:border-emerald-500/50 hover:shadow-xs"
      } ${program.hideInPanel ? "opacity-65" : ""}`}
    >
      {/* Header: title and reservation status */}
      <div>
        <div className="flex items-start justify-between gap-2">
          <strong className="text-xs sm:text-sm font-bold text-[var(--ink)] leading-snug line-clamp-2 break-words">
            {program.foodName}
          </strong>
          {isReserved && (
            <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950 px-2 py-0.5 rounded-full shadow-2xs">
              <CheckCircleIcon className="w-3 h-3" />
              <span>{isConsumed ? "مصرف شده" : "رزرو شده"}</span>
            </span>
          )}
        </div>

        {program.besideFoodNames && program.besideFoodNames.trim() && (
          <p className="mt-1 text-[11px] text-[var(--mute)] truncate" title={program.besideFoodNames}>
            همراه: {program.besideFoodNames}
          </p>
        )}

        {/* Metadata: Meal type & Star score */}
        <div className="flex flex-wrap items-center gap-1.5 mt-2">
          <span
            className={`text-[10px] font-medium px-1.5 py-0.5 rounded-md border ${mealTheme.badgeClass}`}
          >
            {mealBadgeLabel}
            {program.foodTypeTitle ? ` · ${program.foodTypeTitle}` : ""}
          </span>

          {averageScore !== undefined && averageScore !== null && (
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60"
              title={
                voteCount !== undefined
                  ? `امتیاز میانگین: ${averageScore} (${formatPersianNumber(voteCount, 0)} رأی)`
                  : `امتیاز میانگین: ${averageScore}`
              }
            >
              <StarIcon className="w-3 h-3 text-amber-500 fill-amber-500" />
              <span>{formatPersianNumber(averageScore, 1)}</span>
            </span>
          )}

          {program.hideInPanel && (
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">
              مخفی در پنل
            </span>
          )}
        </div>
      </div>

      {/* Footer: Price, Deadline and Reserve CTA */}
      <div className="pt-2 border-t border-[var(--line)]/60 flex flex-col gap-2">
        <div className="flex items-baseline justify-between text-xs">
          <span className="text-[11px] text-[var(--mute)]">قیمت:</span>
          <div className="text-left font-bold text-[var(--ink)]">
            <span>{formatPersianMoney(program.price)}</span>{" "}
            <span className="text-[10px] font-normal text-[var(--mute)]">ریال</span>
            {program.price > 0 && (
              <span className="text-[10px] text-[var(--mute)] mr-1">
                ({formatPersianMoney(priceInToman)} ت)
              </span>
            )}
          </div>
        </div>

        {priorDeadline && (
          <div className="flex items-center justify-between text-[10px] text-[var(--mute)]">
            <span>مهلت تغییر:</span>
            <span className="font-medium">{priorDeadline}</span>
          </div>
        )}

        <button
          type="button"
          disabled={isActionLoading || isRuleLocked}
          onClick={() => onToggleReserve(program, selfId, isReserved)}
          className={`w-full min-h-[36px] py-1.5 px-3 text-xs font-semibold rounded-lg transition-all duration-150 flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
            isActionLoading
              ? "opacity-50 cursor-wait bg-[var(--accent)] text-[var(--accent-ink)]"
              : isRuleLocked
              ? "bg-[var(--bg)] text-[var(--mute)] border border-[var(--line)] opacity-70 cursor-not-allowed"
              : isReserved
              ? "cursor-pointer bg-[var(--panel)] text-[var(--warn)] border border-[var(--warn)]/40 hover:bg-[var(--warn-bg)] focus-visible:ring-[var(--warn)]"
              : "cursor-pointer bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] active:scale-[0.98] shadow-xs focus-visible:ring-[var(--accent)]"
          }`}
          aria-label={
            isReserved
              ? `لغو رزرو ${program.foodName}`
              : `رزرو غذای ${program.foodName}`
          }
        >
          {isActionLoading ? (
            <>
              <svg
                className="animate-spin h-3.5 w-3.5 text-current shrink-0"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v8H4z"
                />
              </svg>
              <span>در حال ارسال...</span>
            </>
          ) : (
            <span>{actionLabel}</span>
          )}
        </button>
      </div>
    </div>
  );
};
