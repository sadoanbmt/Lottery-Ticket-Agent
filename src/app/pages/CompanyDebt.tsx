import { useEffect, useState, useMemo } from "react";
import { Download, Settings } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { DatePickerInput } from "../components/ui/date-picker-input";
import { Label } from "../components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { mockTicketInventory, mockCompanies, mockProvinces } from "../data/mockData";
import { calculateInventoryMetrics, getUnsoldByProvinceDate } from "../data/ledger";
import { getCompanyAdjustedPrice } from "../data/priceAdjustments";
import { getCompanyAdjustedQuantity } from "../data/ticketAdjustments";

interface PriceEntry {
  startDate: string;  // yyyy-mm-dd
  price: number;
}

interface DebtRow {
  id: string;
  companyId: string;
  companyCode: string;
  companyName: string;
  date: string;
  rawQuantity: number;      // Số lượng kho (quantityImport)
  exchangeRate: number;     // Giá trị chuyển đổi
  actualQuantity: number;   // Số lượng thực = rawQuantity × exchangeRate
  unsold: number;
  price: number;
  totalAmount: number;      // (actualQuantity − unsold) × price
}

function formatDateForInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// Lấy giá áp dụng tại ngày xổ từ lịch sử giá của công ty
function getPriceAt(entries: PriceEntry[], drawDate: string): number {
  // Lấy entry mới nhất có startDate <= drawDate
  const applicable = entries
    .filter((e) => e.startDate <= drawDate)
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  return applicable[0]?.price ?? 0;
}

// Giá mặc định ban đầu cho từng công ty
const DEFAULT_PRICES: Record<string, PriceEntry[]> = Object.fromEntries(
  mockCompanies.map((c) => [c.id, [{ startDate: "2026-01-01", price: 865 }]])
);

export function CompanyDebt() {
  const [selectedCompany, setSelectedCompany] = useState<string>("all");
  const [filterProvince, setFilterProvince] = useState<string>("all");
  const [weekStartDate, setWeekStartDate] = useState<string>("");
  const [weekEndDate, setWeekEndDate] = useState<string>("");
  // Lịch sử giá per company: companyId -> PriceEntry[]
  const [priceHistory, setPriceHistory] = useState<Record<string, PriceEntry[]>>(DEFAULT_PRICES);
  const [priceDialogOpen, setPriceDialogOpen] = useState(false);
  const [editingCompanyId, setEditingCompanyId] = useState<string | null>(null);
  const [newPriceForm, setNewPriceForm] = useState({ price: 0, startDate: "" });

  useEffect(() => {
    if (mockTicketInventory.length === 0) return;

    const latestDate = mockTicketInventory
      .map((item) => new Date(item.date))
      .sort((a, b) => b.getTime() - a.getTime())[0];

    if (!latestDate) return;

    const weekStart = new Date(latestDate);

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

  const openPriceDialog = (companyId: string) => {
    setEditingCompanyId(companyId);
    setNewPriceForm({ price: 0, startDate: "" });
    setPriceDialogOpen(true);
  };

  const handleSavePrice = () => {
    if (!editingCompanyId || !newPriceForm.startDate || newPriceForm.price <= 0) return;
    setPriceHistory((prev) => ({
      ...prev,
      [editingCompanyId]: [
        ...(prev[editingCompanyId] ?? []),
        { startDate: newPriceForm.startDate, price: newPriceForm.price },
      ],
    }));
    setPriceDialogOpen(false);
  };

  const rows = useMemo(() => {
    return mockTicketInventory
      .map((item) => {
        const company = mockCompanies.find((c) => c.provinceId === item.provinceId);
        if (!company) return null;
        if (selectedCompany !== "all" && company.id !== selectedCompany) return null;
        if (filterProvince !== "all" && item.provinceId !== filterProvince) return null;

        let matchesDate = true;
        if (weekStartDate && weekEndDate) {
          const itemDate = new Date(item.date);
          const start = new Date(weekStartDate);
          const end = new Date(weekEndDate);
          matchesDate = itemDate >= start && itemDate <= end;
        } else if (weekStartDate) {
          matchesDate = new Date(item.date) >= new Date(weekStartDate);
        } else if (weekEndDate) {
          matchesDate = new Date(item.date) <= new Date(weekEndDate);
        }

        if (!matchesDate) return null;

        const unsold = getUnsoldByProvinceDate(item.provinceId, item.date);
        const basePrice = getPriceAt(priceHistory[company.id] ?? [], item.date);
        const price = getCompanyAdjustedPrice(company.id, item.provinceId, item.date, basePrice);
        const metrics = calculateInventoryMetrics(item);
        const rawQuantity = getCompanyAdjustedQuantity(company.id, item.provinceId, item.date, metrics.slNhap);
        const exchangeRate = metrics.exchangeRate;
        const actualQuantity = rawQuantity * exchangeRate;
        const totalAmount = (actualQuantity - unsold) * price;

        return {
          id: item.id,
          companyId: company.id,
          companyCode: company.code,
          companyName: company.name,
          date: item.date,
          rawQuantity,
          exchangeRate,
          actualQuantity,
          unsold,
          price,
          totalAmount,
        };
      })
      .filter((r): r is DebtRow => r !== null)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [selectedCompany, filterProvince, weekStartDate, weekEndDate, priceHistory]);

  const totalAmount         = rows.reduce((s, r) => s + r.totalAmount, 0);
  const totalActualQuantity = rows.reduce((s, r) => s + r.actualQuantity, 0);
  const totalUnsold         = rows.reduce((s, r) => s + r.unsold, 0);

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="app-page-title mb-1">Công nợ Công ty</h1>
          <p className="app-page-subtitle">
            Theo dõi và quản lý công nợ của công ty
          </p>
        </div>
        <Button variant="outline">
          <Download className="size-4 mr-2" />
          Xuất Excel
        </Button>
      </div>

      {/* Filters */}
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

        <div className="space-y-2">
          <Label className="text-sm font-medium text-slate-700">Công ty</Label>
          <Select value={selectedCompany} onValueChange={setSelectedCompany}>
            <SelectTrigger className="w-72">
              <SelectValue placeholder="Lọc theo công ty" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả công ty</SelectItem>
              {mockCompanies.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      <Card className="app-surface p-6">
        <Table className="app-table">
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>Tên Công ty</TableHead>
              <TableHead className="text-center">Ngày xổ</TableHead>
              <TableHead className="text-right">Số lượng</TableHead>
              <TableHead className="text-right">Ế</TableHead>
              <TableHead className="text-right">Giá vé</TableHead>
              <TableHead className="text-right">Thành tiền</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="text-slate-800">{row.companyName}</TableCell>
                <TableCell className="text-center text-slate-600">
                  {new Date(row.date).toLocaleDateString("vi-VN")}
                </TableCell>
                <TableCell className="text-right">{row.actualQuantity.toLocaleString('vi-VN')}</TableCell>
                <TableCell className="text-right">
                  {row.unsold > 0 ? (
                    <span className="text-orange-600 font-medium">{row.unsold.toLocaleString('vi-VN')}</span>
                  ) : (
                    <span className="text-slate-400">0</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-slate-600">{row.price.toLocaleString('vi-VN')}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 text-slate-400 hover:text-blue-600"
                      onClick={() => openPriceDialog(row.companyId)}
                    >
                      <Settings className="size-3" />
                    </Button>
                  </div>
                </TableCell>
                <TableCell className="text-right font-medium text-blue-700">
                  {row.totalAmount.toLocaleString('vi-VN')}
                </TableCell>
              </TableRow>
            ))}

            {rows.length > 0 && (
              <TableRow className="bg-slate-50 border-t-2 border-slate-300">
                <TableCell colSpan={2} className="font-bold text-slate-900">
                  Tổng cộng
                </TableCell>
                <TableCell className="text-right font-bold">{totalActualQuantity.toLocaleString('vi-VN')}</TableCell>
                <TableCell className="text-right font-bold text-orange-600">{totalUnsold.toLocaleString('vi-VN')}</TableCell>
                <TableCell className="text-right">—</TableCell>
                <TableCell className="text-right font-bold text-blue-700">
                  {totalAmount.toLocaleString('vi-VN')}
                </TableCell>
              </TableRow>
            )}

            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-slate-500">
                  Không có dữ liệu
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
      {/* Dialog cập nhật giá */}
      <Dialog open={priceDialogOpen} onOpenChange={setPriceDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Cập nhật giá vé</DialogTitle>
          </DialogHeader>
          {editingCompanyId && (
            <div className="space-y-1 mb-4 text-sm text-slate-600">
              <p>{mockCompanies.find((c) => c.id === editingCompanyId)?.name}</p>
              <p className="text-xs text-slate-400">
                Giá hiện tại:{" "}
                {getPriceAt(priceHistory[editingCompanyId] ?? [], new Date().toISOString().split("T")[0]).toLocaleString('vi-VN')}
              </p>
            </div>
          )}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="newPrice">Giá mới *</Label>
              <Input
                id="newPrice"
                type="number"
                min={0}
                placeholder="865"
                value={newPriceForm.price || ""}
                onChange={(e) => setNewPriceForm((p) => ({ ...p, price: Number(e.target.value) }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="priceStart">Áp dụng từ ngày *</Label>
              <Input
                id="priceStart"
                type="date"
                value={newPriceForm.startDate}
                onChange={(e) => setNewPriceForm((p) => ({ ...p, startDate: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={() => setPriceDialogOpen(false)}>Hủy</Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700"
              onClick={handleSavePrice}
              disabled={!newPriceForm.startDate || newPriceForm.price <= 0}
            >
              Lưu
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
