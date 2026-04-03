import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Edit, Trash2, X, SlidersHorizontal } from "lucide-react";
import { Checkbox } from "../components/ui/checkbox";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Card } from "../components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { mockCustomers, mockProvinces } from "../data/mockData";
import { Customer, CustomerType } from "../types";
import { DatePickerInput } from "../components/ui/date-picker-input";
import {
  getAgentAdjustedPrice,
  getProvincesInWeekWindow,
  saveAgentPriceAdjustments,
} from "../data/priceAdjustments";
import { getAgentAdjustedQuantity, saveAgentTicketAdjustments } from "../data/ticketAdjustments";

const DAY_LABELS: Record<number, string> = { 1: "T2", 2: "T3", 3: "T4", 4: "T5", 5: "T6", 6: "T7", 0: "CN" };
const DAY_SORT_ORDER = [1, 2, 3, 4, 5, 6, 0];

interface Session {
  id: string;
  days: number[];
}

interface AgentTableRow {
  id: string;
  provinceId: string;
  quantity: string;
  price: string;
}

interface AgentFormData {
  name: string;
  type: CustomerType;
  importRows: AgentTableRow[];
  exportRows: AgentTableRow[];
  sessions: Session[];
}

interface AgentAdjustRow {
  flow: "giao" | "nhan";
  provinceId: string;
  currentPrice: number;
  newPrice: string;
  currentQuantity: number;
  newQuantity: string;
}

interface StoredAgentConfig {
  importRows: AgentTableRow[];
  exportRows: AgentTableRow[];
}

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

const AGENT_CONFIG_STORAGE_KEY = "lottery.agent-configs";

const makeEmptyRow = (): AgentTableRow => ({
  id: crypto.randomUUID(),
  provinceId: "",
  quantity: "",
  price: "",
});

const makeEmptyForm = (type: CustomerType): AgentFormData => ({
  name: "",
  type,
  importRows: [makeEmptyRow()],
  exportRows: [makeEmptyRow()],
  sessions: [],
});

function loadAgentConfigMap(): Record<string, StoredAgentConfig> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(AGENT_CONFIG_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveAgentConfig(customerId: string, config: StoredAgentConfig) {
  if (typeof window === "undefined") return;
  const current = loadAgentConfigMap();
  current[customerId] = config;
  window.localStorage.setItem(AGENT_CONFIG_STORAGE_KEY, JSON.stringify(current));
}

export function AgentManagement() {
  const [agents, setAgents] = useState<Customer[]>(() => {
    const saved = loadAgentConfigMap();
    return mockCustomers.map((agent) => ({
      ...agent,
      _importRows: saved[agent.id]?.importRows ?? (agent as any)._importRows,
      _exportRows: saved[agent.id]?.exportRows ?? (agent as any)._exportRows,
    })) as Customer[];
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<AgentFormData>(() => makeEmptyForm("retail"));
  const [isAdjustDialogOpen, setIsAdjustDialogOpen] = useState(false);
  const [adjustAgentId, setAdjustAgentId] = useState<string>("");
  const [adjustStartDate, setAdjustStartDate] = useState<string>("");
  const [adjustRows, setAdjustRows] = useState<AgentAdjustRow[]>([]);
  const [sessionStartDay, setSessionStartDay] = useState<number | null>(null);
  const todayStr = formatDateForInput(new Date());

  const buildAdjustRows = (agentId: string, startDate: string): AgentAdjustRow[] => {
    if (!agentId || !startDate) return [];
    const agent = agents.find((item) => item.id === agentId);
    if (!agent) return [];

    const importRows: AgentTableRow[] = (agent as any)._importRows ?? [];
    const exportRows: AgentTableRow[] = (agent as any)._exportRows ?? [];

    const importProvinceIds = getProvincesInWeekWindow(
      startDate,
      importRows.map((row) => row.provinceId)
    );
    const exportProvinceIds = getProvincesInWeekWindow(
      startDate,
      exportRows.map((row) => row.provinceId)
    );

    const result: AgentAdjustRow[] = [];

    importProvinceIds.forEach((provinceId) => {
      const fallbackQuantity = Number(importRows.find((row) => row.provinceId === provinceId)?.quantity) || 0;
      const fallback = Number(importRows.find((row) => row.provinceId === provinceId)?.price) || 0;
      const currentPrice = getAgentAdjustedPrice(agentId, provinceId, "nhan", startDate, fallback);
      const currentQuantity = getAgentAdjustedQuantity(agentId, provinceId, "nhan", startDate, fallbackQuantity);
      result.push({
        flow: "nhan",
        provinceId,
        currentPrice,
        newPrice: currentPrice.toString(),
        currentQuantity,
        newQuantity: currentQuantity.toString(),
      });
    });

    exportProvinceIds.forEach((provinceId) => {
      const fallbackQuantity = Number(exportRows.find((row) => row.provinceId === provinceId)?.quantity) || 0;
      const fallback = Number(exportRows.find((row) => row.provinceId === provinceId)?.price) || 0;
      const currentPrice = getAgentAdjustedPrice(agentId, provinceId, "giao", startDate, fallback);
      const currentQuantity = getAgentAdjustedQuantity(agentId, provinceId, "giao", startDate, fallbackQuantity);
      result.push({
        flow: "giao",
        provinceId,
        currentPrice,
        newPrice: currentPrice.toString(),
        currentQuantity,
        newQuantity: currentQuantity.toString(),
      });
    });

    return result;
  };

  const openAdjustDialog = () => {
    const firstAgentId = agents[0]?.id ?? "";
    setAdjustAgentId(firstAgentId);
    setAdjustStartDate("");
    setAdjustRows([]);
    setIsAdjustDialogOpen(true);
  };

  const handleAdjustAgentChange = (agentId: string) => {
    setAdjustAgentId(agentId);
    setAdjustRows(buildAdjustRows(agentId, adjustStartDate));
  };

  const handleAdjustStartDateChange = (date: string) => {
    setAdjustStartDate(date);
    setAdjustRows(buildAdjustRows(adjustAgentId, date));
  };

  const handleSaveAdjustments = () => {
    if (!adjustAgentId || !adjustStartDate || adjustRows.length === 0) return;

    const changedPriceRows = adjustRows.filter((row) => Number(row.newPrice) > 0 && Number(row.newPrice) !== row.currentPrice);
    const changedQuantityRows = adjustRows.filter((row) => Number(row.newQuantity) > 0 && Number(row.newQuantity) !== row.currentQuantity);
    const unchangedRows = adjustRows.filter(
      (row) =>
        Number(row.newPrice) === row.currentPrice &&
        Number(row.newQuantity) === row.currentQuantity
    );

    const changedNames = Array.from(
      new Set(
        [...changedPriceRows, ...changedQuantityRows]
          .map((row) => mockProvinces.find((p) => p.id === row.provinceId)?.name ?? row.provinceId)
      )
    )
      .join(", ");
    const unchangedNames = unchangedRows
      .map((row) => mockProvinces.find((p) => p.id === row.provinceId)?.name ?? row.provinceId)
      .join(", ");

    const confirmationMessage = [
      changedNames.length > 0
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
    if (changedPriceRows.length === 0 && changedQuantityRows.length === 0) return;

    saveAgentPriceAdjustments(
      changedPriceRows.map((row) => ({
          id: crypto.randomUUID(),
          customerId: adjustAgentId,
          provinceId: row.provinceId,
          flow: row.flow,
          startDate: adjustStartDate,
          endDate: addDays(adjustStartDate, 7),
          newPrice: Number(row.newPrice),
        }))
    );

    saveAgentTicketAdjustments(
      changedQuantityRows.map((row) => ({
        id: crypto.randomUUID(),
        customerId: adjustAgentId,
        provinceId: row.provinceId,
        flow: row.flow,
        startDate: adjustStartDate,
        endDate: addDays(adjustStartDate, 7),
        newQuantity: Number(row.newQuantity),
      }))
    );

    setIsAdjustDialogOpen(false);
  };

  const openAdd = () => {
    setEditingId(null);
    setFormData(makeEmptyForm("retail"));
    setIsDialogOpen(true);
  };

  const openEdit = (agent: Customer) => {
    const importRows = ((agent as any)._importRows ?? [makeEmptyRow()]) as AgentTableRow[];
    const exportRows = ((agent as any)._exportRows ?? [makeEmptyRow()]) as AgentTableRow[];

    const mappedImportRows = importRows.map((row) => {
      const fallbackPrice = Number(row.price) || 0;
      const fallbackQuantity = Number(row.quantity) || 0;
      const adjustedPrice = getAgentAdjustedPrice(agent.id, row.provinceId, "nhan", todayStr, fallbackPrice);
      const adjustedQuantity = getAgentAdjustedQuantity(agent.id, row.provinceId, "nhan", todayStr, fallbackQuantity);
      return {
        ...row,
        price: adjustedPrice > 0 ? adjustedPrice.toString() : row.price,
        quantity: adjustedQuantity > 0 ? adjustedQuantity.toString() : row.quantity,
      };
    });

    const mappedExportRows = exportRows.map((row) => {
      const fallbackPrice = Number(row.price) || 0;
      const fallbackQuantity = Number(row.quantity) || 0;
      const adjustedPrice = getAgentAdjustedPrice(agent.id, row.provinceId, "giao", todayStr, fallbackPrice);
      const adjustedQuantity = getAgentAdjustedQuantity(agent.id, row.provinceId, "giao", todayStr, fallbackQuantity);
      return {
        ...row,
        price: adjustedPrice > 0 ? adjustedPrice.toString() : row.price,
        quantity: adjustedQuantity > 0 ? adjustedQuantity.toString() : row.quantity,
      };
    });

    setEditingId(agent.id);
    setFormData({
      name: agent.name,
      type: agent.type,
      importRows: mappedImportRows,
      exportRows: mappedExportRows,
      sessions: (agent as any)._sessions ?? [],
    });
    setIsDialogOpen(true);
  };

  const handleClose = () => {
    setIsDialogOpen(false);
    setEditingId(null);
  };

  const handleTypeChange = (type: CustomerType) => {
    setFormData((prev) => ({ ...prev, type }));
  };

  const addSession = () => {
    setFormData((prev) => ({
      ...prev,
      sessions: [...prev.sessions, { id: crypto.randomUUID(), days: [] }],
    }));
  };

  const removeSession = (sessionId: string) => {
    setFormData((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== sessionId),
    }));
  };

  const toggleDay = (sessionId: string, day: number) => {
    setFormData((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              days: s.days.includes(day)
                ? s.days.filter((d) => d !== day)
                : [...s.days, day],
            }
          : s
      ),
    }));
  };

  const handleSave = () => {
    if (!formData.name.trim()) return;
    if (editingId) {
      saveAgentConfig(editingId, {
        importRows: formData.importRows,
        exportRows: formData.exportRows,
      });
      setAgents((prev) =>
        prev.map((a) =>
          a.id === editingId
            ? ({ ...a, name: formData.name.trim(), type: formData.type, _importRows: formData.importRows, _exportRows: formData.exportRows, _sessions: formData.sessions } as any)
            : a
        )
      );
    } else {
      const newAgentId = crypto.randomUUID();
      saveAgentConfig(newAgentId, {
        importRows: formData.importRows,
        exportRows: formData.exportRows,
      });
      const newAgent = {
        id: newAgentId,
        code: "",
        name: formData.name.trim(),
        type: formData.type,
        createdAt: new Date().toISOString().split("T")[0],
        _importRows: formData.importRows,
        _exportRows: formData.exportRows,
        _sessions: formData.sessions,
      } as any;
      setAgents((prev) => [...prev, newAgent]);
    }
    handleClose();
  };

  const handleDelete = (id: string) => {
    setAgents((prev) => prev.filter((a) => a.id !== id));
  };

  // --- Helpers cho bảng rows ---
  const updateRow = (
    tableKey: "importRows" | "exportRows",
    id: string,
    field: keyof AgentTableRow,
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      [tableKey]: prev[tableKey].map((r) =>
        r.id === id ? { ...r, [field]: value } : r
      ),
    }));
  };

  const addRow = (tableKey: "importRows" | "exportRows") => {
    setFormData((prev) => ({
      ...prev,
      [tableKey]: [...prev[tableKey], makeEmptyRow()],
    }));
  };

  const removeRow = (tableKey: "importRows" | "exportRows", id: string) => {
    setFormData((prev) => ({
      ...prev,
      [tableKey]: prev[tableKey].length > 1
        ? prev[tableKey].filter((r) => r.id !== id)
        : prev[tableKey],
    }));
  };

  // Merge thứ từ bảng Giao + Nhận thành tập thứ khả dụng
  const mergedSessionDays = useMemo(() => {
    const daySet = new Set<number>();
    const collectDays = (rows: AgentTableRow[]) => {
      rows.forEach((row) => {
        const province = mockProvinces.find((p) => p.id === row.provinceId);
        province?.dayOfWeek?.forEach((day) => daySet.add(day));
      });
    };

    collectDays(formData.exportRows);
    if (formData.type === "wholesale") {
      collectDays(formData.importRows);
    }

    return DAY_SORT_ORDER.filter((day) => daySet.has(day));
  }, [formData.importRows, formData.exportRows, formData.type]);

  // Giữ ngày bắt đầu hợp lệ theo tập thứ hiện tại
  useEffect(() => {
    if (mergedSessionDays.length === 0) {
      setSessionStartDay(null);
      return;
    }

    setSessionStartDay((prev) => (prev !== null && mergedSessionDays.includes(prev) ? prev : mergedSessionDays[0]));
  }, [mergedSessionDays]);

  // Sắp thứ trong cử theo ngày bắt đầu được chọn
  const availableSessionDays = useMemo(() => {
    if (mergedSessionDays.length === 0) return [];
    if (sessionStartDay === null) return mergedSessionDays;

    const startIndex = mergedSessionDays.indexOf(sessionStartDay);
    if (startIndex < 0) return mergedSessionDays;

    return [
      ...mergedSessionDays.slice(startIndex),
      ...mergedSessionDays.slice(0, startIndex),
    ];
  }, [mergedSessionDays, sessionStartDay]);

  const filtered = useMemo(
    () =>
      agents.filter(
        (a) =>
          a.name.toLowerCase().includes(searchTerm.toLowerCase())
      ),
    [agents, searchTerm]
  );

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="app-page-title mb-2">Quản lý Đại lý</h1>
            <p className="app-page-subtitle">Danh sách Khách hàng Sỉ và Khách hàng Lẻ</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={openAdjustDialog}>
              <SlidersHorizontal className="size-4 mr-2" />
              Điều tiết giá
            </Button>
            <Button className="bg-[var(--brand-moss)] hover:bg-[var(--brand-olive)]" onClick={openAdd}>
              <Plus className="size-4 mr-2" />
              Thêm đại lý
            </Button>
          </div>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
          <Input
            placeholder="Tìm kiếm theo tên..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Table */}
      <Card className="app-surface p-6">
        <Table className="app-table">
          <TableHeader>
            <TableRow>
              <TableHead>Tên đại lý</TableHead>
              <TableHead className="text-center">Loại</TableHead>
              <TableHead className="text-center">Cử thanh toán/tuần</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((agent) => {
              const sessions: Session[] = (agent as any)._sessions ?? [];
              return (
                <TableRow key={agent.id}>
                  <TableCell>{agent.name}</TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant="outline"
                      className={
                        agent.type === "wholesale"
                          ? "border-[var(--brand-olive)]/50 text-[var(--brand-moss)] bg-[var(--brand-cream)]"
                          : "border-[var(--brand-gold)]/50 text-[var(--brand-gold)] bg-[var(--brand-cream)]"
                      }
                    >
                      {agent.type === "wholesale" ? "Sỉ" : "Lẻ"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    {sessions.length > 0 ? (
                      <Badge variant="secondary">{sessions.length} cử</Badge>
                    ) : (
                      <span className="text-slate-400 app-text-sm">Chưa thiết lập</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(agent)}>
                        <Edit className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700"
                        onClick={() => handleDelete(agent.id)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-12 text-slate-500">
                  Không tìm thấy đại lý nào
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => { if (!open) handleClose(); }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Chỉnh sửa đại lý" : "Thêm đại lý mới"}
            </DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4 mt-4">
            {/* Loại đại lý */}
            <div className="space-y-2">
              <Label>Loại đại lý *</Label>
              <Select value={formData.type} onValueChange={(v) => handleTypeChange(v as CustomerType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="wholesale">Sỉ</SelectItem>
                  <SelectItem value="retail">Lẻ</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Tên đại lý */}
            <div className="space-y-2">
              <Label>Tên đại lý *</Label>
              <Input
                placeholder="Nguyễn Văn A"
                value={formData.name}
                onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
          </div>

          {/* Bảng Giao */}
          <AgentTable
            title="Giao"
            rows={formData.exportRows}
            onAdd={() => addRow("exportRows")}
            onRemove={(id) => removeRow("exportRows", id)}
            onUpdate={(id, field, value) => updateRow("exportRows", id, field, value)}
          />

          {/* Bảng Nhận (chỉ Sỉ) */}
          {formData.type === "wholesale" && (
            <AgentTable
              title="Nhận"
              rows={formData.importRows}
              onAdd={() => addRow("importRows")}
              onRemove={(id) => removeRow("importRows", id)}
              onUpdate={(id, field, value) => updateRow("importRows", id, field, value)}
            />
          )}

          {/* Cử thanh toán trong tuần */}
          <div className="mt-4 border-t pt-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <Label className="app-section-title">Cử thanh toán trong tuần</Label>
                <p className="app-text-sm text-slate-500 mt-0.5">Mỗi cử là một lần thanh toán định kỳ, chọn ngày trong tuần</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={addSession}>
                <Plus className="size-4 mr-1" />
                Thêm cử
              </Button>
            </div>

            {mergedSessionDays.length > 0 && (
              <div className="mb-4 rounded-lg border bg-slate-50 px-3 py-3">
                <div className="flex items-center justify-between gap-3">
                  <Label className="app-text-sm text-slate-600">Ngày bắt đầu cử</Label>
                  <Select
                    value={sessionStartDay !== null ? String(sessionStartDay) : ""}
                    onValueChange={(value) => setSessionStartDay(Number(value))}
                  >
                    <SelectTrigger className="w-48 bg-white">
                      <SelectValue placeholder="Chọn ngày bắt đầu" />
                    </SelectTrigger>
                    <SelectContent>
                      {mergedSessionDays.map((day) => (
                        <SelectItem key={day} value={String(day)}>
                          {DAY_LABELS[day]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {formData.sessions.length === 0 ? (
              <div className="text-center py-6 text-slate-500 app-text-sm bg-slate-50 rounded-lg border border-dashed border-slate-200">
                Chưa có cử nào. Nhấn "Thêm cử" để thêm lịch thanh toán.
              </div>
            ) : (
              <div className="space-y-3">
                {formData.sessions.map((session, index) => (
                  <div key={session.id} className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg bg-slate-50">
                    <span className="app-text-sm font-medium text-slate-700 w-12 shrink-0">Cử {index + 1}</span>
                    <div className="flex items-center gap-2 flex-1 flex-wrap">
                      {(availableSessionDays.length > 0 ? availableSessionDays : DAY_SORT_ORDER).map((v) => {
                        const day = { value: v, label: DAY_LABELS[v] };
                        const checked = session.days.includes(day.value);
                        return (
                          <label
                            key={day.value}
                            className={`flex items-center gap-1 px-2 py-1 rounded cursor-pointer select-none app-text-xs border transition-colors ${
                              checked ? "bg-[var(--brand-cream)] border-[var(--brand-olive)] text-[var(--brand-moss)]" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                            }`}
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => toggleDay(session.id, day.value)}
                              className="size-3"
                            />
                            {day.label}
                          </label>
                        );
                      })}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:text-red-700 shrink-0"
                      onClick={() => removeSession(session.id)}
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={handleClose}>Hủy</Button>
            <Button
              className="bg-[var(--brand-moss)] hover:bg-[var(--brand-olive)]"
              onClick={handleSave}
              disabled={!formData.name.trim()}
            >
              {editingId ? "Lưu thay đổi" : "Thêm đại lý"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isAdjustDialogOpen} onOpenChange={setIsAdjustDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Điều tiết giá Đại lý</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4 mt-2">
            <div className="space-y-2">
              <Label>Khách hàng</Label>
              <Select value={adjustAgentId} onValueChange={handleAdjustAgentChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn khách hàng" />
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
            <div className="space-y-2">
              <Label>Ngày bắt đầu</Label>
              <DatePickerInput value={adjustStartDate} onChange={handleAdjustStartDateChange} />
            </div>
          </div>

          <Card className="app-surface p-4 mt-4">
            <Table className="app-table">
              <TableHeader>
                <TableRow>
                  <TableHead>Loại</TableHead>
                  <TableHead>Đài</TableHead>
                  <TableHead className="text-right">SL hiện tại</TableHead>
                  <TableHead className="text-right">SL mới</TableHead>
                  <TableHead className="text-right">Giá hiện tại</TableHead>
                  <TableHead className="text-right">Giá mới</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {adjustRows.map((row, index) => (
                  <TableRow key={`${row.flow}-${row.provinceId}-${index}`}>
                    <TableCell>{row.flow === "giao" ? "Giao" : "Nhận"}</TableCell>
                    <TableCell>{mockProvinces.find((p) => p.id === row.provinceId)?.name ?? row.provinceId}</TableCell>
                    <TableCell className="text-right">{row.currentQuantity.toLocaleString("vi-VN")}</TableCell>
                    <TableCell className="text-right">
                      <Input
                        type="number"
                        min={0}
                        value={row.newQuantity}
                        onChange={(e) =>
                          setAdjustRows((prev) =>
                            prev.map((item, itemIdx) =>
                              itemIdx === index ? { ...item, newQuantity: e.target.value } : item
                            )
                          )
                        }
                        className="w-32 ml-auto text-right"
                      />
                    </TableCell>
                    <TableCell className="text-right">{row.currentPrice.toLocaleString("vi-VN")}</TableCell>
                    <TableCell className="text-right">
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
                        className="w-32 ml-auto text-right"
                      />
                    </TableCell>
                  </TableRow>
                ))}
                {adjustRows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-6 text-center text-slate-500">
                      Chọn Khách hàng và Ngày bắt đầu để hiển thị danh sách đài giao/nhận trong tuần vé.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>

          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={() => setIsAdjustDialogOpen(false)}>Hủy</Button>
            <Button className="bg-[var(--brand-moss)] hover:bg-[var(--brand-olive)]" onClick={handleSaveAdjustments} disabled={!adjustAgentId || !adjustStartDate || adjustRows.length === 0}>
              Áp dụng điều tiết
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// --- Sub-component: bảng Nhập hoặc Xuất ---
interface AgentTableProps {
  title: string;
  rows: AgentTableRow[];
  onAdd: () => void;
  onRemove: (id: string) => void;
  onUpdate: (id: string, field: keyof AgentTableRow, value: string) => void;
}

function AgentTable({ title, rows, onAdd, onRemove, onUpdate }: AgentTableProps) {
  return (
    <div className="mt-4 border-t pt-4">
      <div className="flex items-center justify-between mb-2">
        <Label className="app-section-title">Bảng {title}</Label>
        <Button type="button" variant="outline" size="sm" onClick={onAdd}>
          <Plus className="size-4 mr-1" />
          Thêm đài
        </Button>
      </div>
      <Table className="app-table">
        <TableHeader>
          <TableRow>
            <TableHead>Đài</TableHead>
            <TableHead className="w-24 text-center">Thứ</TableHead>
            <TableHead className="w-28 text-right">Số lượng kho</TableHead>
            <TableHead className="w-28 text-right">Giá</TableHead>
            <TableHead className="w-10"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            const province = mockProvinces.find((p) => p.id === row.provinceId);
            const dayLabel = province?.dayOfWeek?.map((d) => DAY_LABELS[d]).join(", ") ?? "—";
            return (
              <TableRow key={row.id}>
                <TableCell className="p-2">
                  <Select
                    value={row.provinceId}
                    onValueChange={(v) => onUpdate(row.id, "provinceId", v)}
                  >
                    <SelectTrigger className="h-8">
                      <SelectValue placeholder="Chọn đài" />
                    </SelectTrigger>
                    <SelectContent>
                      {mockProvinces.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="p-2 text-center app-text-sm text-slate-600">{dayLabel}</TableCell>
                <TableCell className="p-2">
                  <Input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={row.quantity}
                    onChange={(e) => onUpdate(row.id, "quantity", e.target.value)}
                    className="h-8 text-right"
                  />
                </TableCell>
                <TableCell className="p-2">
                  <Input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={row.price}
                    onChange={(e) => onUpdate(row.id, "price", e.target.value)}
                    className="h-8 text-right"
                  />
                </TableCell>
                <TableCell className="p-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-700 h-8 w-8 p-0"
                    onClick={() => onRemove(row.id)}
                    disabled={rows.length === 1}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
