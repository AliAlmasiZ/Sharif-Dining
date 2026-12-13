"use client";

import React, { useCallback, useMemo, useState } from "react";
import type { Self, Program, DiningData, MealType } from "@/types";
import { FoodItem } from "./FoodItem";
import { SelfManagerBar } from "./SelfManagerBar";
import { formatPersian, formatDateIso, getWeekDays } from "@/utils/date";
import {
  doesReserveMatchProgram,
  getMealTheme,
  getProgramFoodId,
  getProgramMealTypeId,
  isReserveSelected,
  mergeMealTypes,
  type MealTheme,
} from "@/utils/meal";
import {
  CalendarIcon,
  UtensilsIcon,
  EyeOffIcon,
  TableIcon,
  LayoutGridIcon,
  ListIcon,
  MealIcon,
} from "./Icons";

export type GridLayoutMode = "days-col" | "cards" | "daily";

interface WeekGridProps {
  weekStart: Date;
  selfs: Self[];
  data: DiningData;
  selectedSelfId: number | null;
  selectedMealFilter: string;
  searchQuery: string;
  showHidden: boolean;
  hiddenSelfIds: Set<number>;
  layoutMode: GridLayoutMode;
  reservingProgramIds: Set<number>;
  onToggleHideSelf: (selfId: number) => void;
  onShowAllSelfs: () => void;
  onResetFilters?: () => void;
  onLayoutModeChange: (mode: GridLayoutMode) => void;
  onToggleReserve: (program: Program, selfId: number, isReserved: boolean) => void;
}

interface MealSectionMatrix {
  mealType: MealType;
  theme: MealTheme;
  rows: Self[];
}

interface DayMealGroup {
  self: Self;
  foods: Program[];
}

interface DayMealSection {
  mealType: MealType;
  theme: MealTheme;
  groups: DayMealGroup[];
  totalFoods: number;
}

export const WeekGrid: React.FC<WeekGridProps> = ({
  weekStart,
  selfs,
  data,
  selectedSelfId,
  selectedMealFilter,
  searchQuery,
  showHidden,
  hiddenSelfIds,
  layoutMode,
  reservingProgramIds,
  onToggleHideSelf,
  onShowAllSelfs,
  onResetFilters,
  onLayoutModeChange,
  onToggleReserve,
}) => {
  // 6 days of the week: Saturday to Thursday (Friday omitted)
  const weekDays = useMemo(() => getWeekDays(weekStart, 6), [weekStart]);
  const weekDateKeys = useMemo(() => weekDays.map(formatDateIso), [weekDays]);
  const weekDateKeySet = useMemo(() => new Set(weekDateKeys), [weekDateKeys]);
  const todayIso = useMemo(() => formatDateIso(new Date()), []);

  // For daily mode: which day is currently active (defaults to today if in range, otherwise day 0 - Saturday)
  const [activeDayIndex, setActiveDayIndex] = useState<number>(() => {
    const idx = weekDays.findIndex((d) => formatDateIso(d) === todayIso);
    return idx !== -1 ? idx : 0;
  });

  const orderedMealTypes = useMemo(
    () => mergeMealTypes(data.mealTypes, data.programs),
    [data.mealTypes, data.programs]
  );

  const checkIsReserved = useCallback(
    (selfId: number, program: Program): boolean =>
      data.reserves.some((r) => doesReserveMatchProgram(r, selfId, program)),
    [data.reserves]
  );

  // Filter selfs: exclude hidden selfs and respect single selected self if active
  const visibleSelfs = useMemo(() => {
    return selfs.filter((s) => {
      if (hiddenSelfIds.has(s.id)) return false;
      if (selectedSelfId && s.id !== selectedSelfId) return false;
      return true;
    });
  }, [selfs, hiddenSelfIds, selectedSelfId]);

  // Filter program items based on date, meal type, hidden toggle, and search query
  const filterPrograms = useCallback(
    (programs: Program[], dateKey: string, targetMealTypeId?: number): Program[] => {
      const trimmedQuery = searchQuery.trim().toLowerCase();

      return programs.filter((p) => {
        const pDate = String(p.date || "").slice(0, 10);
        if (pDate !== dateKey) return false;

        if (!showHidden && p.hideInPanel) return false;

        const pMealTypeId = getProgramMealTypeId(p);
        if (targetMealTypeId !== undefined && pMealTypeId !== targetMealTypeId) {
          return false;
        }
        if (
          selectedMealFilter !== "all" &&
          String(pMealTypeId) !== selectedMealFilter
        ) {
          return false;
        }

        if (trimmedQuery && !p.foodName.toLowerCase().includes(trimmedQuery)) {
          return false;
        }

        return true;
      });
    },
    [searchQuery, showHidden, selectedMealFilter]
  );

  const getCellFoods = useCallback(
    (selfId: number, dateKey: string, targetMealTypeId?: number): Program[] => {
      const selfPrograms = data.programs[selfId] || [];
      return filterPrograms(selfPrograms, dateKey, targetMealTypeId);
    },
    [data.programs, filterPrograms]
  );

  // Count reservations per day for indicators
  const getDayReserveCount = useCallback(
    (day: Date): number => {
      const dateKey = formatDateIso(day);
      return data.reserves.filter((r) => {
        if (!isReserveSelected(r)) return false;
        const rDate = String(r.programDate || "").slice(0, 10);
        return rDate === dateKey;
      }).length;
    },
    [data.reserves]
  );

  // Check if visible selfs have any raw programs in this week (to distinguish empty menu vs filtered-out)
  const hasAnyWeekPrograms = useMemo(() => {
    return visibleSelfs.some((self) =>
      (data.programs[self.id] || []).some((p) =>
        weekDateKeySet.has(String(p.date || "").slice(0, 10))
      )
    );
  }, [visibleSelfs, data.programs, weekDateKeySet]);

  // Build Matrix View sections: each meal type gets its own section with selfs that offer it
  const matrixSections: MealSectionMatrix[] = useMemo(() => {
    const sections: MealSectionMatrix[] = [];

    for (const mealType of orderedMealTypes) {
      if (
        selectedMealFilter !== "all" &&
        String(mealType.id) !== selectedMealFilter
      ) {
        continue;
      }

      const rows = visibleSelfs.filter((self) =>
        weekDateKeys.some(
          (dateKey) => getCellFoods(self.id, dateKey, mealType.id).length > 0
        )
      );

      if (rows.length > 0) {
        sections.push({
          mealType,
          theme: getMealTheme(mealType.id),
          rows,
        });
      }
    }

    return sections;
  }, [orderedMealTypes, selectedMealFilter, visibleSelfs, weekDateKeys, getCellFoods]);

  // Group foods by meal type and then by self for a given day (for cards & daily view)
  const getDayMealSections = useCallback(
    (dateKey: string): DayMealSection[] => {
      const sections: DayMealSection[] = [];

      for (const mealType of orderedMealTypes) {
        if (
          selectedMealFilter !== "all" &&
          String(mealType.id) !== selectedMealFilter
        ) {
          continue;
        }

        const groups: DayMealGroup[] = [];
        let totalFoods = 0;

        for (const self of visibleSelfs) {
          const foods = getCellFoods(self.id, dateKey, mealType.id);
          if (foods.length > 0) {
            groups.push({ self, foods });
            totalFoods += foods.length;
          }
        }

        if (groups.length > 0) {
          sections.push({
            mealType,
            theme: getMealTheme(mealType.id),
            groups,
            totalFoods,
          });
        }
      }

      return sections;
    },
    [orderedMealTypes, selectedMealFilter, visibleSelfs, getCellFoods]
  );

  // Current day data for daily view
  const currentDay = weekDays[activeDayIndex] || weekDays[0];
  const currentDateKey = formatDateIso(currentDay);
  const isCurrentToday = currentDateKey === todayIso;
  const currentDaySections = useMemo(
    () => getDayMealSections(currentDateKey),
    [getDayMealSections, currentDateKey]
  );

  const renderProgramKey = (p: Program) =>
    `${p.programId}-${getProgramMealTypeId(p)}-${p.foodTypeId}-${getProgramFoodId(p) ?? ""}`;

  return (
    <div className="w-full pb-16">
      {/* 1. Self Manager Bar (Chips with hide/show toggles) */}
      <SelfManagerBar
        selfs={selfs}
        programs={data.programs}
        mealTypes={orderedMealTypes}
        hiddenSelfIds={hiddenSelfIds}
        onToggleHideSelf={onToggleHideSelf}
        onShowAllSelfs={onShowAllSelfs}
      />

      {/* 2. View Mode Selector Toolbar */}
      <div className="w-full px-4 sm:px-6 mb-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 text-xs text-[var(--mute)]">
          <span className="font-semibold text-[var(--ink)]">نوع نمایش:</span>
        </div>

        <div className="flex items-center flex-wrap gap-1 bg-[var(--panel)] p-1 rounded-xl border border-[var(--line)] shadow-2xs">
          <button
            type="button"
            onClick={() => onLayoutModeChange("days-col")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              layoutMode === "days-col"
                ? "bg-[var(--accent)] text-[var(--accent-ink)] shadow-2xs"
                : "text-[var(--mute)] hover:text-[var(--ink)]"
            }`}
            title="روزها در ستون (سلف‌ها در سطر) - بدون اسکرول افقی"
          >
            <TableIcon className="w-3.5 h-3.5" />
            <span>جدول ماتریسی (روزها در ستون | سلف‌ها در سطر)</span>
          </button>

          <button
            type="button"
            onClick={() => onLayoutModeChange("cards")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              layoutMode === "cards"
                ? "bg-[var(--accent)] text-[var(--accent-ink)] shadow-2xs"
                : "text-[var(--mute)] hover:text-[var(--ink)]"
            }`}
            title="نمای کارتی روزها"
          >
            <LayoutGridIcon className="w-3.5 h-3.5" />
            <span>نمای کارتی</span>
          </button>

          <button
            type="button"
            onClick={() => onLayoutModeChange("daily")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              layoutMode === "daily"
                ? "bg-[var(--accent)] text-[var(--accent-ink)] shadow-2xs"
                : "text-[var(--mute)] hover:text-[var(--ink)]"
            }`}
            title="نمای تفکیک روزانه (تب‌های موبایل)"
          >
            <ListIcon className="w-3.5 h-3.5" />
            <span>نمای روزانه (موبایل)</span>
          </button>
        </div>
      </div>

      {/* -------------------------------------------------------------
          MODE A (PRIMARY): MATRIX VIEW (COLUMNS = DAYS, ROWS = MEAL x SELF)
          ------------------------------------------------------------- */}
      {layoutMode === "days-col" && (
        <div className="w-full px-2 sm:px-4 lg:px-6">
          {selfs.length === 0 ? (
            <div className="py-16 text-center bg-[var(--panel)] border border-[var(--line)] rounded-2xl flex flex-col items-center justify-center gap-2">
              <UtensilsIcon className="w-8 h-8 text-[var(--mute)] opacity-50" />
              <p className="text-sm font-bold text-[var(--ink)]">
                سلفی برای نمایش یافت نشد
              </p>
            </div>
          ) : visibleSelfs.length === 0 ? (
            <div className="py-16 text-center bg-[var(--panel)] border border-[var(--line)] rounded-2xl flex flex-col items-center justify-center gap-2">
              <EyeOffIcon className="w-8 h-8 text-[var(--mute)]" />
              <p className="text-sm font-bold text-[var(--ink)]">
                همه سلف‌ها پنهان شده‌اند
              </p>
              <button
                type="button"
                onClick={onShowAllSelfs}
                className="px-3 py-1.5 text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)] rounded-xl cursor-pointer"
              >
                نمایش مجدد همه سلف‌ها
              </button>
            </div>
          ) : matrixSections.length === 0 ? (
            <div className="py-16 text-center bg-[var(--panel)] border border-[var(--line)] rounded-2xl flex flex-col items-center justify-center gap-2">
              <UtensilsIcon className="w-8 h-8 text-[var(--mute)] opacity-50" />
              <p className="text-sm font-bold text-[var(--ink)]">
                {hasAnyWeekPrograms
                  ? "هیچ غذایی مطابق فیلترها یافت نشد"
                  : "برنامه‌ای برای این هفته ثبت نشده است"}
              </p>
              {hasAnyWeekPrograms && onResetFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="px-3 py-1.5 text-xs font-bold bg-[var(--accent)] text-[var(--accent-ink)] rounded-xl cursor-pointer"
                >
                  پاک کردن فیلترها
                </button>
              )}
            </div>
          ) : (
            <div className="w-full overflow-x-auto lg:overflow-x-visible custom-scrollbar">
              <table className="w-full border-separate border-spacing-1.5 text-right table-fixed min-w-[900px] lg:min-w-full">
                <thead>
                  <tr>
                    {/* Corner Header: Self Name Column */}
                    <th className="p-3 rounded-xl bg-[var(--panel)] border border-[var(--line)] text-center text-xs font-bold text-[var(--mute)] shadow-2xs w-[150px] xl:w-[170px]">
                      سلف \ روز
                    </th>

                    {/* 6 Day Columns (Saturday to Thursday) */}
                    {weekDays.map((day) => {
                      const dateKey = formatDateIso(day);
                      const isToday = dateKey === todayIso;
                      const reserveCount = getDayReserveCount(day);

                      return (
                        <th
                          key={dateKey}
                          className={`p-2.5 rounded-xl border text-center transition-all ${
                            isToday
                              ? "bg-emerald-700 text-white dark:bg-emerald-800 border-emerald-600 shadow-xs"
                              : "bg-[var(--panel)] text-[var(--ink)] border-[var(--line)] shadow-2xs"
                          }`}
                        >
                          <div className="flex items-center justify-center gap-1 font-bold text-xs sm:text-sm">
                            <span>{formatPersian(day, { weekday: "long" })}</span>
                            {isToday && (
                              <span className="text-[10px] bg-white text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 px-1.5 py-0.2 rounded-full font-bold shadow-2xs">
                                امروز
                              </span>
                            )}
                          </div>
                          <div
                            className={`text-[11px] mt-0.5 ${
                              isToday ? "text-emerald-100" : "text-[var(--mute)]"
                            }`}
                          >
                            {formatPersian(day, { day: "numeric", month: "short" })}
                          </div>
                          {reserveCount > 0 && (
                            <span
                              className={`text-[10px] px-1.5 py-0.2 rounded-md font-semibold inline-block mt-1 ${
                                isToday
                                  ? "bg-white/25 text-white"
                                  : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                              }`}
                            >
                              {reserveCount} رزرو
                            </span>
                          )}
                        </th>
                      );
                    })}
                  </tr>
                </thead>

                <tbody>
                  {matrixSections.map(({ mealType, theme, rows }) => (
                    <React.Fragment key={mealType.id}>
                      <tr>
                        <td
                          colSpan={7}
                          className={`py-1.5 px-3 rounded-lg text-xs font-bold border ${theme.bannerClass}`}
                        >
                          <div className="flex items-center gap-1.5">
                            <MealIcon
                              kind={theme.icon}
                              className={`w-3.5 h-3.5 ${theme.iconClass}`}
                            />
                            <span>وعده {mealType.name}</span>
                            <span className="text-[10px] opacity-75 font-normal mr-auto">
                              ({rows.length} سلف)
                            </span>
                          </div>
                        </td>
                      </tr>

                      {rows.map((self) => (
                        <tr key={`${mealType.id}-${self.id}`}>
                          {/* Row Header: Self Name + Meal Badge + Hide Button */}
                          <th
                            scope="row"
                            className="p-2.5 rounded-xl bg-[var(--panel)] border border-[var(--line)] shadow-2xs align-middle"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className={`w-2 h-2 rounded-full shrink-0 ${theme.dotClass}`}
                                />
                                <span
                                  className="text-xs font-bold text-[var(--ink)] truncate"
                                  title={self.name}
                                >
                                  {self.name}
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() => onToggleHideSelf(self.id)}
                                title={`پنهان کردن ${self.name}`}
                                className="p-1 rounded-md text-[var(--mute)] hover:text-[var(--warn)] hover:bg-[var(--warn-bg)] transition-colors cursor-pointer shrink-0"
                                aria-label={`پنهان کردن ${self.name}`}
                              >
                                <EyeOffIcon className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className={`mt-1 text-[10px] font-medium ${theme.subTextClass}`}>
                              وعده {mealType.name}
                            </div>
                          </th>

                          {/* 6 Day cells */}
                          {weekDays.map((day) => {
                            const dateKey = formatDateIso(day);
                            const isToday = dateKey === todayIso;
                            const foods = getCellFoods(self.id, dateKey, mealType.id);

                            return (
                              <td
                                key={`${mealType.id}-${self.id}-${dateKey}`}
                                className={`p-2 rounded-xl border bg-[var(--panel)] border-[var(--line)] align-top shadow-2xs ${
                                  isToday
                                    ? "ring-1 ring-emerald-500/25 bg-emerald-50/10 dark:bg-emerald-950/10"
                                    : ""
                                }`}
                              >
                                {foods.length > 0 ? (
                                  <div className="flex flex-col gap-2">
                                    {foods.map((p) => (
                                      <FoodItem
                                        key={renderProgramKey(p)}
                                        program={p}
                                        selfId={self.id}
                                        isReserved={checkIsReserved(self.id, p)}
                                        isActionLoading={reservingProgramIds.has(
                                          p.programId
                                        )}
                                        mealTypes={orderedMealTypes}
                                        onToggleReserve={onToggleReserve}
                                      />
                                    ))}
                                  </div>
                                ) : (
                                  <div className="py-6 text-center text-xs text-[var(--mute)] opacity-35">
                                    —
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* -------------------------------------------------------------
          MODE B: CARDS VIEW (COLUMNS = DAYS, WITH SEPARATED MEAL SECTIONS)
          ------------------------------------------------------------- */}
      {layoutMode === "cards" && (
        <div className="w-full px-2 sm:px-4 lg:px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 items-stretch">
            {weekDays.map((day) => {
              const dateKey = formatDateIso(day);
              const isToday = dateKey === todayIso;
              const reserveCount = getDayReserveCount(day);
              const daySections = getDayMealSections(dateKey);

              return (
                <div
                  key={dateKey}
                  className={`flex flex-col rounded-2xl border transition-all h-full ${
                    isToday
                      ? "bg-[var(--panel)] border-emerald-500 shadow-sm ring-1 ring-emerald-500/20"
                      : "bg-[var(--panel)] border-[var(--line)] shadow-2xs"
                  }`}
                >
                  {/* Column Day Header */}
                  <div
                    className={`p-3 text-center border-b rounded-t-2xl transition-colors ${
                      isToday
                        ? "bg-emerald-700 text-white dark:bg-emerald-800 border-emerald-600 shadow-xs"
                        : "bg-[var(--bg)]/90 text-[var(--ink)] border-[var(--line)]"
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="text-xs sm:text-sm font-bold">
                        {formatPersian(day, { weekday: "long" })}
                      </span>
                      {isToday && (
                        <span className="text-[10px] bg-white text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 px-1.5 py-0.2 rounded-full font-bold shadow-2xs">
                          امروز
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-center gap-1.5 text-[11px] mt-1">
                      <span
                        className={
                          isToday
                            ? "text-emerald-100 font-medium"
                            : "text-[var(--mute)]"
                        }
                      >
                        {formatPersian(day, { day: "numeric", month: "long" })}
                      </span>
                      {reserveCount > 0 && (
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-md font-semibold ${
                            isToday
                              ? "bg-white/25 text-white"
                              : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                          }`}
                        >
                          {reserveCount} رزرو
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Column Body: Separated Meal Sections */}
                  <div className="p-2.5 flex-1 flex flex-col gap-4 min-h-[300px]">
                    {daySections.length > 0 ? (
                      daySections.map(({ mealType, theme, groups, totalFoods }) => (
                        <div key={mealType.id} className="flex flex-col gap-2">
                          <div
                            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold ${theme.bannerClass}`}
                          >
                            <MealIcon
                              kind={theme.icon}
                              className={`w-3.5 h-3.5 ${theme.iconClass}`}
                            />
                            <span>{mealType.name}</span>
                            <span className="text-[10px] font-normal mr-auto opacity-75">
                              ({totalFoods})
                            </span>
                          </div>

                          <div className="flex flex-col gap-2">
                            {groups.map(({ self, foods }) => (
                              <div
                                key={`${mealType.id}-${self.id}`}
                                className="p-2 rounded-xl bg-[var(--bg)]/70 border border-[var(--line)]/60"
                              >
                                <div className="flex items-center justify-between gap-1.5 mb-1.5 pb-1 border-b border-[var(--line)]/50">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${theme.dotClass}`}
                                    />
                                    <h4
                                      className="text-[11px] font-bold text-[var(--ink)] truncate"
                                      title={self.name}
                                    >
                                      {self.name}
                                    </h4>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => onToggleHideSelf(self.id)}
                                    title={`پنهان کردن ${self.name}`}
                                    className="text-[var(--mute)] hover:text-[var(--warn)] p-0.5 cursor-pointer"
                                  >
                                    <EyeOffIcon className="w-3 h-3" />
                                  </button>
                                </div>

                                <div className="flex flex-col gap-2">
                                  {foods.map((p) => (
                                    <FoodItem
                                      key={renderProgramKey(p)}
                                      program={p}
                                      selfId={self.id}
                                      isReserved={checkIsReserved(self.id, p)}
                                      isActionLoading={reservingProgramIds.has(
                                        p.programId
                                      )}
                                      mealTypes={orderedMealTypes}
                                      onToggleReserve={onToggleReserve}
                                    />
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-16 text-center text-xs text-[var(--mute)] flex flex-col items-center justify-center gap-1.5 opacity-60">
                        <UtensilsIcon className="w-5 h-5" />
                        <span>برنامه‌ای نیست</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
          MODE C: DAILY VIEW (MOBILE-FIRST FRIENDLY TABS)
          ------------------------------------------------------------- */}
      {layoutMode === "daily" && (
        <div className="max-w-4xl mx-auto px-4">
          {/* Day selector tabs (Saturday to Thursday = 6 tabs) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-3 pt-1 custom-scrollbar">
            {weekDays.map((day, idx) => {
              const dateKey = formatDateIso(day);
              const isToday = dateKey === todayIso;
              const isSelected = idx === activeDayIndex;
              const reserveCount = getDayReserveCount(day);

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => setActiveDayIndex(idx)}
                  className={`flex-1 min-w-[70px] py-2 px-2 rounded-xl border flex flex-col items-center justify-center transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)] shadow-xs"
                      : isToday
                      ? "bg-[var(--panel)] border-emerald-500 text-[var(--ink)]"
                      : "bg-[var(--panel)] border-[var(--line)] text-[var(--ink)] hover:border-zinc-400"
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-bold">
                      {formatPersian(day, { weekday: "short" })}
                    </span>
                    {reserveCount > 0 && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? "bg-white" : "bg-emerald-500"
                        }`}
                      />
                    )}
                  </div>
                  <span
                    className={`text-[11px] mt-0.5 ${
                      isSelected ? "opacity-90" : "text-[var(--mute)]"
                    }`}
                  >
                    {formatPersian(day, { day: "numeric", month: "short" })}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Day Header */}
          <div className="mt-2 mb-4 p-3 rounded-xl bg-[var(--panel)] border border-[var(--line)] flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-[var(--accent)]" />
              <span className="text-sm font-bold text-[var(--ink)]">
                {formatPersian(currentDay, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </span>
              {isCurrentToday && (
                <span className="text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded-full font-medium">
                  امروز
                </span>
              )}
            </div>

            <div className="text-xs text-[var(--mute)]">
              {getDayReserveCount(currentDay) > 0 ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  {getDayReserveCount(currentDay)} رزرو فعال
                </span>
              ) : (
                <span>بدون رزرو</span>
              )}
            </div>
          </div>

          {/* Separated Meal Sections */}
          {currentDaySections.length > 0 ? (
            <div className="flex flex-col gap-6">
              {currentDaySections.map(({ mealType, theme, groups, totalFoods }) => (
                <div key={mealType.id} className="flex flex-col gap-3">
                  <div
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border shadow-2xs ${theme.bannerClass}`}
                  >
                    <MealIcon
                      kind={theme.icon}
                      className={`w-4 h-4 ${theme.iconClass}`}
                    />
                    <span className="text-sm font-extrabold">
                      وعده {mealType.name}
                    </span>
                    <span className={`text-xs mr-auto font-medium ${theme.subTextClass}`}>
                      {totalFoods} غذا
                    </span>
                  </div>

                  <div className="flex flex-col gap-4">
                    {groups.map(({ self, foods }) => (
                      <div
                        key={`${mealType.id}-${self.id}`}
                        className="bg-[var(--panel)] border border-[var(--line)] rounded-2xl p-4 shadow-xs"
                      >
                        <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[var(--line)]/60">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full ${theme.dotClass}`}
                            />
                            <h3 className="text-sm font-bold text-[var(--ink)]">
                              {self.name}
                            </h3>
                            <span className="text-xs text-[var(--mute)]">
                              ({foods.length} گزینه)
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => onToggleHideSelf(self.id)}
                            title={`پنهان کردن ${self.name}`}
                            className="text-xs text-[var(--mute)] hover:text-[var(--warn)] p-1 cursor-pointer flex items-center gap-1"
                          >
                            <EyeOffIcon className="w-3.5 h-3.5" />
                            <span>پنهان</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {foods.map((p) => (
                            <FoodItem
                              key={renderProgramKey(p)}
                              program={p}
                              selfId={self.id}
                              isReserved={checkIsReserved(self.id, p)}
                              isActionLoading={reservingProgramIds.has(p.programId)}
                              mealTypes={orderedMealTypes}
                              onToggleReserve={onToggleReserve}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-16 text-center bg-[var(--panel)] border border-[var(--line)] rounded-2xl flex flex-col items-center justify-center gap-2 shadow-2xs">
              <UtensilsIcon className="w-8 h-8 text-[var(--mute)] opacity-50" />
              <p className="text-sm font-semibold text-[var(--ink)]">
                برنامه‌ای برای این روز یافت نشد
              </p>
              <p className="text-xs text-[var(--mute)]">
                فیلترها یا جستجوی خود را بررسی کنید.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
