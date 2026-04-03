import { mockProvinces } from "./mockData";

export interface CompanyPriceAdjustment {
  id: string;
  companyId: string;
  provinceId: string;
  startDate: string;
  endDate?: string;
  newPrice: number;
}

export interface AgentPriceAdjustment {
  id: string;
  customerId: string;
  provinceId: string;
  flow: "giao" | "nhan";
  startDate: string;
  endDate?: string;
  newPrice: number;
}

const COMPANY_PRICE_ADJUSTMENTS_KEY = "lottery.company-price-adjustments";
const AGENT_PRICE_ADJUSTMENTS_KEY = "lottery.agent-price-adjustments";

function safeReadArray<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function safeWriteArray<T>(key: string, rows: T[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(rows));
}

export function loadCompanyPriceAdjustments(): CompanyPriceAdjustment[] {
  return safeReadArray<CompanyPriceAdjustment>(COMPANY_PRICE_ADJUSTMENTS_KEY);
}

export function saveCompanyPriceAdjustment(adjustment: CompanyPriceAdjustment) {
  const current = loadCompanyPriceAdjustments();
  safeWriteArray(COMPANY_PRICE_ADJUSTMENTS_KEY, [...current, adjustment]);
}

export function getCompanyAdjustedPrice(
  companyId: string,
  provinceId: string,
  drawDate: string,
  fallbackPrice: number
): number {
  const matched = loadCompanyPriceAdjustments()
    .filter(
      (item) =>
        item.companyId === companyId &&
        item.provinceId === provinceId &&
        item.startDate <= drawDate &&
        (!item.endDate || drawDate <= item.endDate)
    )
    .sort((a, b) => b.startDate.localeCompare(a.startDate));

  if (matched.length === 0) return fallbackPrice;
  return matched[0].newPrice;
}

export function loadAgentPriceAdjustments(): AgentPriceAdjustment[] {
  return safeReadArray<AgentPriceAdjustment>(AGENT_PRICE_ADJUSTMENTS_KEY);
}

export function saveAgentPriceAdjustments(adjustments: AgentPriceAdjustment[]) {
  const current = loadAgentPriceAdjustments();
  safeWriteArray(AGENT_PRICE_ADJUSTMENTS_KEY, [...current, ...adjustments]);
}

export function getAgentAdjustedPrice(
  customerId: string,
  provinceId: string,
  flow: "giao" | "nhan",
  drawDate: string,
  fallbackPrice: number
): number {
  const matched = loadAgentPriceAdjustments()
    .filter(
      (item) =>
        item.customerId === customerId &&
        item.provinceId === provinceId &&
        item.flow === flow &&
        item.startDate <= drawDate &&
        (!item.endDate || drawDate <= item.endDate)
    )
    .sort((a, b) => b.startDate.localeCompare(a.startDate));

  if (matched.length === 0) return fallbackPrice;
  return matched[0].newPrice;
}

export function getProvincesInWeekWindow(startDate: string, provinceIds: string[]): string[] {
  if (!startDate) return [];

  const uniqueIds = [...new Set(provinceIds.filter(Boolean))];
  if (uniqueIds.length === 0) return [];

  const dateSet = new Set<number>();
  const start = new Date(startDate);
  for (let i = 0; i <= 7; i++) {
    const cursor = new Date(start);
    cursor.setDate(start.getDate() + i);
    dateSet.add(cursor.getDay());
  }

  return uniqueIds.filter((provinceId) => {
    const province = mockProvinces.find((item) => item.id === provinceId);
    const days = province?.dayOfWeek ?? [];
    return days.some((day) => dateSet.has(day));
  });
}
