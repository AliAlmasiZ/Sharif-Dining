import { apiFetch } from "./client";
import type {
  Self,
  ProgramsPayload,
  Program,
  UserReserve,
  MealType,
  DiningData,
  CreditTransferInfo,
  ReserveRequestPayload,
  ApiResponse,
} from "@/types";

function extractErrorPayload<T>(err: unknown): T | undefined {
  if (
    err instanceof Error &&
    "payload" in err &&
    (err as { payload?: ApiResponse<T> }).payload
  ) {
    return (err as { payload?: ApiResponse<T> }).payload?.payload;
  }
  return undefined;
}

/**
 * Fetch the list of available dining locations (Selfs).
 * The selfs endpoint sometimes returns a non-zero code with a messageFa like
 * "سلف های مجاز" while still providing a valid payload — so we bypass the
 * normal error-throwing path by catching the ApiError and falling back to the
 * payload embedded in it, if available.
 */
export async function getSelfs(token: string): Promise<Self[]> {
  try {
    const res = await apiFetch<ApiResponse<Self[]>>("/reservations/selfs", { token });
    return res.payload || [];
  } catch (err: unknown) {
    const fallback = extractErrorPayload<Self[]>(err);
    if (Array.isArray(fallback) && fallback.length > 0) {
      return fallback;
    }
    throw err;
  }
}

/**
 * Fetch user credit / transferable balance info.
 */
export async function getCreditInfo(token: string): Promise<CreditTransferInfo | null> {
  try {
    const res = await apiFetch<ApiResponse<CreditTransferInfo>>("/credit-transfers", {
      token,
    });
    return res.payload ?? null;
  } catch (err: unknown) {
    const fallback = extractErrorPayload<CreditTransferInfo>(err);
    if (fallback && typeof fallback === "object") {
      return fallback;
    }
    throw err;
  }
}

/**
 * Fetch weekly programs and user reservations for a specific self.
 * Like the selfs endpoint, this may return a non-success code while still
 * including a valid payload — fall back to the payload on ApiError.
 */
export async function getWeekPrograms(
  selfId: number,
  weekStartDateIso: string,
  token: string
): Promise<ProgramsPayload> {
  const query = `selfId=${selfId}&weekStartDate=${weekStartDateIso}+00:00:00`;
  try {
    const res = await apiFetch<ApiResponse<ProgramsPayload>>(
      `/reservations/programs/v2?${query}`,
      { token }
    );
    return res.payload || {};
  } catch (err: unknown) {
    const fallback = extractErrorPayload<ProgramsPayload>(err);
    if (fallback && typeof fallback === "object") {
      return fallback;
    }
    throw err;
  }
}

/**
 * Concurrently load programs and user reservations for all selfs for the given week.
 */
export async function loadAllWeekData(
  selfs: Self[],
  weekStartDateIso: string,
  token: string
): Promise<{ data: DiningData; failedCount: number }> {
  const results = await Promise.allSettled(
    selfs.map((s) => getWeekPrograms(s.id, weekStartDateIso, token))
  );

  const programs: Record<number, Program[]> = {};
  const reserves: UserReserve[] = [];
  const mealTypesById = new Map<number, MealType>();
  const seenReserveKeys = new Set<string>();
  let failedCount = 0;

  results.forEach((res, index) => {
    const self = selfs[index];
    if (res.status !== "fulfilled") {
      failedCount++;
      return;
    }

    const payload = (res.value || {}) as ProgramsPayload;
    if (Array.isArray(payload.mealTypes)) {
      for (const mt of payload.mealTypes) {
        if (mt && typeof mt.id === "number" && !mealTypesById.has(mt.id)) {
          mealTypesById.set(mt.id, mt);
        }
      }
    }

    const rawPayload = payload as Record<string, unknown>;
    const rawPrograms =
      payload.selfWeekPrograms ||
      (rawPayload.programs as Program[] | Program[][]) ||
      (rawPayload.selfPrograms as Program[] | Program[][]) ||
      [];

    // Flatten in case selfWeekPrograms is an array of arrays
    const flatPrograms: Program[] = Array.isArray(rawPrograms)
      ? (rawPrograms.flat() as Program[])
      : [];

    programs[self.id] = flatPrograms;

    const userReserves =
      (payload.userWeekReserves as UserReserve[]) ||
      (rawPayload.userReserves as UserReserve[]) ||
      (rawPayload.reserves as UserReserve[]) ||
      [];

    for (const r of userReserves) {
      const itemWithSelf: UserReserve = {
        ...r,
        selfId: r.selfId ?? self.id,
      };

      const key =
        r.id !== undefined && r.id !== null
          ? `id_${r.id}`
          : `${itemWithSelf.selfId}_${itemWithSelf.programDate}_${itemWithSelf.mealTypeId ?? ""}_${itemWithSelf.foodTypeId}_${itemWithSelf.foodId ?? ""}_${itemWithSelf.programId || ""}`;

      if (!seenReserveKeys.has(key)) {
        seenReserveKeys.add(key);
        reserves.push(itemWithSelf);
      }
    }
  });

  const mealTypes = Array.from(mealTypesById.values()).sort(
    (a, b) => (a.disPriority ?? a.id) - (b.disPriority ?? b.id)
  );

  return {
    data: { programs, reserves, mealTypes },
    failedCount,
  };
}

/**
 * Submit or cancel a food reservation.
 */
export async function submitReservation(
  programId: number,
  payload: ReserveRequestPayload,
  token: string
): Promise<ApiResponse<unknown>> {
  return await apiFetch<ApiResponse<unknown>>(`/reserves/${programId}/reserve`, {
    method: "PUT",
    token,
    showToast: true,
    body: JSON.stringify(payload),
  });
}
