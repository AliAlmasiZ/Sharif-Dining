import type { CreditTransferInfo } from "@/types";
import { formatSignedPersianMoney } from "./date";

export interface CreditBalanceDisplay {
  hasBalance: boolean;
  rialAmount: number;
  tomanAmount: number;
  isNegative: boolean;
  formattedRial: string;
  formattedToman: string;
  tooltip?: string;
}

/**
 * Derive display-ready Rial/Toman values, sign state, and tooltip text from CreditTransferInfo.
 */
export function getCreditBalanceDisplay(
  creditInfo?: CreditTransferInfo | null
): CreditBalanceDisplay {
  const raw = creditInfo?.maxCreditTransferAmount;
  const hasBalance = typeof raw === "number" && !Number.isNaN(raw);

  if (!hasBalance) {
    return {
      hasBalance: false,
      rialAmount: 0,
      tomanAmount: 0,
      isNegative: false,
      formattedRial: "۰",
      formattedToman: "۰",
    };
  }

  const isNegative = raw < 0;
  const tomanAmount = Math.round(Math.abs(raw) / 10) * (isNegative ? -1 : 1);
  const formattedRial = formatSignedPersianMoney(raw);
  const formattedToman = formatSignedPersianMoney(tomanAmount);
  const tooltip = [
    `موجودی: ${formattedRial} ریال (${formattedToman} تومان)`,
    ...(creditInfo?.messages || []),
  ].join("\n");

  return {
    hasBalance: true,
    rialAmount: raw,
    tomanAmount,
    isNegative,
    formattedRial,
    formattedToman,
    tooltip,
  };
}
