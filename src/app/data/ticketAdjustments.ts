export interface CompanyTicketAdjustment {
  id: string;
  companyId: string;
  provinceId: string;
  startDate: string;
  endDate?: string;
  newQuantity: number;
}

export interface AgentTicketAdjustment {
  id: string;
  customerId: string;
  provinceId: string;
  flow: "giao" | "nhan";
  startDate: string;
  endDate?: string;
  newQuantity: number;
}

const COMPANY_TICKET_ADJUSTMENTS_KEY = "lottery.company-ticket-adjustments";
const AGENT_TICKET_ADJUSTMENTS_KEY = "lottery.agent-ticket-adjustments";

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

export function loadCompanyTicketAdjustments(): CompanyTicketAdjustment[] {
  return safeReadArray<CompanyTicketAdjustment>(COMPANY_TICKET_ADJUSTMENTS_KEY);
}

export function saveCompanyTicketAdjustment(adjustment: CompanyTicketAdjustment) {
  const current = loadCompanyTicketAdjustments();
  safeWriteArray(COMPANY_TICKET_ADJUSTMENTS_KEY, [...current, adjustment]);
}

export function getCompanyAdjustedQuantity(
  companyId: string,
  provinceId: string,
  drawDate: string,
  fallbackQuantity: number
): number {
  const matched = loadCompanyTicketAdjustments()
    .filter(
      (item) =>
        item.companyId === companyId &&
        item.provinceId === provinceId &&
        item.startDate <= drawDate &&
        (!item.endDate || drawDate <= item.endDate)
    )
    .sort((a, b) => b.startDate.localeCompare(a.startDate));

  if (matched.length === 0) return fallbackQuantity;
  return matched[0].newQuantity;
}

export function loadAgentTicketAdjustments(): AgentTicketAdjustment[] {
  return safeReadArray<AgentTicketAdjustment>(AGENT_TICKET_ADJUSTMENTS_KEY);
}

export function saveAgentTicketAdjustments(adjustments: AgentTicketAdjustment[]) {
  const current = loadAgentTicketAdjustments();
  safeWriteArray(AGENT_TICKET_ADJUSTMENTS_KEY, [...current, ...adjustments]);
}

export function getAgentAdjustedQuantity(
  customerId: string,
  provinceId: string,
  flow: "giao" | "nhan",
  drawDate: string,
  fallbackQuantity: number
): number {
  const matched = loadAgentTicketAdjustments()
    .filter(
      (item) =>
        item.customerId === customerId &&
        item.provinceId === provinceId &&
        item.flow === flow &&
        item.startDate <= drawDate &&
        (!item.endDate || drawDate <= item.endDate)
    )
    .sort((a, b) => b.startDate.localeCompare(a.startDate));

  if (matched.length === 0) return fallbackQuantity;
  return matched[0].newQuantity;
}
