import type { MealType, Program, UserReserve } from "@/types";

export const MEAL_TYPE_IDS = {
  LUNCH: 1,
  SAHARI: 2,
  BREAKFAST: 3,
  IFTAR: 4,
  DINNER: 5,
  GROCERY: 7,
} as const;

export const DEFAULT_MEAL_TYPES: MealType[] = [
  { id: MEAL_TYPE_IDS.LUNCH, name: "ناهار", disPriority: 1, abbreviation: "ن" },
  { id: MEAL_TYPE_IDS.DINNER, name: "شام", disPriority: 2, abbreviation: "ش" },
  { id: MEAL_TYPE_IDS.BREAKFAST, name: "صبحانه", disPriority: 3, abbreviation: "ص" },
  { id: MEAL_TYPE_IDS.SAHARI, name: "سحری", disPriority: 4, abbreviation: "س" },
  { id: MEAL_TYPE_IDS.IFTAR, name: "افطاری", disPriority: 5, abbreviation: "ا" },
  { id: MEAL_TYPE_IDS.GROCERY, name: "ارزاق", disPriority: 6, abbreviation: "ق" },
];

export type MealIconKind = "sun" | "moon" | "sunrise" | "utensils";

export interface MealTheme {
  icon: MealIconKind;
  bannerClass: string;
  iconClass: string;
  dotClass: string;
  subTextClass: string;
  badgeClass: string;
  pillClass: string;
}

const MEAL_THEMES: Record<number, MealTheme> = {
  [MEAL_TYPE_IDS.LUNCH]: {
    icon: "sun",
    bannerClass:
      "bg-amber-50/70 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200 border-amber-200/70 dark:border-amber-800/50",
    iconClass: "text-amber-600 dark:text-amber-400",
    dotClass: "bg-amber-500",
    subTextClass: "text-amber-700 dark:text-amber-400",
    badgeClass:
      "bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    pillClass:
      "bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 border-amber-200 dark:border-amber-800 hover:border-amber-400",
  },
  [MEAL_TYPE_IDS.DINNER]: {
    icon: "moon",
    bannerClass:
      "bg-indigo-50/70 dark:bg-indigo-950/35 text-indigo-900 dark:text-indigo-200 border-indigo-200/70 dark:border-indigo-800/50",
    iconClass: "text-indigo-600 dark:text-indigo-400",
    dotClass: "bg-indigo-500",
    subTextClass: "text-indigo-700 dark:text-indigo-400",
    badgeClass:
      "bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
    pillClass:
      "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-950 dark:text-indigo-200 border-indigo-200 dark:border-indigo-800 hover:border-indigo-400",
  },
  [MEAL_TYPE_IDS.BREAKFAST]: {
    icon: "sunrise",
    bannerClass:
      "bg-sky-50/70 dark:bg-sky-950/35 text-sky-900 dark:text-sky-200 border-sky-200/70 dark:border-sky-800/50",
    iconClass: "text-sky-600 dark:text-sky-400",
    dotClass: "bg-sky-500",
    subTextClass: "text-sky-700 dark:text-sky-400",
    badgeClass:
      "bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800",
    pillClass:
      "bg-sky-50 dark:bg-sky-950/40 text-sky-950 dark:text-sky-200 border-sky-200 dark:border-sky-800 hover:border-sky-400",
  },
  [MEAL_TYPE_IDS.SAHARI]: {
    icon: "moon",
    bannerClass:
      "bg-violet-50/70 dark:bg-violet-950/35 text-violet-900 dark:text-violet-200 border-violet-200/70 dark:border-violet-800/50",
    iconClass: "text-violet-600 dark:text-violet-400",
    dotClass: "bg-violet-500",
    subTextClass: "text-violet-700 dark:text-violet-400",
    badgeClass:
      "bg-violet-50 dark:bg-violet-950/50 text-violet-800 dark:text-violet-300 border-violet-200 dark:border-violet-800",
    pillClass:
      "bg-violet-50 dark:bg-violet-950/40 text-violet-950 dark:text-violet-200 border-violet-200 dark:border-violet-800 hover:border-violet-400",
  },
  [MEAL_TYPE_IDS.IFTAR]: {
    icon: "moon",
    bannerClass:
      "bg-rose-50/70 dark:bg-rose-950/35 text-rose-900 dark:text-rose-200 border-rose-200/70 dark:border-rose-800/50",
    iconClass: "text-rose-600 dark:text-rose-400",
    dotClass: "bg-rose-500",
    subTextClass: "text-rose-700 dark:text-rose-400",
    badgeClass:
      "bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800",
    pillClass:
      "bg-rose-50 dark:bg-rose-950/40 text-rose-950 dark:text-rose-200 border-rose-200 dark:border-rose-800 hover:border-rose-400",
  },
};

const FALLBACK_MEAL_THEME: MealTheme = {
  icon: "utensils",
  bannerClass:
    "bg-teal-50/70 dark:bg-teal-950/35 text-teal-900 dark:text-teal-200 border-teal-200/70 dark:border-teal-800/50",
  iconClass: "text-teal-600 dark:text-teal-400",
  dotClass: "bg-teal-500",
  subTextClass: "text-teal-700 dark:text-teal-400",
  badgeClass:
    "bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800",
  pillClass:
    "bg-teal-50 dark:bg-teal-950/40 text-teal-950 dark:text-teal-200 border-teal-200 dark:border-teal-800 hover:border-teal-400",
};

export function getMealTheme(mealTypeId: number): MealTheme {
  return MEAL_THEMES[mealTypeId] || FALLBACK_MEAL_THEME;
}

/**
 * Resolve the authoritative mealTypeId for a Program without relying on self name heuristics.
 */
export function getProgramMealTypeId(program: Program): number {
  const rawId = program.mealTypeId ?? program.programFoodTypes?.[0]?.mealTypeId;
  if (typeof rawId === "number" && !Number.isNaN(rawId)) {
    return rawId;
  }
  if (typeof rawId === "string" && String(rawId).trim() !== "" && !Number.isNaN(Number(rawId))) {
    return Number(rawId);
  }

  const nameHint = `${program.mealTypeName || ""} ${program.foodTypeTitle || ""} ${program.foodName || ""}`;
  if (nameHint.includes("شام")) return MEAL_TYPE_IDS.DINNER;
  if (nameHint.includes("صبحانه")) return MEAL_TYPE_IDS.BREAKFAST;
  if (nameHint.includes("سحری")) return MEAL_TYPE_IDS.SAHARI;
  if (nameHint.includes("افطاری")) return MEAL_TYPE_IDS.IFTAR;
  if (nameHint.includes("ارزاق")) return MEAL_TYPE_IDS.GROCERY;
  return MEAL_TYPE_IDS.LUNCH;
}

export function getMealTypeNameById(
  mealTypeId: number,
  mealTypes?: MealType[]
): string {
  const match =
    mealTypes?.find((m) => m.id === mealTypeId) ||
    DEFAULT_MEAL_TYPES.find((m) => m.id === mealTypeId);
  return match?.name || "سایر";
}

export function getProgramMealName(
  program: Program,
  mealTypes?: MealType[]
): string {
  if (program.mealTypeName && program.mealTypeName.trim()) {
    return program.mealTypeName.trim();
  }
  return getMealTypeNameById(getProgramMealTypeId(program), mealTypes);
}

export function getProgramFoodId(program: Program): number | undefined {
  return (
    program.foodId ??
    program.programFoodTypes?.[0]?.foodId ??
    program.programFoodTypes?.[0]?.foodList?.[0]?.id ??
    program.programFoodTypes?.[0]?.foodList?.[0]?.foodId
  );
}

export function getProgramAverageScore(program: Program): number | undefined {
  return program.programFoodTypes?.[0]?.foodList?.[0]?.averageScore;
}

export function getProgramVoteCount(program: Program): number | undefined {
  return program.programFoodTypes?.[0]?.foodList?.[0]?.voteCount;
}

/**
 * Build a unified, priority-sorted list of meal types from defaults, API metadata, and loaded programs.
 */
export function mergeMealTypes(
  apiMealTypes?: MealType[],
  programs?: Record<number, Program[]>
): MealType[] {
  const map = new Map<number, MealType>();

  for (const mt of DEFAULT_MEAL_TYPES) {
    map.set(mt.id, mt);
  }

  if (Array.isArray(apiMealTypes)) {
    for (const mt of apiMealTypes) {
      if (mt && typeof mt.id === "number") {
        const existing = map.get(mt.id);
        map.set(mt.id, {
          ...existing,
          ...mt,
          name: mt.name || existing?.name || `وعده ${mt.id}`,
        });
      }
    }
  }

  if (programs) {
    for (const list of Object.values(programs)) {
      for (const p of list || []) {
        const id = getProgramMealTypeId(p);
        if (!map.has(id)) {
          map.set(id, {
            id,
            name: p.mealTypeName?.trim() || `وعده ${id}`,
            disPriority: 99,
          });
        }
      }
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => (a.disPriority ?? 99) - (b.disPriority ?? 99) || a.id - b.id
  );
}

/**
 * Determine which meal filter pills should appear in the header.
 * Always keeps Lunch & Dinner, plus any additional meal types present in the current programs.
 */
export function getAvailableFilterMealTypes(
  apiMealTypes?: MealType[],
  programs?: Record<number, Program[]>,
  activeFilter?: string
): MealType[] {
  const allTypes = mergeMealTypes(apiMealTypes, programs);
  const usedIds = new Set<number>([MEAL_TYPE_IDS.LUNCH, MEAL_TYPE_IDS.DINNER]);

  if (programs) {
    for (const list of Object.values(programs)) {
      for (const p of list || []) {
        usedIds.add(getProgramMealTypeId(p));
      }
    }
  }

  if (activeFilter && activeFilter !== "all" && !Number.isNaN(Number(activeFilter))) {
    usedIds.add(Number(activeFilter));
  }

  return allTypes.filter((mt) => usedIds.has(mt.id));
}

/**
 * Get the distinct meal types actually offered by a specific self in the loaded week.
 */
export function getSelfMealTypes(
  programs: Program[],
  mealTypes?: MealType[]
): MealType[] {
  const presentIds = new Set<number>();
  for (const p of programs) {
    presentIds.add(getProgramMealTypeId(p));
  }
  if (presentIds.size === 0) return [];

  const allTypes = mergeMealTypes(mealTypes, { 0: programs });
  return allTypes.filter((mt) => presentIds.has(mt.id));
}

export function isReserveSelected(reserve: UserReserve): boolean {
  if (reserve.selected === true) return true;
  if ((reserve as unknown as { selected?: number }).selected === 1) return true;
  if (reserve.selected === false) return false;
  if (typeof reserve.selectedCount === "number" && reserve.selectedCount > 0) return true;
  const legacyCount = (reserve as unknown as { count?: number }).count;
  return typeof legacyCount === "number" && legacyCount > 0;
}

export function doesReserveMatchProgram(
  reserve: UserReserve,
  selfId: number,
  program: Program
): boolean {
  if (!isReserveSelected(reserve)) return false;

  if (reserve.selfId && selfId && String(reserve.selfId) !== String(selfId)) {
    return false;
  }

  if (
    reserve.programId &&
    program.programId &&
    String(reserve.programId) === String(program.programId)
  ) {
    return true;
  }

  const rDate = String(reserve.programDate || "").slice(0, 10);
  const pDate = String(program.date || "").slice(0, 10);
  if (!rDate || !pDate || rDate !== pDate) return false;

  if (String(reserve.foodTypeId) !== String(program.foodTypeId)) return false;

  const pMealTypeId = getProgramMealTypeId(program);
  if (
    reserve.mealTypeId !== undefined &&
    reserve.mealTypeId !== null &&
    Number(reserve.mealTypeId) !== pMealTypeId
  ) {
    return false;
  }

  const pFoodId = getProgramFoodId(program);
  if (
    reserve.foodId !== undefined &&
    reserve.foodId !== null &&
    pFoodId !== undefined &&
    pFoodId !== null &&
    Number(reserve.foodId) !== Number(pFoodId)
  ) {
    return false;
  }

  return true;
}
