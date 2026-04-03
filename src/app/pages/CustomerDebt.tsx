import { useEffect, useState, useMemo } from "react";
import { FileText, Download, TrendingUp, TrendingDown, Minus, SlidersHorizontal } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Label } from "../components/ui/label";
import { DatePickerInput } from "../components/ui/date-picker-input";
import { mockCustomers, mockPaymentSlips, mockCustomerTickets, mockProvinces, mockExchangeRates, mockUnsoldRecords } from "../data/mockData";
import {
  getAgentAdjustedPrice,
  saveAgentPriceAdjustments,
} from "../data/priceAdjustments";
import { getAgentAdjustedQuantity } from "../data/ticketAdjustments";
import { Customer } from "../types";

// yyyy-mm-dd → dd/mm/yyyy
const fmtDate = (d: string) => d.slice(8) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4);

const DAY_LABEL: Record<number, string> = { 1: "Thứ 2", 2: "Thứ 3", 3: "Thứ 4", 4: "Thứ 5", 5: "Thứ 6", 6: "Thứ 7", 0: "Chủ nhật" };
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function formatDateForInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(dateStr: string, days: number): string {
  const date = new Date(dateStr);
  date.setDate(date.getDate() + days);
  return formatDateForInput(date);
}

interface SlipRow {
  day: number;
  date: string; // yyyy-mm-dd
  provinceCode: string;
  sl: number;
  gia: number;
  e: number;
  thanhTien: number;
}

interface AgentPriceRow {
  provinceId: string;
  price: string;
}

interface StoredAgentConfig {
  importRows: AgentPriceRow[];
  exportRows: AgentPriceRow[];
}

interface SessionConfig {
  id: string;
  days: number[];
}

interface SessionRange {
  id: string;
  label: string;
  dateSet: Set<string>;
}

interface AgentAdjustRow {
  provinceId: string;
  currentPrice: number;
  newPrice: string;
  flows: Array<"giao" | "nhan">;
}

const AGENT_CONFIG_STORAGE_KEY = "lottery.agent-configs";

function loadAgentConfigMap(): Record<string, StoredAgentConfig> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(AGENT_CONFIG_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function buildSessionRanges(customer: Customer, weekStart: string, weekEnd: string): SessionRange[] {
  const sessions: SessionConfig[] = (customer as any)._sessions ?? [];

  const allDatesInWeek: string[] = [];
  const start = new Date(weekStart);
  const end = new Date(weekEnd);
  const cursor = new Date(start);
  while (cursor <= end) {
    allDatesInWeek.push(cursor.toISOString().split("T")[0]);
    cursor.setDate(cursor.getDate() + 1);
  }

  if (!Array.isArray(sessions) || sessions.length === 0) {
    const startDay = new Date(weekStart).getDay();
    const endDay = new Date(weekEnd).getDay();
    return [
      {
        id: "default-session",
        label: `Cử 1: từ ${DAY_LABEL[startDay]} (${fmtDate(weekStart)}) đến ${DAY_LABEL[endDay]} (${fmtDate(weekEnd)})`,
        dateSet: new Set(allDatesInWeek),
      },
    ];
  }

  const mapped = sessions.map((session, idx) => {
    const dates = allDatesInWeek.filter((dateStr) => session.days.includes(new Date(dateStr).getDay()));
    const sortedDates = [...dates].sort((a, b) => a.localeCompare(b));

    if (sortedDates.length === 0) {
      const startDay = new Date(weekStart).getDay();
      const endDay = new Date(weekEnd).getDay();
      return {
        id: session.id || `session-${idx + 1}`,
        label: `Cử ${idx + 1}: từ ${DAY_LABEL[startDay]} (${fmtDate(weekStart)}) đến ${DAY_LABEL[endDay]} (${fmtDate(weekEnd)})`,
        dateSet: new Set(allDatesInWeek),
      };
    }

    const startDate = sortedDates[0];
    const endDate = sortedDates[sortedDates.length - 1];
    const startDay = new Date(startDate).getDay();
    const endDay = new Date(endDate).getDay();

    return {
      id: session.id || `session-${idx + 1}`,
      label: `Cử ${idx + 1}: từ ${DAY_LABEL[startDay]} (${fmtDate(startDate)}) đến ${DAY_LABEL[endDay]} (${fmtDate(endDate)})`,
      dateSet: new Set(sortedDates),
    };
  });

  return mapped;
}

// Lấy ế từ mockUnsoldRecords theo customerId + provinceId + date, mặc định 0
function getUnsold(customerId: string, provinceId: string, date: string): number {
  return mockUnsoldRecords
    .filter((u) => u.customerId === customerId && u.provinceId === provinceId && u.date === date)
    .reduce((sum, u) => sum + u.unsoldQuantity, 0);
}

function buildSlipRows(
  customer: Customer,
  weekStart: string,
  weekEnd: string,
  exchangeRate: number,
  agentConfigMap: Record<string, StoredAgentConfig>,
  filterProvinceId: string = "all"
): { giaoRows: SlipRow[]; nhanRows: SlipRow[] } {
  // Lấy giá từ bảng Xuất (giao) và Nhập (nhận) trong Quản lý Đại lý
  const savedConfig = agentConfigMap[customer.id];
  const exportRows: AgentPriceRow[] = savedConfig?.exportRows ?? (customer as any)._exportRows ?? [];
  const importRows: AgentPriceRow[] = savedConfig?.importRows ?? (customer as any)._importRows ?? [];

  const exportPriceMap = new Map(exportRows.map((r) => [r.provinceId, Number(r.price) || 0]));
  const importPriceMap = new Map(importRows.map((r) => [r.provinceId, Number(r.price) || 0]));
  const exportProvinces = new Set(exportRows.map((r) => r.provinceId).filter(Boolean));
  const importProvinces = new Set(importRows.map((r) => r.provinceId).filter(Boolean));

  const tickets = mockCustomerTickets.filter(
    (t) =>
      t.customerId === customer.id &&
      t.date >= weekStart &&
      t.date <= weekEnd &&
      (filterProvinceId === "all" || t.provinceId === filterProvinceId)
  );

  const sortFn = (a: SlipRow, b: SlipRow) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day);

  const makeRow = (t: typeof tickets[0], price: number, flow: "giao" | "nhan"): SlipRow => {
    const province = mockProvinces.find((p) => p.id === t.provinceId);
    const day = new Date(t.date).getDay();
    const adjustedQuantity = getAgentAdjustedQuantity(customer.id, t.provinceId, flow, t.date, t.quantity);
    const sl = adjustedQuantity * exchangeRate;
    const e = getUnsold(customer.id, t.provinceId, t.date) * exchangeRate;
    return {
      day,
      date: t.date,
      provinceCode: province?.code ?? t.provinceId,
      sl,
      gia: price,
      e,
      thanhTien: Math.max(0, sl - e) * price,
    };
  };

  const giaoRows: SlipRow[] = [];
  const nhanRows: SlipRow[] = [];

  tickets.forEach((t) => {
    if (exportProvinces.size > 0 && exportProvinces.has(t.provinceId)) {
      const fallbackPrice = exportPriceMap.get(t.provinceId) ?? t.price;
      const adjustedPrice = getAgentAdjustedPrice(customer.id, t.provinceId, "giao", t.date, fallbackPrice);
      giaoRows.push(makeRow(t, adjustedPrice, "giao"));
    } else if (importProvinces.size > 0 && importProvinces.has(t.provinceId)) {
      const fallbackPrice = importPriceMap.get(t.provinceId) ?? t.price;
      const adjustedPrice = getAgentAdjustedPrice(customer.id, t.provinceId, "nhan", t.date, fallbackPrice);
      nhanRows.push(makeRow(t, adjustedPrice, "nhan"));
    } else {
      // Chưa cấu hình agent rows → dùng giá từ ticket, mặc định vào giao
      const adjustedPrice = getAgentAdjustedPrice(customer.id, t.provinceId, "giao", t.date, t.price);
      giaoRows.push(makeRow(t, adjustedPrice, "giao"));
    }
  });

  return { giaoRows: giaoRows.sort(sortFn), nhanRows: nhanRows.sort(sortFn) };
}

interface SlipTableProps {
  title: string;
  rows: SlipRow[];
}

function SlipTable({ title, rows }: SlipTableProps) {
  const total = rows.reduce((s, r) => s + r.thanhTien, 0);
  let lastDay: number | null = null;

  return (
    <div className="flex-1 min-w-0">
      <table className="app-slip-table w-full border-collapse border">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-300 px-1 py-1 text-center w-16">Thứ</th>
            <th className="border border-slate-300 px-1 py-1 text-center w-14">Ngày</th>
            <th className="border border-slate-300 px-1 py-1 text-right w-20">SL thực</th>
            <th className="border border-slate-300 px-1 py-1 text-center w-10">Đài</th>
            <th className="border border-slate-300 px-1 py-1 text-right w-10">Giá</th>
            <th className="border border-slate-300 px-1 py-1 text-right w-10">Ế</th>
            <th className="border border-slate-300 px-1 py-1 text-right">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const showDay = row.day !== lastDay;
            lastDay = row.day;
            return (
              <tr key={i} className={showDay && i > 0 ? "border-t-2 border-slate-400" : ""}>
                <td className="border border-slate-300 px-1 py-0.5 text-center font-medium">
                  {showDay ? DAY_LABEL[row.day] : ""}
                </td>
                <td className="border border-slate-300 px-1 py-0.5 text-center text-slate-600">
                  {fmtDate(row.date)}
                </td>
                <td className="border border-slate-300 px-1 py-0.5 text-right">
                  {row.sl.toLocaleString("vi-VN")}
                </td>
                <td className="border border-slate-300 px-1 py-0.5 text-center">{row.provinceCode}</td>
                <td className="border border-slate-300 px-1 py-0.5 text-right">{row.gia.toLocaleString("vi-VN")}</td>
                <td className="border border-slate-300 px-1 py-0.5 text-right">
                  {row.e > 0 ? row.e.toLocaleString("vi-VN") : 0}
                </td>
                <td className="border border-slate-300 px-1 py-0.5 text-right">
                  {row.thanhTien.toLocaleString("vi-VN")}
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={7} className="border border-slate-300 px-2 py-4 text-center text-slate-400">
                Không có dữ liệu
              </td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr className="bg-slate-100 font-semibold">
            <td colSpan={6} className="border border-slate-300 px-1 py-1 text-center">{title}</td>
            <td className="border border-slate-300 px-1 py-1 text-right">{total.toLocaleString("vi-VN")}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

export function CustomerDebt() {
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [selectedWeek, setSelectedWeek] = useState<string>("");
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [filterProvince, setFilterProvince] = useState<string>("all");
  const [weekStartDate, setWeekStartDate] = useState<string>("");
  const [weekEndDate, setWeekEndDate] = useState<string>("");
  const [isAdjustDialogOpen, setIsAdjustDialogOpen] = useState(false);
  const [adjustCustomer, setAdjustCustomer] = useState<Customer | null>(null);
  const [adjustStartDate, setAdjustStartDate] = useState<string>("");
  const [adjustRows, setAdjustRows] = useState<AgentAdjustRow[]>([]);
  const todayStr = formatDateForInput(new Date());

  const agentConfigMap = useMemo(() => loadAgentConfigMap(), [viewDialogOpen]);

  useEffect(() => {
    if (mockPaymentSlips.length === 0) return;

    const latestSlip = [...mockPaymentSlips].sort((a, b) => b.weekStartDate.localeCompare(a.weekStartDate))[0];
    if (!latestSlip) return;

    setWeekStartDate(latestSlip.weekStartDate);
    setWeekEndDate(latestSlip.weekEndDate);
  }, []);

  const handleWeekStartChange = (date: string) => {
    setWeekStartDate(date);
    if (!date) {
      setWeekEndDate("");
      return;
    }

    const start = new Date(date);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    setWeekEndDate(formatDateForInput(end));
  };

  const handleWeekEndChange = (date: string) => {
    setWeekEndDate(date);
    if (!date) {
      setWeekStartDate("");
      return;
    }

    const end = new Date(date);
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    setWeekStartDate(formatDateForInput(start));
  };

  // Lấy danh sách tuần có sẵn cho KH
  const availableWeeks = useMemo(() => {
    if (!selectedCustomer) return [];

    const customerSlips = mockPaymentSlips.filter(slip => slip.customerId === selectedCustomer.id);
    const uniqueWeeks = new Map<string, string>();

    customerSlips.forEach((slip) => {
      if (!uniqueWeeks.has(slip.weekStartDate)) {
        uniqueWeeks.set(slip.weekStartDate, `${fmtDate(slip.weekStartDate)} - ${fmtDate(slip.weekEndDate)}`);
      }
    });

    return Array.from(uniqueWeeks.entries()).map(([value, label]) => ({ value, label }));
  }, [selectedCustomer]);

  const weekSelectOptions = useMemo(() => {
    const options = new Map<string, string>();

    if (weekStartDate) {
      options.set(weekStartDate, `${fmtDate(weekStartDate)} - ${fmtDate(weekEndDate || weekStartDate)}`);
    }

    availableWeeks.forEach((week) => {
      if (!options.has(week.value)) {
        options.set(week.value, week.label);
      }
    });

    return Array.from(options.entries()).map(([value, label]) => ({ value, label }));
  }, [availableWeeks, weekStartDate, weekEndDate]);

  const wholesaleCustomers = mockCustomers.filter((c) => c.type === "wholesale");
  const retailCustomers = mockCustomers.filter((c) => c.type === "retail");

  const getDebtByFilter = (customer: Customer) => {
    if (!weekStartDate || !weekEndDate) {
      return {
        totalDelivered: 0,
        totalReceived: 0,
        difference: 0,
        status: "balanced" as const,
        hasRows: false,
      };
    }

    const rate = mockExchangeRates
      .slice()
      .sort((a, b) => b.startDate.localeCompare(a.startDate))
      .find((r) => r.startDate <= weekStartDate && (!r.endDate || r.endDate >= weekEndDate))?.rate ?? 1400;

    const { giaoRows, nhanRows } = buildSlipRows(
      customer,
      weekStartDate,
      weekEndDate,
      rate,
      agentConfigMap,
      filterProvince
    );

    const totalDelivered = giaoRows.reduce((s, r) => s + r.thanhTien, 0);
    const totalReceived = nhanRows.reduce((s, r) => s + r.thanhTien, 0);
    const difference = totalDelivered - totalReceived;

    return {
      totalDelivered,
      totalReceived,
      difference,
      status: difference > 0 ? ("debt" as const) : difference < 0 ? ("credit" as const) : ("balanced" as const),
      hasRows: giaoRows.length > 0 || nhanRows.length > 0,
    };
  };

  const getLatestWeekLabel = (customerId: string) => {
    if (!weekStartDate || !weekEndDate) return "Chưa có";
    const hasTicket = mockCustomerTickets.some(
      (ticket) =>
        ticket.customerId === customerId &&
        ticket.date >= weekStartDate &&
        ticket.date <= weekEndDate &&
        (filterProvince === "all" || ticket.provinceId === filterProvince)
    );
    return hasTicket ? `${fmtDate(weekStartDate)} - ${fmtDate(weekEndDate)}` : "Chưa có";
  };

  const buildAdjustRows = (customer: Customer): AgentAdjustRow[] => {
    const savedConfig = agentConfigMap[customer.id];
    const exportRows: AgentPriceRow[] = savedConfig?.exportRows ?? (customer as any)._exportRows ?? [];
    const importRows: AgentPriceRow[] = savedConfig?.importRows ?? (customer as any)._importRows ?? [];

    const exportMap = new Map(exportRows.map((row) => [row.provinceId, Number(row.price) || 0]));
    const importMap = new Map(importRows.map((row) => [row.provinceId, Number(row.price) || 0]));

    const provinceSet = new Set<string>([
      ...exportRows.map((row) => row.provinceId).filter(Boolean),
      ...importRows.map((row) => row.provinceId).filter(Boolean),
    ]);

    const result = Array.from(provinceSet).map((provinceId) => {
      const flows: Array<"giao" | "nhan"> = [];
      if (exportMap.has(provinceId)) flows.push("giao");
      if (importMap.has(provinceId)) flows.push("nhan");

      const displayFlow = flows[0] ?? "giao";
      const fallback =
        displayFlow === "giao"
          ? exportMap.get(provinceId) ?? 0
          : importMap.get(provinceId) ?? 0;
      const currentPrice = getAgentAdjustedPrice(customer.id, provinceId, displayFlow, todayStr, fallback);

      return {
        provinceId,
        currentPrice,
        newPrice: currentPrice.toString(),
        flows,
      };
    });

    return result.sort((a, b) => {
      const dayA = mockProvinces.find((p) => p.id === a.provinceId)?.dayOfWeek?.[0] ?? 0;
      const dayB = mockProvinces.find((p) => p.id === b.provinceId)?.dayOfWeek?.[0] ?? 0;
      const byDay = DAY_ORDER.indexOf(dayA) - DAY_ORDER.indexOf(dayB);
      if (byDay !== 0) return byDay;
      const nameA = mockProvinces.find((p) => p.id === a.provinceId)?.name ?? "";
      const nameB = mockProvinces.find((p) => p.id === b.provinceId)?.name ?? "";
      return nameA.localeCompare(nameB, "vi");
    });
  };

  const openAdjustDialog = (customer: Customer) => {
    setAdjustCustomer(customer);
    setAdjustStartDate(weekStartDate || "");
    setAdjustRows(buildAdjustRows(customer));
    setIsAdjustDialogOpen(true);
  };

  const handleAdjustStartDateChange = (date: string) => {
    setAdjustStartDate(date);
  };

  const handleSaveAdjustments = () => {
    if (!adjustCustomer || !adjustStartDate || adjustRows.length === 0) return;

    const changedRows = adjustRows.filter(
      (row) => Number(row.newPrice) > 0 && Number(row.newPrice) !== row.currentPrice
    );

    const unchangedRows = adjustRows.filter(
      (row) => Number(row.newPrice) > 0 && Number(row.newPrice) === row.currentPrice
    );

    const changedNames = changedRows
      .map((row) => mockProvinces.find((p) => p.id === row.provinceId)?.name ?? row.provinceId)
      .join(", ");
    const unchangedNames = unchangedRows
      .map((row) => mockProvinces.find((p) => p.id === row.provinceId)?.name ?? row.provinceId)
      .join(", ");

    const confirmationMessage = [
      changedRows.length > 0
        ? `Thay đổi giá của đài: ${changedNames}.`
        : "Không có đài nào thay đổi giá.",
      unchangedRows.length > 0
        ? `Giữ nguyên giá của đài: ${unchangedNames}.`
        : "",
      "Xác nhận lưu thay đổi?",
    ]
      .filter(Boolean)
      .join("\n");

    if (!window.confirm(confirmationMessage)) return;

    if (changedRows.length === 0) return;

    saveAgentPriceAdjustments(
      changedRows.flatMap((row) =>
        row.flows.map((flow) => ({
          id: crypto.randomUUID(),
          customerId: adjustCustomer.id,
          provinceId: row.provinceId,
          flow,
          startDate: adjustStartDate,
          endDate: addDays(adjustStartDate, 7),
          newPrice: Number(row.newPrice),
        }))
      )
    );

    setIsAdjustDialogOpen(false);
  };

  const renderDebtTable = (customers: Customer[], showReceived = true) => (
    <Table className="app-table">
      <TableHeader>
        <TableRow>
          <TableHead>Tên khách hàng</TableHead>
          <TableHead className="text-right">Tuần gần nhất</TableHead>
          <TableHead className="text-right">Tổng giao</TableHead>
          {showReceived && <TableHead className="text-right">Tổng nhận</TableHead>}
          <TableHead className="text-right">Chênh lệch</TableHead>
          <TableHead className="text-right">Thao tác</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {customers
          .map((customer) => ({ customer, debt: getDebtByFilter(customer) }))
          .filter(({ debt }) => debt.hasRows)
          .map(({ customer, debt }) => {

          return (
            <TableRow key={customer.id}>
              <TableCell>{customer.name}</TableCell>
              <TableCell className="text-right">
                {getLatestWeekLabel(customer.id)}
              </TableCell>
              <TableCell className="text-right">{debt.totalDelivered.toLocaleString('vi-VN')} đ</TableCell>
              {showReceived && <TableCell className="text-right">{debt.totalReceived.toLocaleString('vi-VN')} đ</TableCell>}
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-1">
                  {debt.difference > 0 ? (
                    <TrendingUp className="size-4 text-red-600" />
                  ) : debt.difference < 0 ? (
                    <TrendingDown className="size-4 text-green-600" />
                  ) : (
                    <Minus className="size-4 text-slate-600" />
                  )}
                  <span className={`font-medium ${
                    debt.difference > 0 ? 'text-red-600' :
                    debt.difference < 0 ? 'text-green-600' : 'text-slate-600'
                  }`}>
                    {debt.difference > 0 ? '+' : ''}{debt.difference.toLocaleString('vi-VN')} đ
                  </span>
                </div>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openAdjustDialog(customer)}
                  >
                    <SlidersHorizontal className="size-4 mr-1" />
                    Điều tiết giá
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedCustomer(customer);
                      setSelectedWeek(weekStartDate);
                      setExpandedSessionId(null);
                      setViewDialogOpen(true);
                    }}
                  >
                    <FileText className="size-4 mr-2" />
                    Xem phiếu
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          );
        })}
        {customers
          .map((customer) => ({ customer, debt: getDebtByFilter(customer) }))
          .filter(({ debt }) => debt.hasRows).length === 0 && (
          <TableRow>
            <TableCell colSpan={showReceived ? 6 : 5} className="py-8 text-center text-slate-500">
              Không có dữ liệu theo bộ lọc hiện tại
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="app-page-title mb-2">Công nợ Đại lý</h1>
            <p className="app-page-subtitle">Theo dõi và quản lý công nợ của Đại lý</p>
          </div>
          <Button className="bg-blue-600 hover:bg-blue-700">
            <Download className="size-4 mr-2" />
            Xuất báo cáo
          </Button>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-4">
        <div className="space-y-2">
          <Label className="text-sm font-medium text-slate-700">Tuần làm việc</Label>
          <div className="flex gap-2">
            <DatePickerInput
              value={weekStartDate}
              onChange={handleWeekStartChange}
              className="w-40"
              placeholder="Ngày bắt đầu"
            />
            <span className="flex items-center text-slate-500">-</span>
            <DatePickerInput
              value={weekEndDate}
              onChange={handleWeekEndChange}
              className="w-40"
              placeholder="Ngày kết thúc"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-medium text-slate-700">Đài</Label>
          <Select value={filterProvince} onValueChange={setFilterProvince}>
            <SelectTrigger className="w-64">
              <SelectValue placeholder="Đài" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả đài</SelectItem>
              {mockProvinces.map((province) => (
                <SelectItem key={province.id} value={province.id}>
                  {province.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs defaultValue="wholesale" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="wholesale">Khách hàng Sỉ</TabsTrigger>
          <TabsTrigger value="retail">Khách hàng Lẻ</TabsTrigger>
        </TabsList>

        <TabsContent value="wholesale" className="mt-6">
          <Card className="app-surface p-6">
            {renderDebtTable(wholesaleCustomers)}
          </Card>
        </TabsContent>

        <TabsContent value="retail" className="mt-6">
          <Card className="app-surface p-6">
            {renderDebtTable(retailCustomers, false)}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog xem phiếu */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Phiếu tính tiền</DialogTitle>
          </DialogHeader>

          {selectedCustomer && (
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">Chọn tuần</label>
              <Select value={selectedWeek} onValueChange={(value) => { setSelectedWeek(value); setExpandedSessionId(null); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn tuần" />
                </SelectTrigger>
                <SelectContent>
                  {weekSelectOptions.map((week) => (
                    <SelectItem key={week.value} value={week.value}>
                      {week.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {selectedCustomer && selectedWeek && (() => {
            const slip = mockPaymentSlips.find(
              (s) => s.customerId === selectedCustomer.id && s.weekStartDate === selectedWeek
            );
            const effectiveWeekStart = selectedWeek;
            const effectiveWeekEnd = slip?.weekEndDate ?? (weekEndDate || selectedWeek);

            const rate = mockExchangeRates
              .slice()
              .sort((a, b) => b.startDate.localeCompare(a.startDate))
              .find((r) => r.startDate <= effectiveWeekStart && (!r.endDate || r.endDate >= effectiveWeekEnd))?.rate ?? 1400;

            const { giaoRows, nhanRows } = buildSlipRows(
              selectedCustomer,
              effectiveWeekStart,
              effectiveWeekEnd,
              rate,
              agentConfigMap,
              filterProvince
            );
            const sessionRanges = buildSessionRanges(selectedCustomer, effectiveWeekStart, effectiveWeekEnd);

            return (
              <div>
                <div className="mb-4 pb-3 border-b">
                  <p className="text-sm text-slate-600">
                    Khách hàng: <span className="font-semibold text-slate-900">{selectedCustomer.name}</span>
                  </p>
                </div>
                <div className="flex flex-col gap-4">
                  {sessionRanges.map((session) => {
                    const sessionGiaoRows = giaoRows.filter((row) => session.dateSet.has(row.date));
                    const sessionNhanRows = nhanRows.filter((row) => session.dateSet.has(row.date));
                    const tongGiao = sessionGiaoRows.reduce((s, r) => s + r.thanhTien, 0);
                    const tongNhan = sessionNhanRows.reduce((s, r) => s + r.thanhTien, 0);
                    const diff = tongGiao - tongNhan;
                    const expanded = expandedSessionId === session.id;

                    return (
                      <div key={session.id} className="app-surface p-4">
                        <div className="flex items-center justify-between gap-4">
                          <p className="text-sm font-semibold text-slate-700">{session.label}</p>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setExpandedSessionId((prev) => (prev === session.id ? null : session.id))}
                          >
                            {expanded ? "Ẩn" : "Xem"}
                          </Button>
                        </div>

                        {expanded && (
                          <div className="mt-4 flex flex-col gap-6">
                            <div>
                              <p className="text-sm font-semibold text-slate-700 mb-2">Đại lý Giao</p>
                              <SlipTable title="Tổng giao" rows={sessionGiaoRows} />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-slate-700 mb-2">Đại lý Nhận</p>
                              <SlipTable title="Tổng nhận" rows={sessionNhanRows} />
                            </div>
                            {selectedCustomer.type === "wholesale" && (
                              <div
                                className={`flex items-center justify-between px-4 py-3 rounded-lg border font-semibold text-sm ${
                                  diff > 0
                                    ? "app-balance-positive"
                                    : diff < 0
                                    ? "app-balance-negative"
                                    : "app-balance-neutral"
                                }`}
                              >
                                <span>{diff > 0 ? "Đại lý dư" : diff < 0 ? "Đại lý bù" : "Huề"}</span>
                                <span>{Math.abs(diff).toLocaleString("vi-VN")}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      <Dialog open={isAdjustDialogOpen} onOpenChange={setIsAdjustDialogOpen}>
        <DialogContent className="max-w-3xl px-8">
          <DialogHeader>
            <DialogTitle>Điều tiết giá Đại lý</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-6 mt-2">
            <div className="space-y-2">
              <Label>Khách hàng</Label>
              <div className="h-10 px-4 rounded-md border border-slate-200 bg-slate-50 flex items-center text-slate-700">
                {adjustCustomer?.name ?? "-"}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Ngày bắt đầu</Label>
              <DatePickerInput value={adjustStartDate} onChange={handleAdjustStartDateChange} />
            </div>
          </div>

          <Card className="app-surface p-5 mt-4">
            <Table className="app-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Đài</TableHead>
                  <TableHead className="text-right">Giá hiện tại</TableHead>
                  <TableHead className="text-right">Giá mới</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {adjustRows.map((row, index) => {
                  const isSamePrice = Number(row.newPrice || 0) === row.currentPrice;
                  return (
                    <TableRow key={`${row.provinceId}-${index}`}>
                      <TableCell>{mockProvinces.find((p) => p.id === row.provinceId)?.name ?? row.provinceId}</TableCell>
                      <TableCell className="text-right">{row.currentPrice.toLocaleString("vi-VN")}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-col items-end gap-1">
                          <Input
                            type="number"
                            min={0}
                            value={row.newPrice}
                            onChange={(e) =>
                              setAdjustRows((prev) =>
                                prev.map((item, itemIdx) =>
                                  itemIdx === index ? { ...item, newPrice: e.target.value } : item
                                )
                              )
                            }
                            className="w-32 text-right"
                          />
                          {isSamePrice && (
                            <span className="text-xs text-amber-600">Giá mới đang trùng giá hiện tại</span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {adjustRows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="py-6 text-center text-slate-500">
                      Không có đài giao dịch để điều tiết.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>

          <div className="flex justify-between items-center mt-4">
            <p className="text-xs text-slate-500">
              Chỉ các dòng có Giá mới khác Giá hiện tại mới được lưu.
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setIsAdjustDialogOpen(false)}>Hủy</Button>
              <Button
                className="bg-[var(--brand-moss)] hover:bg-[var(--brand-olive)]"
                onClick={handleSaveAdjustments}
                disabled={!adjustCustomer || !adjustStartDate || adjustRows.length === 0}
              >
                Áp dụng điều tiết
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
