import type { CreditTransferInfo } from "@/types";
import { formatSignedPersianMoney, rialToToman } from "./date";

export interface CreditBalanceDisplay {
  hasBalance: boolean;
  tomanAmount: number;
  isNegative: boolean;
  formattedToman: string;
  tooltip?: string;
}

/**
 * Derive display-ready Toman balance, sign state, and tooltip text from CreditTransferInfo.
 */
export function getCreditBalanceDisplay(
  creditInfo?: CreditTransferInfo | null
): CreditBalanceDisplay {
  const rawRial = creditInfo?.maxCreditTransferAmount;
  const hasBalance = typeof rawRial === "number" && !Number.isNaN(rawRial);

  if (!hasBalance) {
    return {
      hasBalance: false,
      tomanAmount: 0,
      isNegative: false,
      formattedToman: "۰",
    };
  }

  const tomanAmount = rialToToman(rawRial);
  const isNegative = tomanAmount < 0;
  const formattedToman = formatSignedPersianMoney(tomanAmount);

  return {
    hasBalance: true,
    tomanAmount,
    isNegative,
    formattedToman,
    tooltip: `موجودی: ${formattedToman} تومان`,
  };
}
