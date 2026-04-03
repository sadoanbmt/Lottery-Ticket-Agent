import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { DatePickerInput } from "../components/ui/date-picker-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { mockCustomers, mockProvinces } from "../data/mockData";
import { getAgentAdjustedPrice } from "../data/priceAdjustments";
import { getAgentAdjustedQuantity } from "../data/ticketAdjustments";

interface DraftRow {
  id: string;
  day: string;
  date: string;
  slThuc: number;
  dai: string;
  gia: number;
  e: number;
}

interface SessionDraft {
  id: string;
  label: string;
  giaoRows: DraftRow[];
  nhanRows: DraftRow[];
}

interface AgentPriceRow {
  provinceId: string;
  price: string;
  quantity?: string;
}

interface StoredAgentConfig {
  importRows: AgentPriceRow[];
  exportRows: AgentPriceRow[];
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

function formatDateForInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const createEmptyRow = (): DraftRow => ({
  id: crypto.randomUUID(),
  day: "",
  date: "",
  slThuc: 0,
  dai: "",
  gia: 0,
  e: 0,
});

const createEmptySession = (index: number): SessionDraft => ({
  id: crypto.randomUUID(),
  label: `Cử ${index}`,
  giaoRows: [createEmptyRow()],
  nhanRows: [createEmptyRow()],
});

const resolveSessionCount = (agent: any) => {
  const sessions = agent?._sessions;
  if (Array.isArray(sessions) && sessions.length > 0) {
    return sessions.length;
  }
  return 1;
};

const computeAmount = (row: DraftRow) => Math.max(0, row.slThuc - row.e) * row.gia;

function EditableSlipTable({
  title,
  rows,
  onAddRow,
  onRemoveRow,
  onUpdateRow,
}: {
  title: string;
  rows: DraftRow[];
  onAddRow: () => void;
  onRemoveRow: (rowId: string) => void;
  onUpdateRow: (rowId: string, field: keyof DraftRow, value: string) => void;
}) {
  const total = rows.reduce((sum, row) => sum + computeAmount(row), 0);

  return (
    <div className="app-surface p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-700">{title}</p>
        <Button type="button" variant="outline" size="sm" onClick={onAddRow}>
          <Plus className="size-4 mr-1" />
          Thêm dòng
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="app-slip-table w-full min-w-[860px] border-collapse border">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2 py-2 text-center">Thứ</th>
              <th className="border border-slate-300 px-2 py-2 text-center">Ngày</th>
              <th className="border border-slate-300 px-2 py-2 text-center">SL thực</th>
              <th className="border border-slate-300 px-2 py-2 text-center">Đài</th>
              <th className="border border-slate-300 px-2 py-2 text-center">Giá</th>
              <th className="border border-slate-300 px-2 py-2 text-center">Ế</th>
              <th className="border border-slate-300 px-2 py-2 text-center">Thành tiền</th>
              <th className="border border-slate-300 px-2 py-2 text-center w-12">Xóa</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="border border-slate-300 p-1">
                  <Input
                    value={row.day}
                    onChange={(e) => onUpdateRow(row.id, "day", e.target.value)}
                    className="h-8 text-center"
                    placeholder="T2"
                  />
                </td>
                <td className="border border-slate-300 p-1">
                  <Input
                    type="date"
                    value={row.date}
                    onChange={(e) => onUpdateRow(row.id, "date", e.target.value)}
                    className="h-8 text-center"
                  />
                </td>
                <td className="border border-slate-300 p-1">
                  <Input
                    type="number"
                    min={0}
                    value={row.slThuc}
                    onChange={(e) => onUpdateRow(row.id, "slThuc", e.target.value)}
                    className="h-8 text-center"
                  />
                </td>
                <td className="border border-slate-300 p-1">
                  <Input
                    value={row.dai}
                    onChange={(e) => onUpdateRow(row.id, "dai", e.target.value)}
                    className="h-8 text-center"
                    placeholder="TP"
                  />
                </td>
                <td className="border border-slate-300 p-1">
                  <Input
                    type="number"
                    min={0}
                    value={row.gia}
                    onChange={(e) => onUpdateRow(row.id, "gia", e.target.value)}
                    className="h-8 text-center"
                  />
                </td>
                <td className="border border-slate-300 p-1">
                  <Input
                    type="number"
                    min={0}
                    value={row.e}
                    onChange={(e) => onUpdateRow(row.id, "e", e.target.value)}
                    className="h-8 text-center"
                  />
                </td>
                <td className="border border-slate-300 px-2 py-1 text-center font-medium text-slate-700">
                  {computeAmount(row).toLocaleString("vi-VN")}
                </td>
                <td className="border border-slate-300 px-1 py-1 text-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                    onClick={() => onRemoveRow(row.id)}
                    disabled={rows.length === 1}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-100 font-semibold">
              <td colSpan={6} className="border border-slate-300 px-2 py-2 text-center">
                {title}
              </td>
              <td className="border border-slate-300 px-2 py-2 text-center">
                {total.toLocaleString("vi-VN")}
              </td>
              <td className="border border-slate-300" />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

export function DraftPaymentSlips() {
  const [selectedAgentId, setSelectedAgentId] = useState<string>("");
  const [filterProvince, setFilterProvince] = useState<string>("all");
  const [weekStartDate, setWeekStartDate] = useState<string>("");
  const [weekEndDate, setWeekEndDate] = useState<string>("");
  const [sessionDrafts, setSessionDrafts] = useState<SessionDraft[]>([]);
  const [agentConfigMap] = useState<Record<string, StoredAgentConfig>>(() => loadAgentConfigMap());

  const agents = useMemo(() => mockCustomers.filter((c) => c.type === "retail" || c.type === "wholesale"), []);
  const selectedProvince = useMemo(
    () => mockProvinces.find((province) => province.id === filterProvince) ?? null,
    [filterProvince]
  );

  useEffect(() => {
    const now = new Date();
    const weekStart = new Date(now);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    setWeekStartDate(formatDateForInput(weekStart));
    setWeekEndDate(formatDateForInput(weekEnd));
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

  const matchesDraftFilters = (row: DraftRow) => {
    let matchesProvince = true;
    if (filterProvince !== "all" && selectedProvince) {
      const normalizedDai = row.dai.trim().toLowerCase();
      const provinceCode = selectedProvince.code.trim().toLowerCase();
      const provinceName = selectedProvince.name.trim().toLowerCase();
      matchesProvince = normalizedDai === provinceCode || normalizedDai === provinceName;
    }

    let matchesDate = true;
    if (row.date) {
      if (weekStartDate && weekEndDate) {
        const rowDate = new Date(row.date);
        const start = new Date(weekStartDate);
        const end = new Date(weekEndDate);
        matchesDate = rowDate >= start && rowDate <= end;
      } else if (weekStartDate) {
        matchesDate = new Date(row.date) >= new Date(weekStartDate);
      } else if (weekEndDate) {
        matchesDate = new Date(row.date) <= new Date(weekEndDate);
      }
    }

    return matchesProvince && matchesDate;
  };

  const handleSelectAgent = (agentId: string) => {
    setSelectedAgentId(agentId);
    const agent = agents.find((a) => a.id === agentId) as any;
    const count = resolveSessionCount(agent);
    const next = Array.from({ length: count }, (_, idx) => createEmptySession(idx + 1));
    setSessionDrafts(next);
  };

  const updateRows = (
    sessionId: string,
    tableType: "giaoRows" | "nhanRows",
    updater: (rows: DraftRow[]) => DraftRow[]
  ) => {
    setSessionDrafts((prev) =>
      prev.map((session) =>
        session.id === sessionId
          ? { ...session, [tableType]: updater(session[tableType]) }
          : session
      )
    );
  };

  const handleUpdateRow = (
    sessionId: string,
    tableType: "giaoRows" | "nhanRows",
    rowId: string,
    field: keyof DraftRow,
    value: string
  ) => {
    updateRows(sessionId, tableType, (rows) =>
      rows.map((row) => {
        if (row.id !== rowId) return row;
        const numericFields: Array<keyof DraftRow> = ["slThuc", "gia", "e"];
        if (numericFields.includes(field)) {
          return { ...row, [field]: Number(value) || 0 };
        }

        const updatedRow = { ...row, [field]: value };

        if (!selectedAgentId) return updatedRow;

        const daiValue = (field === "dai" ? value : updatedRow.dai).trim().toLowerCase();
        const rowDate = field === "date" ? value : updatedRow.date;
        if (!daiValue || !rowDate) return updatedRow;

        const province = mockProvinces.find(
          (item) => item.code.trim().toLowerCase() === daiValue || item.name.trim().toLowerCase() === daiValue
        );
        if (!province) return updatedRow;

        const agent = agents.find((item) => item.id === selectedAgentId) as any;
        const savedConfig = agentConfigMap[selectedAgentId];
        const exportRows: AgentPriceRow[] = savedConfig?.exportRows ?? agent?._exportRows ?? [];
        const importRows: AgentPriceRow[] = savedConfig?.importRows ?? agent?._importRows ?? [];

        const flow = tableType === "giaoRows" ? "giao" : "nhan";
        const fallbackPrice =
          flow === "giao"
            ? Number(exportRows.find((item) => item.provinceId === province.id)?.price) || 0
            : Number(importRows.find((item) => item.provinceId === province.id)?.price) || 0;
        const fallbackQuantity =
          flow === "giao"
            ? Number(exportRows.find((item) => item.provinceId === province.id)?.quantity) || 0
            : Number(importRows.find((item) => item.provinceId === province.id)?.quantity) || 0;

        const adjustedPrice = getAgentAdjustedPrice(selectedAgentId, province.id, flow, rowDate, fallbackPrice);
        const adjustedQuantity = getAgentAdjustedQuantity(
          selectedAgentId,
          province.id,
          flow,
          rowDate,
          fallbackQuantity
        );

        return {
          ...updatedRow,
          gia: adjustedPrice,
          slThuc: adjustedQuantity,
          dai: province.code,
        };
      })
    );
  };

  const handleAddRow = (sessionId: string, tableType: "giaoRows" | "nhanRows") => {
    updateRows(sessionId, tableType, (rows) => [...rows, createEmptyRow()]);
  };

  const handleRemoveRow = (sessionId: string, tableType: "giaoRows" | "nhanRows", rowId: string) => {
    updateRows(sessionId, tableType, (rows) => {
      if (rows.length === 1) return rows;
      return rows.filter((row) => row.id !== rowId);
    });
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="app-page-title mb-2">Phiếu tính tiền nháp</h1>
        <p className="app-page-subtitle">Chọn đại lý và nhập dữ liệu nháp theo từng cử.</p>
      </div>

      <Card className="app-surface p-6 mb-6">
        <div className="max-w-md">
          <p className="text-sm font-medium text-slate-700 mb-2">Chọn Đại lý</p>
          <Select value={selectedAgentId} onValueChange={handleSelectAgent}>
            <SelectTrigger>
              <SelectValue placeholder="Chọn đại lý" />
            </SelectTrigger>
            <SelectContent>
              {agents.map((agent) => (
                <SelectItem key={agent.id} value={agent.id}>
                  {agent.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      <Card className="app-surface p-6 mb-6">
        <div className="flex flex-wrap gap-4">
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
      </Card>

      {selectedAgentId ? (
        <div className="space-y-6">
          {sessionDrafts.map((session) => {
            const filteredGiaoRows = session.giaoRows.filter(matchesDraftFilters);
            const filteredNhanRows = session.nhanRows.filter(matchesDraftFilters);
            const totalGiao = filteredGiaoRows.reduce((sum, row) => sum + computeAmount(row), 0);
            const totalNhan = filteredNhanRows.reduce((sum, row) => sum + computeAmount(row), 0);
            const diff = totalGiao - totalNhan;

            return (
              <Card key={session.id} className="app-surface p-6">
                <p className="text-base font-semibold text-slate-800 mb-4">{session.label}</p>
                <div className="space-y-4">
                  <EditableSlipTable
                    title="Tổng Giao"
                    rows={filteredGiaoRows}
                    onAddRow={() => handleAddRow(session.id, "giaoRows")}
                    onRemoveRow={(rowId) => handleRemoveRow(session.id, "giaoRows", rowId)}
                    onUpdateRow={(rowId, field, value) =>
                      handleUpdateRow(session.id, "giaoRows", rowId, field, value)
                    }
                  />

                  <EditableSlipTable
                    title="Tổng Nhận"
                    rows={filteredNhanRows}
                    onAddRow={() => handleAddRow(session.id, "nhanRows")}
                    onRemoveRow={(rowId) => handleRemoveRow(session.id, "nhanRows", rowId)}
                    onUpdateRow={(rowId, field, value) =>
                      handleUpdateRow(session.id, "nhanRows", rowId, field, value)
                    }
                  />

                  <div
                    className={`flex items-center justify-between px-4 py-3 rounded-lg border font-semibold text-sm ${
                      diff > 0
                        ? "app-balance-positive"
                        : diff < 0
                        ? "app-balance-negative"
                        : "app-balance-neutral"
                    }`}
                  >
                    <span>{diff > 0 ? "Đại lý Dư" : diff < 0 ? "Đại lý Bù" : "Huề"}</span>
                    <span>{Math.abs(diff).toLocaleString("vi-VN")}</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="app-surface p-8 text-center text-slate-500">Vui lòng chọn đại lý để bắt đầu.</Card>
      )}
    </div>
  );
}
