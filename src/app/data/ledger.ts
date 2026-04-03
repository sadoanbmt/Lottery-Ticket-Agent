import { mockCustomerTickets, mockCustomers, mockExchangeRates } from "./mockData";
import { TicketInventory } from "../types";

export interface StockAdjustment {
  id: string;
  type: "adjust-import" | "adjust-export";
  provinceId: string;
  startDate: string;
  adjustType: "increase" | "decrease";
  amount: number;
}

export interface RateAdjustment {
  id: string;
  startDate: string;
  rate: number;
}

export interface ManualUnsoldEntry {
  customerId: string;
  provinceId: string;
  date: string;
  quantity: number;
}

const UNSOLD_STORAGE_KEY = "lottery.manual-unsold";
const STOCK_ADJUSTMENT_STORAGE_KEY = "lottery.stock-adjustments";
const RATE_ADJUSTMENT_STORAGE_KEY = "lottery.exchange-rate-adjustments";

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function getManualUnsoldEntries(): ManualUnsoldEntry[] {
  return readJson<ManualUnsoldEntry[]>(UNSOLD_STORAGE_KEY, []);
}

export function upsertManualUnsoldEntry(entry: ManualUnsoldEntry) {
  const current = getManualUnsoldEntries();
  const next = current.filter(
    (x) => !(x.customerId === entry.customerId && x.provinceId === entry.provinceId && x.date === entry.date)
  );

  if (entry.quantity > 0) {
    next.push(entry);
  }

  writeJson(UNSOLD_STORAGE_KEY, next);
}

export function getUnsoldQuantity(customerId: string, provinceId: string, date: string): number {
  const current = getManualUnsoldEntries();
  return (
    current.find((x) => x.customerId === customerId && x.provinceId === provinceId && x.date === date)
      ?.quantity ?? 0
  );
}

export function getUnsoldByProvinceDate(provinceId: string, date: string): number {
  const current = getManualUnsoldEntries();
  return current
    .filter((x) => x.provinceId === provinceId && x.date === date)
    .reduce((sum, x) => sum + x.quantity, 0);
}

export function getStockAdjustments(): StockAdjustment[] {
  return readJson<StockAdjustment[]>(STOCK_ADJUSTMENT_STORAGE_KEY, []);
}

export function addStockAdjustment(adjustment: StockAdjustment) {
  const current = getStockAdjustments();
  writeJson(STOCK_ADJUSTMENT_STORAGE_KEY, [...current, adjustment]);
}

export function getRateAdjustments(): RateAdjustment[] {
  return readJson<RateAdjustment[]>(RATE_ADJUSTMENT_STORAGE_KEY, []);
}

export function addRateAdjustment(adjustment: RateAdjustment) {
  const current = getRateAdjustments();
  writeJson(RATE_ADJUSTMENT_STORAGE_KEY, [...current, adjustment]);
}

export function getExchangeRateAt(date: string): number {
  const base = mockExchangeRates.map((x) => ({ startDate: x.startDate, rate: x.rate }));
  const extra = getRateAdjustments().map((x) => ({ startDate: x.startDate, rate: x.rate }));
  const all = [...base, ...extra]
    .filter((x) => x.startDate <= date)
    .sort((a, b) => b.startDate.localeCompare(a.startDate));

  return all[0]?.rate ?? 1;
}

export interface InventoryMetrics {
  slKhoCompany: number;
  slKhoNhapFromWholesale: number;
  slNhap: number;
  slGiao: number;
  slThuc: number;
  exchangeRate: number;
  isValid: boolean;
}

export function calculateInventoryMetrics(item: TicketInventory): InventoryMetrics {
  const dayTickets = mockCustomerTickets.filter(
    (t) => t.provinceId === item.provinceId && t.date === item.date
  );

  const slKhoNhapFromWholesale = dayTickets
    .filter((t) => {
      const customer = mockCustomers.find((c) => c.id === t.customerId);
      return customer?.type === "wholesale";
    })
    .reduce((sum, t) => sum + t.quantity, 0);

  const baseNhap = item.quantityImport + slKhoNhapFromWholesale;
  const baseGiao = dayTickets.reduce((sum, t) => sum + t.quantity, 0);

  const adjustments = getStockAdjustments().filter(
    (a) => a.provinceId === item.provinceId && a.startDate <= item.date
  );

  const importAdjust = adjustments
    .filter((a) => a.type === "adjust-import")
    .reduce((sum, a) => sum + (a.adjustType === "increase" ? a.amount : -a.amount), 0);

  const exportAdjust = adjustments
    .filter((a) => a.type === "adjust-export")
    .reduce((sum, a) => sum + (a.adjustType === "increase" ? a.amount : -a.amount), 0);

  const slNhap = baseNhap + importAdjust;
  const slGiao = baseGiao + exportAdjust;
  const exchangeRate = getExchangeRateAt(item.date);
  const slThuc = slNhap * exchangeRate;

  return {
    slKhoCompany: item.quantityImport,
    slKhoNhapFromWholesale,
    slNhap,
    slGiao,
    slThuc,
    exchangeRate,
    isValid: slNhap === slGiao,
  };
}
