"use client";

import React, { useMemo } from "react";
import type { CreditTransferInfo, DiningData, Self } from "@/types";
import {
  formatPersianMoney,
  formatPersianNumber,
} from "@/utils/date";
import { getCreditBalanceDisplay } from "@/utils/credit";
import {
  doesReserveMatchProgram,
  getMealTypeNameById,
  getProgramMealTypeId,
  isReserveSelected,
  mergeMealTypes,
} from "@/utils/meal";
import {
  CheckCircleIcon,
  CreditCardIcon,
  UtensilsIcon,
  WalletIcon,
} from "./Icons";

interface StatsSummaryProps {
  data: DiningData;
  selfs: Self[];
  creditInfo?: CreditTransferInfo | null;
  isLoading?: boolean;
}

export const StatsSummary: React.FC<StatsSummaryProps> = ({
  data,
  selfs,
  creditInfo,
  isLoading,
}) => {
  const stats = useMemo(() => {
    const selectedReserves = data.reserves.filter(isReserveSelected);
    const count = selectedReserves.length;
    const allMealTypes = mergeMealTypes(data.mealTypes, data.programs);

    let totalPrice = 0;
    const mealCounts = new Map<number, number>();

    for (const r of selectedReserves) {
      const selfPrograms = data.programs[r.selfId] || [];
      const prog = selfPrograms.find((p) => doesReserveMatchProgram(r, r.selfId, p));

      const unitPrice = prog?.price ?? r.price ?? 0;
      if (unitPrice) {
        totalPrice += unitPrice;
      }

      const mealTypeId =
        r.mealTypeId !== undefined && r.mealTypeId !== null
          ? Number(r.mealTypeId)
          : prog
          ? getProgramMealTypeId(prog)
          : undefined;

      if (mealTypeId !== undefined && !Number.isNaN(mealTypeId)) {
        mealCounts.set(mealTypeId, (mealCounts.get(mealTypeId) || 0) + 1);
      }
    }

    const mealBreakdown = allMealTypes
      .filter((mt) => (mealCounts.get(mt.id) || 0) > 0)
      .map((mt) => ({
        id: mt.id,
        name: getMealTypeNameById(mt.id, allMealTypes),
        count: mealCounts.get(mt.id) || 0,
      }));

    const priceInToman = Math.round(totalPrice / 10);

    return {
      count,
      mealBreakdown,
      totalPrice,
      priceInToman,
      activeSelfsCount: selfs.length,
    };
  }, [data, selfs]);

  const balanceInfo = getCreditBalanceDisplay(creditInfo);

  return (
    <div className="w-full px-4 sm:px-6 py-2">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Account Balance card */}
        <div
          title={balanceInfo.tooltip}
          className={`flex items-center gap-3 p-3 rounded-xl bg-[var(--panel)] border shadow-xs ${
            balanceInfo.isNegative
              ? "border-[var(--warn)]/40"
              : "border-[var(--line)]"
          }`}
        >
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              balanceInfo.isNegative
                ? "bg-red-100 dark:bg-red-950/60 text-[var(--warn)]"
                : "bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400"
            }`}
          >
            <WalletIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--mute)]">
              <span>موجودی حساب</span>
              {balanceInfo.isNegative && (
                <span className="text-[10px] px-1.5 py-0 rounded-full bg-[var(--warn-bg)] text-[var(--warn)] font-semibold">
                  منفی
                </span>
              )}
            </div>
            {balanceInfo.hasBalance ? (
              <div
                className={`text-sm sm:text-base font-bold truncate ${
                  balanceInfo.isNegative ? "text-[var(--warn)]" : "text-[var(--ink)]"
                }`}
              >
                <span dir="ltr" className="inline-block">
                  {balanceInfo.formattedRial}
                </span>{" "}
                <span className="text-xs font-normal text-[var(--mute)]">ریال</span>
                <span className="text-[10px] text-[var(--mute)] mr-1 hidden md:inline">
                  (
                  <span dir="ltr" className="inline-block">
                    {balanceInfo.formattedToman}
                  </span>{" "}
                  تومان)
                </span>
              </div>
            ) : (
              <div className="text-sm font-bold text-[var(--mute)]">
                {isLoading ? "در حال دریافت..." : "نامشخص"}
              </div>
            )}
          </div>
        </div>

        {/* Reserved count card */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--panel)] border border-[var(--line)] shadow-xs">
          <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircleIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-[var(--mute)]">رزروهای این هفته</div>
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="text-sm sm:text-base font-bold text-[var(--ink)]">
                {formatPersianNumber(stats.count, 0)}{" "}
                <span className="text-xs font-normal text-[var(--mute)]">وعده</span>
              </span>
              {stats.mealBreakdown.length > 0 && (
                <span className="text-[10px] text-[var(--mute)] truncate">
                  (
                  {stats.mealBreakdown
                    .map((m) => `${formatPersianNumber(m.count, 0)} ${m.name}`)
                    .join(" · ")}
                  )
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Total cost card */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--panel)] border border-[var(--line)] shadow-xs">
          <div className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
            <CreditCardIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-[var(--mute)]">مجموع هزینه رزروها</div>
            <div className="text-sm sm:text-base font-bold text-[var(--ink)] truncate">
              {formatPersianMoney(stats.totalPrice)}{" "}
              <span className="text-xs font-normal text-[var(--mute)]">ریال</span>
              {stats.totalPrice > 0 && (
                <span className="text-[10px] text-[var(--mute)] mr-1 hidden md:inline">
                  ({formatPersianMoney(stats.priceInToman)} تومان)
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Active Selfs card */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--panel)] border border-[var(--line)] shadow-xs">
          <div className="w-9 h-9 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
            <UtensilsIcon className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] text-[var(--mute)]">سلف‌های در دسترس</div>
            <div className="text-sm sm:text-base font-bold text-[var(--ink)]">
              {formatPersianNumber(stats.activeSelfsCount, 0)}{" "}
              <span className="text-xs font-normal text-[var(--mute)]">مجموعه</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
