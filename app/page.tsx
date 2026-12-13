"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef, useSyncExternalStore } from "react";
import type { Self, DiningData, Program, CreditTransferInfo } from "@/types";
import { STORAGE_KEYS } from "@/api/constants";
import {
  getStoredAuth,
  getServerAuthSnapshot,
  subscribeAuth,
  clearStoredAuth,
  logoutUser,
} from "@/api/auth";
import { setUnauthorizedHandler } from "@/api/client";
import {
  getSelfs,
  getCreditInfo,
  loadAllWeekData,
  submitReservation,
} from "@/api/reservations";
import { startOfWeek, formatDateIso } from "@/utils/date";
import { getAvailableFilterMealTypes } from "@/utils/meal";
import {
  LoginForm,
  Header,
  WeekGrid,
  StatusAlert,
  StatsSummary,
  GridLayoutMode,
  toast,
} from "@/components";

const emptySubscribe = () => () => {};

export default function HomePage() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const auth = useSyncExternalStore(
    subscribeAuth,
    getStoredAuth,
    getServerAuthSnapshot
  );

  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(new Date()));
  const [selfs, setSelfs] = useState<Self[]>([]);
  const [data, setData] = useState<DiningData>({ programs: {}, reserves: [] });
  const [creditInfo, setCreditInfo] = useState<CreditTransferInfo | null>(null);
  const [selectedSelfId, setSelectedSelfId] = useState<number | null>(null);
  const [selectedMealFilter, setSelectedMealFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showHidden, setShowHidden] = useState<boolean>(true);

  // Hidden selfs state (persisted in localStorage)
  const [hiddenSelfIds, setHiddenSelfIds] = useState<Set<number>>(() => {
    if (typeof window === "undefined") return new Set();
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.HIDDEN_SELFS);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return new Set(arr);
      }
    } catch {
      // Ignore parse error
    }
    return new Set();
  });

  // Layout mode state ("days-col" default = columns are days, rows are selfs)
  const [layoutMode, setLayoutMode] = useState<GridLayoutMode>(() => {
    if (typeof window === "undefined") return "days-col";
    try {
      const saved = localStorage.getItem(
        STORAGE_KEYS.MATRIX_ORIENTATION
      ) as GridLayoutMode;
      if (
        saved &&
        ["days-col", "cards", "daily"].includes(saved)
      ) {
        return saved;
      }
    } catch {
      // Ignore storage error
    }
    if (window.innerWidth < 768) {
      return "daily";
    }
    return "days-col";
  });

  const handleToggleHideSelf = useCallback((selfId: number) => {
    setHiddenSelfIds((prev) => {
      const next = new Set(prev);
      if (next.has(selfId)) {
        next.delete(selfId);
      } else {
        next.add(selfId);
      }
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(
            STORAGE_KEYS.HIDDEN_SELFS,
            JSON.stringify(Array.from(next))
          );
        } catch {
          // Ignore storage error
        }
      }
      return next;
    });
  }, []);

  const handleShowAllSelfs = useCallback(() => {
    setHiddenSelfIds(new Set());
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(STORAGE_KEYS.HIDDEN_SELFS);
      } catch {
        // Ignore storage error
      }
    }
  }, []);

  const handleLayoutModeChange = useCallback((mode: GridLayoutMode) => {
    setLayoutMode(mode);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEYS.MATRIX_ORIENTATION, mode);
      } catch {
        // Ignore storage error
      }
    }
  }, []);

  const [loading, setLoading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [isStatusError, setIsStatusError] = useState<boolean>(false);
  const [reservingIds, setReservingIds] = useState<Set<number>>(new Set());

  const selfsRef = useRef<Self[]>([]);
  const activeRequestIdRef = useRef<number>(0);
  const isLoggingOutRef = useRef<boolean>(false);

  const handleLogout = useCallback(async (msg?: string) => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    activeRequestIdRef.current++;

    const tokenToRevoke = auth.token;
    const userToRevoke = auth.username;

    clearStoredAuth();
    selfsRef.current = [];
    setSelfs([]);
    setData({ programs: {}, reserves: [] });
    setCreditInfo(null);
    setLoading(false);
    setStatusMessage(msg || "خارج شدید.");
    setIsStatusError(false);

    try {
      if (tokenToRevoke && userToRevoke) {
        await logoutUser(userToRevoke, tokenToRevoke);
      }
    } finally {
      isLoggingOutRef.current = false;
    }
  }, [auth.token, auth.username]);

  // Load week programs, user reservations, and credit balance
  const loadWeek = useCallback(
    async (targetWeek: Date, authToken: string, knownSelfs?: Self[]) => {
      if (!authToken) {
        setStatusMessage("ابتدا وارد حساب کاربری خود شوید.");
        setIsStatusError(true);
        return;
      }

      const requestId = ++activeRequestIdRef.current;
      setLoading(true);
      setStatusMessage("در حال دریافت برنامه غذایی و رزروها...");
      setIsStatusError(false);

      try {
        let currentSelfs =
          knownSelfs && knownSelfs.length ? knownSelfs : selfsRef.current;
        if (!currentSelfs.length) {
          currentSelfs = await getSelfs(authToken);
          if (requestId !== activeRequestIdRef.current) return;
          selfsRef.current = currentSelfs;
          setSelfs(currentSelfs);
        }

        const dateIso = formatDateIso(targetWeek);
        const [weekResult, creditResult] = await Promise.allSettled([
          loadAllWeekData(currentSelfs, dateIso, authToken),
          getCreditInfo(authToken),
        ]);

        if (requestId !== activeRequestIdRef.current) return;

        if (creditResult.status === "fulfilled") {
          setCreditInfo(creditResult.value);
        }

        if (weekResult.status === "rejected") {
          throw weekResult.reason;
        }

        const { data: weekData, failedCount } = weekResult.value;
        setData(weekData);

        if (failedCount > 0) {
          const msg = `${failedCount} سلف بارگذاری نشد.`;
          toast.warning(msg);
          setStatusMessage(msg);
          setIsStatusError(true);
        } else {
          setStatusMessage("");
          setIsStatusError(false);
        }
      } catch (err: unknown) {
        if (requestId !== activeRequestIdRef.current) return;
        const errorMsg =
          err instanceof Error ? err.message : "خطا در دریافت اطلاعات.";
        toast.error(errorMsg);
        setStatusMessage("خطا: " + errorMsg);
        setIsStatusError(true);
      } finally {
        if (requestId === activeRequestIdRef.current) {
          setLoading(false);
        }
      }
    },
    []
  );

  // Setup unauthorized interceptor
  useEffect(() => {
    setUnauthorizedHandler(() => {
      handleLogout("نشست منقضی شده؛ دوباره وارد شوید.");
    });
  }, [handleLogout]);

  // Load week data whenever auth token or selected week changes
  useEffect(() => {
    if (!auth.token) return;

    let cancelled = false;
    const fetchWeek = async () => {
      await Promise.resolve();
      if (!cancelled) {
        loadWeek(weekStart, auth.token);
      }
    };

    fetchWeek();
    return () => {
      cancelled = true;
    };
  }, [auth.token, loadWeek, weekStart]);

  const handleLoginSuccess = () => {
    setStatusMessage("");
  };

  const handlePrevWeek = () => {
    const nextDate = new Date(weekStart);
    nextDate.setDate(nextDate.getDate() - 7);
    setWeekStart(nextDate);
  };

  const handleNextWeek = () => {
    const nextDate = new Date(weekStart);
    nextDate.setDate(nextDate.getDate() + 7);
    setWeekStart(nextDate);
  };

  const handleTodayWeek = () => {
    const todayStart = startOfWeek(new Date());
    if (formatDateIso(todayStart) !== formatDateIso(weekStart)) {
      setWeekStart(todayStart);
    } else if (auth.token) {
      loadWeek(weekStart, auth.token);
    }
  };

  const handleToggleReserve = async (
    program: Program,
    selfId: number,
    currentlyReserved: boolean
  ) => {
    if (!auth.token) return;

    setReservingIds((prev) => new Set(prev).add(program.programId));
    setIsStatusError(false);

    try {
      const res = await submitReservation(
        program.programId,
        {
          foodTypeId: program.foodTypeId,
          mealTypeId: program.mealTypeId,
          selectedCount: currentlyReserved ? 0 : 1,
          freeFoodSelected: false,
          selected: !currentlyReserved,
        },
        auth.token
      );

      const fallbackMsg = currentlyReserved
        ? `رزرو ${program.foodName} لغو شد.`
        : `${program.foodName} رزرو شد.`;
      toast.success(res?.messageFa || fallbackMsg);

      // Reload current week to update reservation counts, balance, and user reservation states
      await loadWeek(weekStart, auth.token);
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : "خطای ناشناخته رخ داد.";
      toast.error(errorMsg);
      setStatusMessage("رزرو انجام نشد: " + errorMsg);
      setIsStatusError(true);
    } finally {
      setReservingIds((prev) => {
        const next = new Set(prev);
        next.delete(program.programId);
        return next;
      });
    }
  };

  const filterMealTypes = useMemo(
    () =>
      getAvailableFilterMealTypes(
        data.mealTypes,
        data.programs,
        selectedMealFilter
      ),
    [data.mealTypes, data.programs, selectedMealFilter]
  );

  const handleResetFilters = useCallback(() => {
    setSelectedSelfId(null);
    setSelectedMealFilter("all");
    setSearchQuery("");
    setShowHidden(true);
  }, []);

  // Prevent SSR flash
  if (!isClient) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--accent)]" />
      </div>
    );
  }

  // Unauthenticated view
  if (!auth.token) {
    return (
      <main>
        {statusMessage && (
          <div className="max-w-sm mx-auto pt-6 px-4">
            <StatusAlert
              message={statusMessage}
              isError={isStatusError}
              isLoading={false}
            />
          </div>
        )}
        <LoginForm
          initialUsername={auth.username}
          onLoginSuccess={handleLoginSuccess}
        />
      </main>
    );
  }

  // Authenticated view
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)]">
      <Header
        username={auth.username}
        creditInfo={creditInfo}
        weekStart={weekStart}
        selfs={selfs}
        mealTypes={filterMealTypes}
        selectedSelfId={selectedSelfId}
        selectedMealFilter={selectedMealFilter}
        searchQuery={searchQuery}
        showHidden={showHidden}
        viewMode={layoutMode === "daily" ? "daily" : "grid"}
        onPrevWeek={handlePrevWeek}
        onNextWeek={handleNextWeek}
        onTodayWeek={handleTodayWeek}
        onSelectSelf={setSelectedSelfId}
        onSelectMealFilter={setSelectedMealFilter}
        onSearchChange={setSearchQuery}
        onToggleShowHidden={setShowHidden}
        onToggleViewMode={(m) =>
          handleLayoutModeChange(m === "daily" ? "daily" : "days-col")
        }
        onLogout={() => handleLogout()}
        onRefresh={() => loadWeek(weekStart, auth.token)}
        isLoading={loading}
      />

      <StatsSummary
        data={data}
        selfs={selfs}
        creditInfo={creditInfo}
        isLoading={loading}
      />

      <StatusAlert
        message={statusMessage}
        isError={isStatusError}
        isLoading={loading}
      />

      <main className="flex-1 mt-2">
        <WeekGrid
          weekStart={weekStart}
          selfs={selfs}
          data={data}
          selectedSelfId={selectedSelfId}
          selectedMealFilter={selectedMealFilter}
          searchQuery={searchQuery}
          showHidden={showHidden}
          hiddenSelfIds={hiddenSelfIds}
          layoutMode={layoutMode}
          reservingProgramIds={reservingIds}
          onToggleHideSelf={handleToggleHideSelf}
          onShowAllSelfs={handleShowAllSelfs}
          onResetFilters={handleResetFilters}
          onLayoutModeChange={handleLayoutModeChange}
          onToggleReserve={handleToggleReserve}
        />
      </main>
    </div>
  );
}
