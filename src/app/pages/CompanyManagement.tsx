import { useState } from "react";
import { Plus, Search, Edit, Trash2, ChevronUp, ChevronDown, SlidersHorizontal } from "lucide-react";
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
import { mockProvinces, mockCompanies, CompanyRecord } from "../data/mockData";
import { DatePickerInput } from "../components/ui/date-picker-input";
import { getCompanyAdjustedPrice, saveCompanyPriceAdjustment } from "../data/priceAdjustments";
import { getCompanyAdjustedQuantity, saveCompanyTicketAdjustment } from "../data/ticketAdjustments";

const EMPTY_FORM = { name: "", representative: "", provinceId: "", quantity: "", price: "" };

interface CompanyAdjustRow {
  provinceId: string;
  currentPrice: number;
  newPrice: string;
  currentQuantity: number;
  newQuantity: string;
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

export function CompanyManagement() {
  const [companies, setCompanies] = useState<CompanyRecord[]>([...mockCompanies]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [isAdjustDialogOpen, setIsAdjustDialogOpen] = useState(false);
  const [adjustCompanyId, setAdjustCompanyId] = useState<string>("");
  const [adjustStartDate, setAdjustStartDate] = useState<string>("");
  const [adjustRows, setAdjustRows] = useState<CompanyAdjustRow[]>([]);
  const todayStr = formatDateForInput(new Date());

  const buildAdjustRows = (companyId: string, startDate: string): CompanyAdjustRow[] => {
    if (!companyId || !startDate) return [];
    const company = companies.find((item) => item.id === companyId);
    if (!company) return [];

    const fallbackPrice = company.price ?? 865;
    const fallbackQuantity = company.quantity ?? 0;
    const currentPrice = getCompanyAdjustedPrice(company.id, company.provinceId, startDate, fallbackPrice);
    const currentQuantity = getCompanyAdjustedQuantity(company.id, company.provinceId, startDate, fallbackQuantity);
    return [
      {
        provinceId: company.provinceId,
        currentPrice,
        newPrice: currentPrice.toString(),
        currentQuantity,
        newQuantity: currentQuantity.toString(),
      },
    ];
  };

  const openAdjustDialog = () => {
    const firstCompanyId = companies[0]?.id ?? "";
    setAdjustCompanyId(firstCompanyId);
    setAdjustStartDate("");
    setAdjustRows([]);
    setIsAdjustDialogOpen(true);
  };

  const handleAdjustCompanyChange = (companyId: string) => {
    setAdjustCompanyId(companyId);
    setAdjustRows(buildAdjustRows(companyId, adjustStartDate));
  };

  const handleAdjustStartDateChange = (date: string) => {
    setAdjustStartDate(date);
    setAdjustRows(buildAdjustRows(adjustCompanyId, date));
  };

  const handleSaveAdjustments = () => {
    if (!adjustCompanyId || !adjustStartDate) return;

    const validRows = adjustRows.filter((row) => Number(row.newPrice) > 0 || Number(row.newQuantity) > 0);
    const changedPriceRows = validRows.filter((row) => Number(row.newPrice) > 0 && Number(row.newPrice) !== row.currentPrice);
    const changedQuantityRows = validRows.filter((row) => Number(row.newQuantity) > 0 && Number(row.newQuantity) !== row.currentQuantity);
    const unchangedRows = validRows.filter(
      (row) => Number(row.newPrice) === row.currentPrice && Number(row.newQuantity) === row.currentQuantity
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

    changedPriceRows.forEach((row) => {
      saveCompanyPriceAdjustment({
        id: crypto.randomUUID(),
        companyId: adjustCompanyId,
        provinceId: row.provinceId,
        startDate: adjustStartDate,
        endDate: addDays(adjustStartDate, 7),
        newPrice: Number(row.newPrice),
      });
    });

    changedQuantityRows.forEach((row) => {
      saveCompanyTicketAdjustment({
        id: crypto.randomUUID(),
        companyId: adjustCompanyId,
        provinceId: row.provinceId,
        startDate: adjustStartDate,
        endDate: addDays(adjustStartDate, 7),
        newQuantity: Number(row.newQuantity),
      });
    });

    setIsAdjustDialogOpen(false);
  };

  const openAdd = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setIsDialogOpen(true);
  };

  const openEdit = (company: CompanyRecord) => {
    setEditingId(company.id);
    setFormData({
      name: company.name,
      representative: company.representative,
      provinceId: company.provinceId,
      quantity: company.quantity?.toString() ?? "",
      price: company.price?.toString() ?? "",
    });
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (!formData.name || !formData.representative || !formData.provinceId) {
      alert("Vui lòng điền đầy đủ thông tin bắt buộc");
      return;
    }

    const parsed: Partial<CompanyRecord> = {
      name: formData.name,
      representative: formData.representative,
      provinceId: formData.provinceId,
      quantity: formData.quantity !== "" ? Number(formData.quantity) : undefined,
      price: formData.price !== "" ? Number(formData.price) : undefined,
    };

    if (editingId) {
      setCompanies((prev) =>
        prev.map((c) => c.id === editingId ? { ...c, ...parsed } : c)
      );
    } else {
      setCompanies((prev) => [
        ...prev,
        { id: crypto.randomUUID(), code: "", ...parsed } as CompanyRecord,
      ]);
    }

    setIsDialogOpen(false);
    setFormData(EMPTY_FORM);
    setEditingId(null);
  };

  const moveRow = (id: string, direction: "up" | "down") => {
    setCompanies((prev) => {
      const idx = prev.findIndex((c) => c.id === id);
      if (idx === -1) return prev;
      const target = direction === "up" ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const filteredCompanies = companies.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.abbreviation.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="app-page-title mb-2">Quản lý Công ty</h1>
            <p className="app-page-subtitle">Danh sách Công ty</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={openAdjustDialog}>
              <SlidersHorizontal className="size-4 mr-2" />
              Điều tiết giá
            </Button>
            <Button className="bg-[var(--brand-moss)] hover:bg-[var(--brand-olive)]" onClick={openAdd}>
              <Plus className="size-4 mr-2" />
              Thêm công ty
            </Button>
          </div>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
          <Input
            placeholder="Tìm kiếm theo tên hoặc mã..."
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
              <TableHead>Tên công ty</TableHead>
              <TableHead className="text-center">Người đại diện</TableHead>
              <TableHead className="text-center">Đài</TableHead>
              <TableHead className="text-right">Số lượng kho</TableHead>
              <TableHead className="text-right">Giá</TableHead>
              <TableHead className="text-center">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCompanies.map((company) => (
              <TableRow key={company.id}>
                <TableCell>{company.name}</TableCell>
                <TableCell className="text-center app-text-sm text-slate-600">{company.representative}</TableCell>
                <TableCell className="text-center app-text-sm text-slate-600">
                  {mockProvinces.find((p) => p.id === company.provinceId)?.name ?? "—"}
                </TableCell>
                <TableCell className="text-right app-text-sm text-slate-600">
                  {(() => {
                    const baseQuantity = company.quantity ?? 0;
                    const adjustedQuantity = getCompanyAdjustedQuantity(
                      company.id,
                      company.provinceId,
                      todayStr,
                      baseQuantity
                    );
                    return adjustedQuantity > 0 ? adjustedQuantity.toLocaleString("vi-VN") : "—";
                  })()}
                </TableCell>
                <TableCell className="text-right app-text-sm text-slate-600">
                  {(() => {
                    const basePrice = company.price ?? 0;
                    const adjustedPrice = getCompanyAdjustedPrice(
                      company.id,
                      company.provinceId,
                      todayStr,
                      basePrice
                    );
                    return adjustedPrice > 0 ? adjustedPrice.toLocaleString("vi-VN") : "—";
                  })()}
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex justify-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => moveRow(company.id, "up")} disabled={companies.indexOf(company) === 0}>
                      <ChevronUp className="size-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => moveRow(company.id, "down")} disabled={companies.indexOf(company) === companies.length - 1}>
                      <ChevronDown className="size-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => openEdit(company)}>
                      <Edit className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:text-red-700"
                      onClick={() => setCompanies((prev) => prev.filter((c) => c.id !== company.id))}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filteredCompanies.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                  Không có công ty nào
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Add / Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => { if (!open) { setIsDialogOpen(false); setEditingId(null); } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? "Chỉnh sửa công ty" : "Thêm công ty mới"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="name">Tên công ty *</Label>
              <Input
                id="name"
                placeholder="Công ty XSKT TP. Hồ Chí Minh"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rep">Người đại diện *</Label>
              <Input
                id="rep"
                placeholder="Nguyễn Văn A"
                value={formData.representative}
                onChange={(e) => setFormData({ ...formData, representative: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="quantity">Số lượng kho</Label>
                <Input
                  id="quantity"
                  type="number"
                  min={0}
                  placeholder="0"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="price">Giá</Label>
                <Input
                  id="price"
                  type="number"
                  min={0}
                  placeholder="0"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="province">Đài *</Label>
              <Select
                value={formData.provinceId}
                onValueChange={(v) => setFormData({ ...formData, provinceId: v })}
              >
                <SelectTrigger id="province">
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
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Hủy</Button>
            <Button className="bg-[var(--brand-moss)] hover:bg-[var(--brand-olive)]" onClick={handleSave}>
              {editingId ? "Lưu thay đổi" : "Thêm công ty"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Điều tiết giá */}
      <Dialog open={isAdjustDialogOpen} onOpenChange={setIsAdjustDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Điều tiết giá Công ty</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4 mt-2">
            <div className="space-y-2">
              <Label>Công ty</Label>
              <Select value={adjustCompanyId} onValueChange={handleAdjustCompanyChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn công ty" />
                </SelectTrigger>
                <SelectContent>
                  {companies.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name}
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
                  <TableHead>Đài</TableHead>
                  <TableHead className="text-right">SL hiện tại</TableHead>
                  <TableHead className="text-right">SL mới</TableHead>
                  <TableHead className="text-right">Giá hiện tại</TableHead>
                  <TableHead className="text-right">Giá mới</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {adjustRows.map((row) => (
                  <TableRow key={row.provinceId}>
                    <TableCell>{mockProvinces.find((p) => p.id === row.provinceId)?.name ?? row.provinceId}</TableCell>
                    <TableCell className="text-right">{row.currentQuantity.toLocaleString("vi-VN")}</TableCell>
                    <TableCell className="text-right">
                      <Input
                        type="number"
                        min={0}
                        value={row.newQuantity}
                        onChange={(e) =>
                          setAdjustRows((prev) =>
                            prev.map((item) =>
                              item.provinceId === row.provinceId ? { ...item, newQuantity: e.target.value } : item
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
                            prev.map((item) =>
                              item.provinceId === row.provinceId ? { ...item, newPrice: e.target.value } : item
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
                    <TableCell colSpan={5} className="py-6 text-center text-slate-500">
                      Chọn Công ty và Ngày bắt đầu để thiết lập điều tiết giá.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>

          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={() => setIsAdjustDialogOpen(false)}>Hủy</Button>
            <Button className="bg-[var(--brand-moss)] hover:bg-[var(--brand-olive)]" onClick={handleSaveAdjustments} disabled={!adjustCompanyId || !adjustStartDate || adjustRows.length === 0}>
              Áp dụng điều tiết
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
