import { useState, useMemo, useEffect } from "react";
import { Plus, Calendar, TrendingUp, TrendingDown, Settings, ArrowDownToLine, ArrowUpFromLine, Edit3, DollarSign, Trash2, Package, ShoppingCart, CheckCircle, BarChart3, Radio, Pencil, Check, X, ChevronRight, ChevronDown } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { DatePickerInput } from "../components/ui/date-picker-input";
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
import { mockTicketInventory, mockProvinces, mockCustomers, mockExchangeRates, mockCustomerTickets } from "../data/mockData";
import { TicketInventory as TicketInventoryType } from "../types";
import { addRateAdjustment, addStockAdjustment, calculateInventoryMetrics, getExchangeRateAt, getStockAdjustments } from "../data/ledger";
import { loadAgentTicketAdjustments, loadCompanyTicketAdjustments } from "../data/ticketAdjustments";

type AdjustmentType = "import" | "export" | "adjust-import" | "adjust-export" | "adjust-rate" | "create-week" | "manage-province" | null;

interface ProvinceRow {
  id: string;
  name: string;
  code: string;
  dayOfWeek: number[];
}

interface ImportRow {
  id: string;
  supplier: string;
  quantity: string;
}

interface ExportRow {
  id: string;
  distributor: string;
  quantity: string;
}

function formatDateForInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function TicketInventory() {
  const [inventory] = useState<TicketInventoryType[]>(mockTicketInventory);
  const [filterProvince, setFilterProvince] = useState<string>("all");
  const [weekStartDate, setWeekStartDate] = useState<string>("");
  const [weekEndDate, setWeekEndDate] = useState<string>("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [activeType, setActiveType] = useState<AdjustmentType>(null);
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  // Tự động set tuần làm việc mới nhất khi component mount
  useEffect(() => {
    if (mockTicketInventory.length > 0) {
      // Tìm ngày mới nhất trong dữ liệu
      const latestDate = mockTicketInventory
        .map(item => new Date(item.date))
        .sort((a, b) => b.getTime() - a.getTime())[0];

      if (latestDate) {
        // Tuần làm việc bắt đầu từ chính ngày mới nhất, không ép về thứ 2
        const weekStart = new Date(latestDate);

        // Ngày kết thúc luôn = ngày bắt đầu + 6 (đủ 7 ngày)
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);

        // Set state
        setWeekStartDate(formatDateForInput(weekStart));
        setWeekEndDate(formatDateForInput(weekEnd));
      }
    }
  }, []);

  // Form data states
  const [importProvince, setImportProvince] = useState<string>("");
  const [importDate, setImportDate] = useState<string>("");
  const [importRows, setImportRows] = useState<ImportRow[]>([
    { id: "1", supplier: "", quantity: "" }
  ]);
  
  const [exportProvince, setExportProvince] = useState<string>("");
  const [exportDate, setExportDate] = useState<string>("");
  const [exportRows, setExportRows] = useState<ExportRow[]>([
    { id: "1", distributor: "", quantity: "" }
  ]);
  
  // Adjustment form states
  const [adjustImportSupplier, setAdjustImportSupplier] = useState<string>("");
  const [adjustImportProvince, setAdjustImportProvince] = useState<string>("");
  const [adjustImportStartDate, setAdjustImportStartDate] = useState<string>("");
  const [adjustImportType, setAdjustImportType] = useState<string>("");
  const [adjustImportAmount, setAdjustImportAmount] = useState<string>("");
  const [adjustImportNote, setAdjustImportNote] = useState<string>("");
  
  const [adjustExportDistributor, setAdjustExportDistributor] = useState<string>("");
  const [adjustExportProvince, setAdjustExportProvince] = useState<string>("");
  const [adjustExportStartDate, setAdjustExportStartDate] = useState<string>("");
  const [adjustExportType, setAdjustExportType] = useState<string>("");
  const [adjustExportAmount, setAdjustExportAmount] = useState<string>("");
  const [adjustExportNote, setAdjustExportNote] = useState<string>("");
  
  const [rateNewValue, setRateNewValue] = useState<string>("");
  const [rateStartDate, setRateStartDate] = useState<string>("");
  const [rateNote, setRateNote] = useState<string>("");

  // Manage province form states
  const [manageProvinceRows, setManageProvinceRows] = useState<ProvinceRow[]>([]);
  const [manageProvinceStartDate, setManageProvinceStartDate] = useState<string>("");
  const [newProvinceName, setNewProvinceName] = useState<string>("");
  const [newProvinceCode, setNewProvinceCode] = useState<string>("");
  const [newProvinceDays, setNewProvinceDays] = useState<number[]>([]);
  const [showAddProvinceRow, setShowAddProvinceRow] = useState<boolean>(false);
  const [editingProvinceId, setEditingProvinceId] = useState<string | null>(null);
  const [editingProvinceData, setEditingProvinceData] = useState<{ name: string; code: string; dayOfWeek: number[] }>({ name: "", code: "", dayOfWeek: [] });

  // Create week form states
  const [newWeekStartDate, setNewWeekStartDate] = useState<string>("");

  // Tính toán ngày khả dụng cho đài đã chọn
  const availableDatesForProvince = useMemo(() => {
    const provinceId = activeType === "import" ? importProvince : 
                      activeType === "export" ? exportProvince :
                      activeType === "adjust-import" ? adjustImportProvince :
                      activeType === "adjust-export" ? adjustExportProvince : "";
    
    if (!provinceId) return [];
    
    const province = mockProvinces.find(p => p.id === provinceId);
    if (!province) return [];
    
    const dates = [];
    const today = new Date();
    
    // Tạo danh sách 30 ngày gần nhất
    for (let i = -15; i <= 15; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      
      // Kiểm tra xem ngày này có phải là ngày của đài không
      if (province.dayOfWeek.includes(date.getDay())) {
        dates.push(date.toISOString().split('T')[0]);
      }
    }
    
    return dates;
  }, [importProvince, exportProvince, adjustImportProvince, adjustExportProvince, activeType]);

  // Tính ngày kết thúc tuần tự động
  const calculatedEndDate = useMemo(() => {
    if (!weekStartDate) return "";
    const start = new Date(weekStartDate);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return end.toISOString().split('T')[0];
  }, [weekStartDate]);

  // Cập nhật ngày kết thúc khi thay đổi ngày bắt đầu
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

  const openDialog = (type: AdjustmentType) => {
    console.log("openDialog", type);
    setActiveType(type);
    setIsDialogOpen(true);

    // Reset all form data
    setImportProvince("");
    setImportDate("");
    setImportRows([{ id: "1", supplier: "", quantity: "" }]);
    setExportProvince("");
    setExportDate("");
    setExportRows([{ id: "1", distributor: "", quantity: "" }]);
    setAdjustImportSupplier("");
    setAdjustImportProvince("");
    setAdjustImportStartDate("");
    setAdjustImportType("");
    setAdjustImportAmount("");
    setAdjustImportNote("");
    setAdjustExportDistributor("");
    setAdjustExportProvince("");
    setAdjustExportStartDate("");
    setAdjustExportType("");
    setAdjustExportAmount("");
    setAdjustExportNote("");
    setRateNewValue("");
    setRateStartDate("");
    setRateNote("");
    setNewWeekStartDate("");
    if (type === "manage-province") {
      setManageProvinceRows(
        mockProvinces.map(p => ({ id: p.id, name: p.name, code: p.code, dayOfWeek: p.dayOfWeek ?? [] }))
      );
      setManageProvinceStartDate("");
      setNewProvinceName("");
      setNewProvinceCode("");
      setNewProvinceDays([]);
      setShowAddProvinceRow(false);
    }
  };

  const closeDialog = () => {
    console.log("closeDialog");
    setIsDialogOpen(false);
    setActiveType(null);
    
    // Reset all form data
    setImportProvince("");
    setImportDate("");
    setImportRows([{ id: "1", supplier: "", quantity: "" }]);
    setExportProvince("");
    setExportDate("");
    setExportRows([{ id: "1", distributor: "", quantity: "" }]);
    setAdjustImportSupplier("");
    setAdjustImportProvince("");
    setAdjustImportStartDate("");
    setAdjustImportType("");
    setAdjustImportAmount("");
    setAdjustImportNote("");
    setAdjustExportDistributor("");
    setAdjustExportProvince("");
    setAdjustExportStartDate("");
    setAdjustExportType("");
    setAdjustExportAmount("");
    setAdjustExportNote("");
    setRateNewValue("");
    setRateStartDate("");
    setRateNote("");
    setNewWeekStartDate("");
    setManageProvinceRows([]);
    setManageProvinceStartDate("");
    setNewProvinceName("");
    setNewProvinceCode("");
    setNewProvinceDays([]);
    setShowAddProvinceRow(false);
    setEditingProvinceId(null);
    setEditingProvinceData({ name: "", code: "", dayOfWeek: [] });
  };

  // Hàm thêm/xóa dòng trong bảng
  const addImportRow = () => {
    const newId = (importRows.length + 1).toString();
    setImportRows([...importRows, { id: newId, supplier: "", quantity: "" }]);
  };

  const removeImportRow = (id: string) => {
    if (importRows.length > 1) {
      setImportRows(importRows.filter(row => row.id !== id));
    }
  };

  const updateImportRow = (id: string, field: keyof ImportRow, value: string) => {
    setImportRows(importRows.map(row => 
      row.id === id ? { ...row, [field]: value } : row
    ));
  };

  const addExportRow = () => {
    const newId = (exportRows.length + 1).toString();
    setExportRows([...exportRows, { id: newId, distributor: "", quantity: "" }]);
  };

  const removeExportRow = (id: string) => {
    if (exportRows.length > 1) {
      setExportRows(exportRows.filter(row => row.id !== id));
    }
  };

  const updateExportRow = (id: string, field: keyof ExportRow, value: string) => {
    setExportRows(exportRows.map(row => 
      row.id === id ? { ...row, [field]: value } : row
    ));
  };

  // Tính tổng số lượng
  const totalImportQuantity = importRows.reduce((sum, row) => sum + (parseInt(row.quantity) || 0), 0);
  const totalExportQuantity = exportRows.reduce((sum, row) => sum + (parseInt(row.quantity) || 0), 0);

  const filteredInventory = inventory.filter((item) => {
    const matchesProvince = filterProvince === "all" || item.provinceId === filterProvince;
    
    // Lọc theo khoảng tuần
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
    
    return matchesProvince && matchesDate;
  });

  const inventoryRows = useMemo(
    () => filteredInventory.map((item) => ({ item, metrics: calculateInventoryMetrics(item) })),
    [filteredInventory]
  );

  // Nhóm theo ngày
  const groupedByDate = inventoryRows.reduce((acc, row) => {
    const item = row.item;
    if (!acc[item.date]) {
      acc[item.date] = [];
    }
    acc[item.date].push(row);
    return acc;
  }, {} as Record<string, Array<{ item: TicketInventoryType; metrics: ReturnType<typeof calculateInventoryMetrics> }>>);

  const sortedDates = useMemo(() => {
    const dateKeys = Object.keys(groupedByDate);

    if (weekStartDate && weekEndDate) {
      const orderedDates: string[] = [];
      const cursor = new Date(weekStartDate);
      const end = new Date(weekEndDate);

      while (cursor <= end) {
        orderedDates.push(formatDateForInput(cursor));
        cursor.setDate(cursor.getDate() + 1);
      }

      return orderedDates;
    }

    return dateKeys.sort((a, b) => b.localeCompare(a));
  }, [groupedByDate, weekStartDate, weekEndDate]);

  const totalNhap = inventoryRows.reduce((sum, row) => sum + row.metrics.slNhap, 0);
  const totalGiao = inventoryRows.reduce((sum, row) => sum + row.metrics.slGiao, 0);
  const isInventoryBalanced = totalNhap === totalGiao;
  const sellRate =
    inventoryRows.length > 0
      ? ((totalGiao / Math.max(1, totalNhap)) * 100).toLocaleString("vi-VN", {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })
      : "0.0";

  const inventoryStats = [
    {
      label: "Tổng nhập",
      value: totalNhap.toLocaleString("vi-VN"),
      subtitle: "cặp vé",
      icon: Package,
      iconColor: "text-[var(--brand-olive)]",
      iconBg: "bg-[var(--brand-olive)]/15",
      valueClass: "",
    },
    {
      label: "Tổng bán",
      value: totalGiao.toLocaleString("vi-VN"),
      subtitle: "cặp vé",
      icon: ShoppingCart,
      iconColor: "text-[var(--brand-moss)]",
      iconBg: "bg-[var(--brand-moss)]/15",
      valueClass: "",
    },
    {
      label: "Trạng thái",
      value: isInventoryBalanced ? "Khớp" : "Chưa khớp",
      subtitle: "nhập vs bán",
      icon: CheckCircle,
      iconColor: "text-[var(--brand-clay)]",
      iconBg: "bg-[var(--brand-clay)]/15",
      valueClass: isInventoryBalanced ? "text-[var(--brand-olive)]" : "text-[var(--brand-clay)]",
    },
    {
      label: "Tỉ lệ bán",
      value: `${sellRate}%`,
      subtitle: "của tổng nhập",
      icon: BarChart3,
      iconColor: "text-[var(--brand-gold)]",
      iconBg: "bg-[var(--brand-gold)]/15",
      valueClass: "",
    },
  ];

  const getProvinceName = (provinceId: string) => {
    return mockProvinces.find((p) => p.id === provinceId)?.name || provinceId;
  };

  const adjustmentDateSet = useMemo(() => {
    const dates = new Set<string>();

    getStockAdjustments().forEach((item) => dates.add(item.startDate));
    loadCompanyTicketAdjustments().forEach((item) => dates.add(item.startDate));
    loadAgentTicketAdjustments().forEach((item) => dates.add(item.startDate));

    return dates;
  }, [isDialogOpen, activeType]);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const dayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    const dayOfWeek = dayNames[date.getDay()];
    return `${dayOfWeek}, ${date.toLocaleDateString("vi-VN")}`;
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="mb-6">
          <h1 className="app-page-title mb-2">Quản lý Kho</h1>
          <p className="app-page-subtitle">Theo dõi số lượng vé nhập và bán theo đài</p>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
          <Button
            className="bg-[var(--brand-gold)] hover:bg-[var(--brand-clay)]"
            onClick={() => openDialog("create-week")}
          >
            <Calendar className="size-4 mr-2" />
            Tạo tuần mới
          </Button>
          <Button
            className="bg-[var(--brand-moss)] hover:bg-[var(--brand-olive)]"
            onClick={() => openDialog("import")}
          >
            <ArrowDownToLine className="size-4 mr-2" />
            Nhận
          </Button>
          <Button
            className="bg-[var(--brand-olive)] hover:bg-[var(--brand-moss)]"
            onClick={() => openDialog("export")}
          >
            <ArrowUpFromLine className="size-4 mr-2" />
            Giao
          </Button>
          <Button
            className="bg-[var(--brand-clay)] hover:bg-[var(--brand-moss)]"
            onClick={() => openDialog("adjust-import")}
          >
            <Edit3 className="size-4 mr-2" />
            Điều chỉnh Nhận
          </Button>
          <Button
            className="bg-[var(--brand-clay)] hover:bg-[var(--brand-moss)]"
            onClick={() => openDialog("adjust-export")}
          >
            <Edit3 className="size-4 mr-2" />
            Điều chỉnh Giao
          </Button>
          <Button
            className="bg-[var(--brand-gold)] hover:bg-[var(--brand-clay)]"
            onClick={() => openDialog("adjust-rate")}
          >
            <DollarSign className="size-4 mr-2" />
            Giá trị quy đổi
          </Button>
          <Button
            className="bg-[var(--brand-moss)] hover:bg-[var(--brand-olive)]"
            onClick={() => openDialog("manage-province")}
          >
            <Radio className="size-4 mr-2" />
            Quản lý Đài
          </Button>
        </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogContent className="max-w-5xl max-h-[88vh] overflow-y-auto app-surface">
              <DialogHeader>
                <DialogTitle>
                  {activeType === "import" && "Nhận vé"}
                  {activeType === "export" && "Giao vé"}
                  {activeType === "adjust-import" && "Điều chỉnh Nhận"}
                  {activeType === "adjust-export" && "Điều chỉnh Giao"}
                  {activeType === "adjust-rate" && "Điều chỉnh Giá trị quy đổi"}
                  {activeType === "create-week" && "Tạo tuần làm việc mới"}
                  {activeType === "manage-province" && "Quản lý Đài"}
                </DialogTitle>
              </DialogHeader>
              
              <div className="mt-4 space-y-4">
                {/* Form Nhập */}
                {activeType === "import" && (
                  <div className="app-surface p-4 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="import-province">Đài *</Label>
                        <Select value={importProvince} onValueChange={(value) => {
                          setImportProvince(value);
                          setImportDate(""); // Reset date when province changes
                        }}>
                          <SelectTrigger id="import-province">
                            <SelectValue placeholder="Chọn đài" />
                          </SelectTrigger>
                          <SelectContent>
                            {mockProvinces.map((province) => (
                              <SelectItem key={province.id} value={province.id}>
                                {province.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="import-date">Ngày *</Label>
                        <Select value={importDate} onValueChange={setImportDate} disabled={!importProvince}>
                          <SelectTrigger id="import-date">
                            <SelectValue placeholder={importProvince ? "Chọn ngày" : "Chọn đài trước"} />
                          </SelectTrigger>
                          <SelectContent>
                            {availableDatesForProvince.map((date) => {
                              const dateObj = new Date(date);
                              const dayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
                              const dayOfWeek = dayNames[dateObj.getDay()];
                              return (
                                <SelectItem key={date} value={date}>
                                  {dayOfWeek}, {dateObj.toLocaleDateString("vi-VN")}
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Bảng danh sách NCC */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label className="text-base font-medium">Danh sách nhà cung cấp</Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={addImportRow}
                        >
                          <Plus className="size-4 mr-2" />
                          Thêm dòng
                        </Button>
                      </div>

                      <div className="border rounded-lg overflow-hidden">
                        <Table className="app-table">
                          <TableHeader>
                            <TableRow className="bg-slate-50">
                              <TableHead className="w-16">#</TableHead>
                              <TableHead>NCC</TableHead>
                              <TableHead className="w-32">Số lượng</TableHead>
                              <TableHead className="w-16"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {importRows.map((row, index) => (
                              <TableRow key={row.id}>
                                <TableCell className="font-medium">{index + 1}</TableCell>
                                <TableCell>
                                  <Select 
                                    value={row.supplier} 
                                    onValueChange={(value) => updateImportRow(row.id, 'supplier', value)}
                                  >
                                    <SelectTrigger className="w-full">
                                      <SelectValue placeholder="Chọn NCC" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {mockCustomers.filter(c => c.type === 'wholesale').map((supplier) => (
                                        <SelectItem key={supplier.id} value={supplier.id}>
                                          {supplier.name} ({supplier.code})
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </TableCell>
                                <TableCell>
                                  <Input 
                                    type="number" 
                                    placeholder="0"
                                    value={row.quantity}
                                    onChange={(e) => updateImportRow(row.id, 'quantity', e.target.value)}
                                    className="w-full"
                                  />
                                </TableCell>
                                <TableCell>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeImportRow(row.id)}
                                    disabled={importRows.length === 1}
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                  >
                                    <Trash2 className="size-4" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>

                      {/* Tổng số lượng */}
                      <div className="flex justify-end">
                        <div className="bg-slate-50 px-4 py-2 rounded-lg border">
                          <span className="text-sm text-slate-600 mr-2">Tổng số lượng:</span>
                          <span className="text-lg font-bold text-slate-900">{totalImportQuantity.toLocaleString('vi-VN')}</span>
                          <span className="text-sm text-slate-600 ml-1">cặp vé</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Form Bán */}
                {activeType === "export" && (
                  <div className="app-surface p-4 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="export-province">Đài *</Label>
                        <Select value={exportProvince} onValueChange={(value) => {
                          setExportProvince(value);
                          setExportDate(""); // Reset date when province changes
                        }}>
                          <SelectTrigger id="export-province">
                            <SelectValue placeholder="Chọn đài" />
                          </SelectTrigger>
                          <SelectContent>
                            {mockProvinces.map((province) => (
                              <SelectItem key={province.id} value={province.id}>
                                {province.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="export-date">Ngày *</Label>
                        <Select value={exportDate} onValueChange={setExportDate} disabled={!exportProvince}>
                          <SelectTrigger id="export-date">
                            <SelectValue placeholder={exportProvince ? "Chọn ngày" : "Chọn đài trước"} />
                          </SelectTrigger>
                          <SelectContent>
                            {availableDatesForProvince.map((date) => {
                              const dateObj = new Date(date);
                              const dayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
                              const dayOfWeek = dayNames[dateObj.getDay()];
                              return (
                                <SelectItem key={date} value={date}>
                                  {dayOfWeek}, {dateObj.toLocaleDateString("vi-VN")}
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Bảng danh sách NPP */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Label className="text-base font-medium">Danh sách nhà phân phối</Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={addExportRow}
                        >
                          <Plus className="size-4 mr-2" />
                          Thêm dòng
                        </Button>
                      </div>

                      <div className="border rounded-lg overflow-hidden">
                        <Table className="app-table">
                          <TableHeader>
                            <TableRow className="bg-slate-50">
                              <TableHead className="w-16">#</TableHead>
                              <TableHead>NPP</TableHead>
                              <TableHead className="w-32">Số lượng</TableHead>
                              <TableHead className="w-16"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {exportRows.map((row, index) => (
                              <TableRow key={row.id}>
                                <TableCell className="font-medium">{index + 1}</TableCell>
                                <TableCell>
                                  <Select 
                                    value={row.distributor} 
                                    onValueChange={(value) => updateExportRow(row.id, 'distributor', value)}
                                  >
                                    <SelectTrigger className="w-full">
                                      <SelectValue placeholder="Chọn NPP" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {mockCustomers.filter(c => c.type === 'retail').map((distributor) => (
                                        <SelectItem key={distributor.id} value={distributor.id}>
                                          {distributor.name} ({distributor.code})
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </TableCell>
                                <TableCell>
                                  <Input 
                                    type="number" 
                                    placeholder="0"
                                    value={row.quantity}
                                    onChange={(e) => updateExportRow(row.id, 'quantity', e.target.value)}
                                    className="w-full"
                                  />
                                </TableCell>
                                <TableCell>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeExportRow(row.id)}
                                    disabled={exportRows.length === 1}
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                  >
                                    <Trash2 className="size-4" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>

                      {/* Tổng số lượng */}
                      <div className="flex justify-end">
                        <div className="bg-slate-50 px-4 py-2 rounded-lg border">
                          <span className="text-sm text-slate-600 mr-2">Tổng số lượng:</span>
                          <span className="text-lg font-bold text-slate-900">{totalExportQuantity.toLocaleString('vi-VN')}</span>
                          <span className="text-sm text-slate-600 ml-1">cặp vé</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Form Điều chỉnh Nhập */}
                {activeType === "adjust-import" && (
                  <div className="app-surface p-4 space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="adjust-import-supplier">Chọn NCC *</Label>
                        <Select value={adjustImportSupplier} onValueChange={setAdjustImportSupplier}>
                          <SelectTrigger id="adjust-import-supplier">
                            <SelectValue placeholder="Chọn nhà cung cấp" />
                          </SelectTrigger>
                          <SelectContent>
                            {mockCustomers.filter(c => c.type === 'wholesale').map((supplier) => (
                              <SelectItem key={supplier.id} value={supplier.id}>
                                {supplier.name} ({supplier.code})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="adjust-import-province">Đài *</Label>
                        <Select value={adjustImportProvince} onValueChange={(value) => {
                          setAdjustImportProvince(value);
                          setAdjustImportStartDate(""); // Reset date when province changes
                        }}>
                          <SelectTrigger id="adjust-import-province">
                            <SelectValue placeholder="Chọn đài" />
                          </SelectTrigger>
                          <SelectContent>
                            {mockProvinces.map((province) => (
                              <SelectItem key={province.id} value={province.id}>
                                {province.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="adjust-import-start-date">Ngày bắt đầu điều chỉnh *</Label>
                      <Select 
                        value={adjustImportStartDate} 
                        onValueChange={setAdjustImportStartDate} 
                        disabled={!adjustImportProvince}
                      >
                        <SelectTrigger id="adjust-import-start-date">
                          <SelectValue placeholder={adjustImportProvince ? "Chọn ngày" : "Chọn đài trước"} />
                        </SelectTrigger>
                        <SelectContent>
                          {availableDatesForProvince.map((date) => {
                            const dateObj = new Date(date);
                            const dayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
                            const dayOfWeek = dayNames[dateObj.getDay()];
                            return (
                              <SelectItem key={date} value={date}>
                                {dayOfWeek}, {dateObj.toLocaleDateString("vi-VN")}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-lg border">
                      <Label className="text-sm text-slate-600 block mb-2">Số lượng cặp hiện tại</Label>
                      <p className="text-2xl font-bold text-slate-900">
                        {adjustImportSupplier && adjustImportProvince && adjustImportStartDate ? "120" : "Chọn NCC, Đài và ngày để xem"}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">cặp vé</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="adjust-import-type">Loại điều chỉnh *</Label>
                        <Select value={adjustImportType} onValueChange={setAdjustImportType}>
                          <SelectTrigger id="adjust-import-type">
                            <SelectValue placeholder="Chọn loại" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="increase">
                              <div className="flex items-center gap-2">
                                <TrendingUp className="size-4 text-green-600" />
                                Tăng
                              </div>
                            </SelectItem>
                            <SelectItem value="decrease">
                              <div className="flex items-center gap-2">
                                <TrendingDown className="size-4 text-red-600" />
                                Giảm
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="adjust-import-amount">Số lượng điều chỉnh *</Label>
                        <Input 
                          id="adjust-import-amount" 
                          type="number" 
                          placeholder="10"
                          value={adjustImportAmount}
                          onChange={(e) => setAdjustImportAmount(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="adjust-import-note">Ghi chú</Label>
                      <Input 
                        id="adjust-import-note" 
                        placeholder="Lý do điều chỉnh..."
                        value={adjustImportNote}
                        onChange={(e) => setAdjustImportNote(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {/* Form Điều chỉnh Giao */}
                {activeType === "adjust-export" && (
                  <div className="app-surface p-4 space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="adjust-export-distributor">Chọn NPP *</Label>
                        <Select value={adjustExportDistributor} onValueChange={setAdjustExportDistributor}>
                          <SelectTrigger id="adjust-export-distributor">
                            <SelectValue placeholder="Chọn nhà phân phối" />
                          </SelectTrigger>
                          <SelectContent>
                            {mockCustomers.filter(c => c.type === 'retail').map((distributor) => (
                              <SelectItem key={distributor.id} value={distributor.id}>
                                {distributor.name} ({distributor.code})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="adjust-export-province">Đài *</Label>
                        <Select value={adjustExportProvince} onValueChange={(value) => {
                          setAdjustExportProvince(value);
                          setAdjustExportStartDate(""); // Reset date when province changes
                        }}>
                          <SelectTrigger id="adjust-export-province">
                            <SelectValue placeholder="Chọn đài" />
                          </SelectTrigger>
                          <SelectContent>
                            {mockProvinces.map((province) => (
                              <SelectItem key={province.id} value={province.id}>
                                {province.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="adjust-export-start-date">Ngày bắt đầu điều chỉnh *</Label>
                      <Select 
                        value={adjustExportStartDate} 
                        onValueChange={setAdjustExportStartDate} 
                        disabled={!adjustExportProvince}
                      >
                        <SelectTrigger id="adjust-export-start-date">
                          <SelectValue placeholder={adjustExportProvince ? "Chọn ngày" : "Chọn đài trước"} />
                        </SelectTrigger>
                        <SelectContent>
                          {availableDatesForProvince.map((date) => {
                            const dateObj = new Date(date);
                            const dayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
                            const dayOfWeek = dayNames[dateObj.getDay()];
                            return (
                              <SelectItem key={date} value={date}>
                                {dayOfWeek}, {dateObj.toLocaleDateString("vi-VN")}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-lg border">
                      <Label className="text-sm text-slate-600 block mb-2">Số lượng cặp hiện tại</Label>
                      <p className="text-2xl font-bold text-slate-900">
                        {adjustExportDistributor && adjustExportProvince && adjustExportStartDate ? "80" : "Chọn NPP, Đài và ngày để xem"}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">cặp vé</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="adjust-export-type">Loại điều chỉnh *</Label>
                        <Select value={adjustExportType} onValueChange={setAdjustExportType}>
                          <SelectTrigger id="adjust-export-type">
                            <SelectValue placeholder="Chọn loại" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="increase">
                              <div className="flex items-center gap-2">
                                <TrendingUp className="size-4 text-green-600" />
                                Tăng
                              </div>
                            </SelectItem>
                            <SelectItem value="decrease">
                              <div className="flex items-center gap-2">
                                <TrendingDown className="size-4 text-red-600" />
                                Giảm
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="adjust-export-amount">Số lượng điều chỉnh *</Label>
                        <Input 
                          id="adjust-export-amount" 
                          type="number" 
                          placeholder="10"
                          value={adjustExportAmount}
                          onChange={(e) => setAdjustExportAmount(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="adjust-export-note">Ghi chú</Label>
                      <Input 
                        id="adjust-export-note" 
                        placeholder="Lý do điều chỉnh..."
                        value={adjustExportNote}
                        onChange={(e) => setAdjustExportNote(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {/* Form Điều chỉnh Giá trị quy đổi */}
                {activeType === "adjust-rate" && (
                  <div className="app-surface p-4 space-y-4">
                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-sm text-blue-900 font-medium">
                        ℹ️ Giá trị quy đổi áp dụng chung cho tất cả các đài
                      </p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <Label className="text-sm text-slate-600">Giá trị quy đổi hiện tại</Label>
                      <p className="text-2xl text-slate-900 mt-1">
                        {getExchangeRateAt(new Date().toISOString().split('T')[0]).toLocaleString('vi-VN')}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="rate-new-value">Giá trị thay đổi *</Label>
                      <Input 
                        id="rate-new-value" 
                        type="number" 
                        placeholder="xxxx"
                        value={rateNewValue}
                        onChange={(e) => setRateNewValue(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="rate-start-date">Ngày bắt đầu áp dụng *</Label>
                      <Input 
                        id="rate-start-date" 
                        type="date" 
                        value={rateStartDate}
                        onChange={(e) => setRateStartDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="rate-note">Ghi chú</Label>
                      <Input 
                        id="rate-note" 
                        placeholder="Lý do thay đổi giá..."
                        value={rateNote}
                        onChange={(e) => setRateNote(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {/* Form Tạo tuần mới */}
                {activeType === "create-week" && (
                  <div className="app-surface p-4 space-y-6">
                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-sm text-blue-900 font-medium">
                        ℹ️ Tạo tuần làm việc mới sẽ copy tất cả dữ liệu từ tuần trước và áp dụng các điều chỉnh
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="new-week-start-date">Ngày bắt đầu tuần mới *</Label>
                      <Input
                        id="new-week-start-date"
                        type="date"
                        value={newWeekStartDate}
                        onChange={(e) => setNewWeekStartDate(e.target.value)}
                      />
                      <p className="text-xs text-slate-500">
                        Tuần mới sẽ kéo dài 7 ngày từ ngày này
                      </p>
                    </div>

                    <div className="p-4 bg-slate-50 rounded-lg">
                      <h4 className="text-sm font-medium text-slate-900 mb-2">Chi tiết tạo tuần mới:</h4>
                      <ul className="text-xs text-slate-600 space-y-1">
                        <li>• Copy số lượng Nhận và Giao từ tuần trước</li>
                        <li>• Áp dụng các điều chỉnh Nhận/Giao có hiệu lực từ ngày đã chọn</li>
                        <li>• Tạo dữ liệu cho 7 ngày trong tuần</li>
                      </ul>
                    </div>
                  </div>
                )}

                {/* Form Quản lý Đài */}
                {activeType === "manage-province" && (
                  <div className="app-surface p-4 space-y-4">
                    <Table className="app-table">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Tên đài</TableHead>
                          <TableHead>Tên viết tắt</TableHead>
                          <TableHead>Ngày xổ</TableHead>
                          <TableHead className="w-20"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {manageProvinceRows.map((row) => {
                          const isEditing = editingProvinceId === row.id;
                          return (
                            <TableRow key={row.id}>
                              <TableCell>
                                {isEditing ? (
                                  <Input
                                    value={editingProvinceData.name}
                                    onChange={(e) => setEditingProvinceData(prev => ({ ...prev, name: e.target.value }))}
                                    className="h-8"
                                  />
                                ) : row.name}
                              </TableCell>
                              <TableCell>
                                {isEditing ? (
                                  <Input
                                    value={editingProvinceData.code}
                                    onChange={(e) => setEditingProvinceData(prev => ({ ...prev, code: e.target.value }))}
                                    className="h-8 w-24"
                                  />
                                ) : row.code}
                              </TableCell>
                              <TableCell>
                                {isEditing ? (
                                  <div className="flex flex-wrap gap-1">
                                    {[{v:1,l:"T2"},{v:2,l:"T3"},{v:3,l:"T4"},{v:4,l:"T5"},{v:5,l:"T6"},{v:6,l:"T7"},{v:0,l:"CN"}].map(day => {
                                      const checked = editingProvinceData.dayOfWeek.includes(day.v);
                                      return (
                                        <label
                                          key={day.v}
                                          className={`px-1.5 py-0.5 rounded cursor-pointer text-xs border select-none ${
                                            checked ? "bg-blue-100 border-blue-300 text-blue-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                                          }`}
                                        >
                                          <input
                                            type="checkbox"
                                            className="sr-only"
                                            checked={checked}
                                            onChange={() =>
                                              setEditingProvinceData(prev => ({
                                                ...prev,
                                                dayOfWeek: prev.dayOfWeek.includes(day.v)
                                                  ? prev.dayOfWeek.filter(d => d !== day.v)
                                                  : [...prev.dayOfWeek, day.v].sort((a,b)=>(a===0?7:a)-(b===0?7:b))
                                              }))
                                            }
                                          />
                                          {day.l}
                                        </label>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  row.dayOfWeek.length > 0
                                    ? row.dayOfWeek.map(d => ["CN","T2","T3","T4","T5","T6","T7"][d]).join(", ")
                                    : <span className="text-slate-400 text-sm">—</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <div className="flex gap-1">
                                  {isEditing ? (
                                    <>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="text-green-600 hover:text-green-700"
                                        onClick={() => {
                                          setManageProvinceRows(prev =>
                                            prev.map(r => r.id === row.id ? { ...r, ...editingProvinceData } : r)
                                          );
                                          setEditingProvinceId(null);
                                        }}
                                      >
                                        <Check className="size-4" />
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="text-slate-400 hover:text-slate-600"
                                        onClick={() => setEditingProvinceId(null)}
                                      >
                                        <X className="size-4" />
                                      </Button>
                                    </>
                                  ) : (
                                    <>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="text-blue-500 hover:text-blue-700"
                                        onClick={() => {
                                          setEditingProvinceId(row.id);
                                          setEditingProvinceData({ name: row.name, code: row.code, dayOfWeek: row.dayOfWeek });
                                          setShowAddProvinceRow(false);
                                        }}
                                      >
                                        <Pencil className="size-4" />
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="text-red-500 hover:text-red-700"
                                        onClick={() => setManageProvinceRows(prev => prev.filter(r => r.id !== row.id))}
                                      >
                                        <Trash2 className="size-4" />
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}

                        {/* Hàng thêm mới */}
                        {showAddProvinceRow && (
                          <TableRow>
                            <TableCell>
                              <Input
                                placeholder="Tên đài"
                                value={newProvinceName}
                                onChange={(e) => setNewProvinceName(e.target.value)}
                                className="h-8"
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                placeholder="Viết tắt"
                                value={newProvinceCode}
                                onChange={(e) => setNewProvinceCode(e.target.value)}
                                className="h-8 w-24"
                              />
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {[{v:1,l:"T2"},{v:2,l:"T3"},{v:3,l:"T4"},{v:4,l:"T5"},{v:5,l:"T6"},{v:6,l:"T7"},{v:0,l:"CN"}].map(day => {
                                  const checked = newProvinceDays.includes(day.v);
                                  return (
                                    <label
                                      key={day.v}
                                      className={`px-1.5 py-0.5 rounded cursor-pointer text-xs border select-none ${
                                        checked ? "bg-blue-100 border-blue-300 text-blue-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        className="sr-only"
                                        checked={checked}
                                        onChange={() =>
                                          setNewProvinceDays(prev =>
                                            prev.includes(day.v) ? prev.filter(d => d !== day.v) : [...prev, day.v].sort((a,b)=>(a===0?7:a)-(b===0?7:b))
                                          )
                                        }
                                      />
                                      {day.l}
                                    </label>
                                  );
                                })}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="text-slate-400 hover:text-slate-600"
                                onClick={() => {
                                  setShowAddProvinceRow(false);
                                  setNewProvinceName("");
                                  setNewProvinceCode("");
                                  setNewProvinceDays([]);
                                }}
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (showAddProvinceRow && newProvinceName.trim()) {
                          setManageProvinceRows(prev => [
                            ...prev,
                            { id: crypto.randomUUID(), name: newProvinceName.trim(), code: newProvinceCode.trim(), dayOfWeek: newProvinceDays }
                          ]);
                          setNewProvinceName("");
                          setNewProvinceCode("");
                          setNewProvinceDays([]);
                          setShowAddProvinceRow(false);
                        } else {
                          setShowAddProvinceRow(true);
                        }
                      }}
                    >
                      <Plus className="size-4 mr-1" />
                      {showAddProvinceRow ? "Xác nhận thêm" : "Thêm Đài"}
                    </Button>

                    <div className="border-t pt-4 space-y-2">
                      <Label htmlFor="manage-province-start-date">Ngày bắt đầu áp dụng</Label>
                      <Input
                        id="manage-province-start-date"
                        type="date"
                        value={manageProvinceStartDate}
                        onChange={(e) => setManageProvinceStartDate(e.target.value)}
                        className="max-w-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
                <Button variant="outline" onClick={closeDialog}>
                  Hủy
                </Button>
                <Button
                  className="bg-[var(--brand-moss)] hover:bg-[var(--brand-olive)]"
                  onClick={() => {
                    let formData: any = {};
                    
                    if (activeType === "import") {
                      formData = { 
                        province: importProvince, 
                        date: importDate, 
                        rows: importRows.filter(row => row.supplier && row.quantity),
                        totalQuantity: totalImportQuantity
                      };
                    } else if (activeType === "export") {
                      formData = { 
                        province: exportProvince, 
                        date: exportDate, 
                        rows: exportRows.filter(row => row.distributor && row.quantity),
                        totalQuantity: totalExportQuantity
                      };
                    } else if (activeType === "adjust-import") {
                      formData = { 
                        supplier: adjustImportSupplier, 
                        province: adjustImportProvince, 
                        startDate: adjustImportStartDate,
                        type: adjustImportType, 
                        amount: adjustImportAmount, 
                        note: adjustImportNote 
                      };
                      if (adjustImportProvince && adjustImportStartDate && Number(adjustImportAmount) > 0) {
                        addStockAdjustment({
                          id: crypto.randomUUID(),
                          type: "adjust-import",
                          provinceId: adjustImportProvince,
                          startDate: adjustImportStartDate,
                          adjustType: adjustImportType === "decrease" ? "decrease" : "increase",
                          amount: Number(adjustImportAmount),
                        });
                      }
                    } else if (activeType === "adjust-export") {
                      formData = { 
                        distributor: adjustExportDistributor, 
                        province: adjustExportProvince, 
                        startDate: adjustExportStartDate,
                        type: adjustExportType, 
                        amount: adjustExportAmount, 
                        note: adjustExportNote 
                      };
                      if (adjustExportProvince && adjustExportStartDate && Number(adjustExportAmount) > 0) {
                        addStockAdjustment({
                          id: crypto.randomUUID(),
                          type: "adjust-export",
                          provinceId: adjustExportProvince,
                          startDate: adjustExportStartDate,
                          adjustType: adjustExportType === "decrease" ? "decrease" : "increase",
                          amount: Number(adjustExportAmount),
                        });
                      }
                    } else if (activeType === "adjust-rate") {
                      formData = { newValue: rateNewValue, startDate: rateStartDate, note: rateNote };
                      if (rateStartDate && Number(rateNewValue) > 0) {
                        addRateAdjustment({
                          id: crypto.randomUUID(),
                          startDate: rateStartDate,
                          rate: Number(rateNewValue),
                        });
                      }
                    } else if (activeType === "create-week") {
                      formData = { startDate: newWeekStartDate };
                    }
                    
                    console.log('Saving adjustment:', activeType, formData);
                    closeDialog();
                  }}
                >
                  Lưu thay đổi
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <div className="flex gap-4">
          {/* Tuần làm việc */}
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

          {/* Đài */}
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

        {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8 mt-10">
        {inventoryStats.map((stat) => (
          <Card key={stat.label} className="app-summary-card p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="app-summary-label mb-1">{stat.label}</p>
                <p className={`app-summary-value mb-1 ${stat.valueClass}`}>{stat.value}</p>
                <p className="app-text-sm text-[var(--brand-muted)]">{stat.subtitle}</p>
              </div>
              <div className={`${stat.iconBg} p-3 rounded-lg`}>
                <stat.icon className={`size-6 ${stat.iconColor}`} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Table by Date */}
      <div className="space-y-6">
        {sortedDates.map((date) => {
          const dayItems = groupedByDate[date] ?? [];
          const hasData = dayItems.length > 0;
          const totalImport = dayItems.reduce((sum, row) => sum + row.metrics.slNhap, 0);
          const totalSold = dayItems.reduce((sum, row) => sum + row.metrics.slGiao, 0);
          const isBalanced = hasData && totalImport === totalSold;
          const hasAdjustment = adjustmentDateSet.has(date);

          return (
            <Card key={date} className="app-surface">
              <div className="p-4 border-b border-slate-200 bg-slate-50">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg text-slate-900">{formatDate(date)}</h3>
                  <div className="flex items-center gap-6 text-sm">
                    <div>
                      <span className="app-text-sm text-slate-600">Điều tiết: </span>
                      <span className={hasAdjustment ? "text-[var(--brand-clay)] font-medium" : "text-slate-700"}>
                        {hasAdjustment ? "Có điều tiết" : "Không điều tiết"}
                      </span>
                    </div>
                    <div>
                      <span className="app-text-sm text-slate-600">Nhận: </span>
                      <span className="text-slate-900">{totalImport.toLocaleString('vi-VN')}</span>
                    </div>
                    <div>
                      <span className="app-text-sm text-slate-600">Giao: </span>
                      <span className="text-slate-900">{totalSold.toLocaleString('vi-VN')}</span>
                    </div>
                    <div className={`px-2 py-1 rounded text-xs ${
                      !hasData
                        ? 'bg-slate-200 text-slate-600'
                        : isBalanced
                        ? 'bg-[var(--brand-olive)]/15 text-[var(--brand-olive)]'
                        : 'bg-[var(--brand-clay)]/15 text-[var(--brand-clay)]'
                    }`}>
                      {!hasData ? 'Chưa có dữ liệu' : isBalanced ? 'Khớp' : 'Chưa khớp'}
                    </div>
                  </div>
                </div>
              </div>
              <div className="px-6">
              <Table className="app-table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Đài</TableHead>
                    <TableHead className="text-right">SL Nhận</TableHead>
                    <TableHead className="text-right">SL Giao</TableHead>
                    <TableHead className="text-right">Trạng thái</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {!hasData && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-slate-500 py-6">
                        Chưa có dữ liệu cho ngày này
                      </TableCell>
                    </TableRow>
                  )}
                  {dayItems.map(({ item, metrics }) => {
                    const difference = metrics.slNhap - metrics.slGiao;
                    const isBalanced = difference === 0;
                    const rowKey = item.id;
                    const isExpanded = !!expandedRows[rowKey];

                    const provinceTickets = mockCustomerTickets.filter(
                      (ticket) => ticket.provinceId === item.provinceId && ticket.date === item.date
                    );

                    const retailRows = Object.values(
                      provinceTickets
                        .filter((ticket) => mockCustomers.find((c) => c.id === ticket.customerId)?.type === "retail")
                        .reduce((acc, ticket) => {
                          const customerName = mockCustomers.find((c) => c.id === ticket.customerId)?.name ?? ticket.customerId;
                          if (!acc[customerName]) acc[customerName] = { name: customerName, quantity: 0 };
                          acc[customerName].quantity += ticket.quantity;
                          return acc;
                        }, {} as Record<string, { name: string; quantity: number }>)
                    ).sort((a, b) => b.quantity - a.quantity);

                    const wholesaleRows = Object.values(
                      provinceTickets
                        .filter((ticket) => mockCustomers.find((c) => c.id === ticket.customerId)?.type === "wholesale")
                        .reduce((acc, ticket) => {
                          const customerName = mockCustomers.find((c) => c.id === ticket.customerId)?.name ?? ticket.customerId;
                          if (!acc[customerName]) acc[customerName] = { name: customerName, quantity: 0 };
                          acc[customerName].quantity += ticket.quantity;
                          return acc;
                        }, {} as Record<string, { name: string; quantity: number }>)
                    ).sort((a, b) => b.quantity - a.quantity);

                    const receiveRows = [
                      { name: "Công ty", quantity: metrics.slKhoCompany },
                      ...wholesaleRows,
                    ];

                    const retailTotal = retailRows.reduce((sum, row) => sum + row.quantity, 0);
                    const wholesaleTotal = wholesaleRows.reduce((sum, row) => sum + row.quantity, 0);
                    const receiveBaseTotal = receiveRows.reduce((sum, row) => sum + row.quantity, 0);
                    const giaoBaseTotal = retailTotal + wholesaleTotal;

                    // Điều tiết hiển thị theo phần chênh giữa SL đã tính và SL kho gốc.
                    const receiveAdjust = metrics.slNhap - receiveBaseTotal;
                    const giaoAdjust = metrics.slGiao - giaoBaseTotal;

                    const totalNhanWithAdjust = receiveBaseTotal + receiveAdjust;
                    const totalGiaoWithAdjust = giaoBaseTotal + giaoAdjust;

                    const maxGiaoRows = Math.max(1, retailRows.length, wholesaleRows.length);
                    
                    return (
                      <>
                        <TableRow
                          key={item.id}
                          className="cursor-pointer hover:bg-slate-50"
                          onClick={() =>
                            setExpandedRows((prev) => ({
                              ...prev,
                              [rowKey]: !prev[rowKey],
                            }))
                          }
                        >
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {isExpanded ? (
                                <ChevronDown className="size-4 text-slate-500" />
                              ) : (
                                <ChevronRight className="size-4 text-slate-500" />
                              )}
                              {getProvinceName(item.provinceId)}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            {metrics.slNhap.toLocaleString('vi-VN')}
                          </TableCell>
                          <TableCell className="text-right">
                            {metrics.slGiao.toLocaleString('vi-VN')}
                          </TableCell>
                          <TableCell className="text-right">
                            {isBalanced ? (
                              <span className="text-green-600 font-medium">Khớp</span>
                            ) : (
                              <span className={`font-medium ${difference > 0 ? 'text-orange-600' : 'text-red-600'}`}>
                                Chênh lệch {difference > 0 ? '+' : ''}{difference}
                              </span>
                            )}
                          </TableCell>
                        </TableRow>

                        {isExpanded && (
                          <TableRow>
                            <TableCell colSpan={4} className="bg-slate-50/70">
                              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 py-2">
                                <div className="app-surface overflow-hidden">
                                  <div className="px-3 py-2 border-b bg-slate-100 font-semibold text-slate-700">Bảng Giao</div>
                                  <Table className="app-table">
                                    <TableHeader>
                                      {hasAdjustment ? (
                                        <TableRow>
                                          <TableHead>KH Lẻ</TableHead>
                                          <TableHead className="text-right">SL Kho</TableHead>
                                          <TableHead className="text-right">SL Điều tiết</TableHead>
                                          <TableHead>KH Sỉ</TableHead>
                                          <TableHead className="text-right">SL Kho</TableHead>
                                          <TableHead className="text-right">SL Điều tiết</TableHead>
                                        </TableRow>
                                      ) : (
                                        <TableRow>
                                          <TableHead>KH Lẻ</TableHead>
                                          <TableHead className="text-right">SL Kho</TableHead>
                                          <TableHead>KH Sỉ</TableHead>
                                          <TableHead className="text-right">SL Kho</TableHead>
                                        </TableRow>
                                      )}
                                    </TableHeader>
                                    <TableBody>
                                      {Array.from({ length: maxGiaoRows }).map((_, idx) => {
                                        const retail = retailRows[idx];
                                        const wholesale = wholesaleRows[idx];
                                        if (hasAdjustment) {
                                          return (
                                            <TableRow key={`${rowKey}-giao-${idx}`}>
                                              <TableCell>{retail?.name ?? "—"}</TableCell>
                                              <TableCell className="text-right">{retail ? retail.quantity.toLocaleString("vi-VN") : "—"}</TableCell>
                                              <TableCell className="text-right text-slate-500">—</TableCell>
                                              <TableCell>{wholesale?.name ?? "—"}</TableCell>
                                              <TableCell className="text-right">{wholesale ? wholesale.quantity.toLocaleString("vi-VN") : "—"}</TableCell>
                                              <TableCell className="text-right text-slate-500">—</TableCell>
                                            </TableRow>
                                          );
                                        }

                                        return (
                                          <TableRow key={`${rowKey}-giao-${idx}`}>
                                            <TableCell>{retail?.name ?? "—"}</TableCell>
                                            <TableCell className="text-right">{retail ? retail.quantity.toLocaleString("vi-VN") : "—"}</TableCell>
                                            <TableCell>{wholesale?.name ?? "—"}</TableCell>
                                            <TableCell className="text-right">{wholesale ? wholesale.quantity.toLocaleString("vi-VN") : "—"}</TableCell>
                                          </TableRow>
                                        );
                                      })}
                                      {hasAdjustment ? (
                                        <TableRow className="bg-slate-100 font-semibold">
                                          <TableCell>Tổng</TableCell>
                                          <TableCell className="text-right">{retailTotal.toLocaleString("vi-VN")}</TableCell>
                                          <TableCell className={`text-right ${giaoAdjust === 0 ? "text-slate-600" : giaoAdjust > 0 ? "text-green-700" : "text-red-700"}`}>
                                            {giaoAdjust > 0 ? "+" : ""}{giaoAdjust.toLocaleString("vi-VN")}
                                          </TableCell>
                                          <TableCell>Tổng</TableCell>
                                          <TableCell className="text-right">{wholesaleTotal.toLocaleString("vi-VN")}</TableCell>
                                          <TableCell className="text-right text-slate-600">0</TableCell>
                                        </TableRow>
                                      ) : (
                                        <TableRow className="bg-slate-100 font-semibold">
                                          <TableCell>Tổng</TableCell>
                                          <TableCell className="text-right">{retailTotal.toLocaleString("vi-VN")}</TableCell>
                                          <TableCell>Tổng</TableCell>
                                          <TableCell className="text-right">{wholesaleTotal.toLocaleString("vi-VN")}</TableCell>
                                        </TableRow>
                                      )}
                                      <TableRow className="bg-slate-100 font-semibold">
                                        <TableCell colSpan={hasAdjustment ? 5 : 3}>Tổng Giao</TableCell>
                                        <TableCell className="text-right">{totalGiaoWithAdjust.toLocaleString("vi-VN")}</TableCell>
                                      </TableRow>
                                    </TableBody>
                                  </Table>
                                </div>

                                <div className="app-surface overflow-hidden">
                                  <div className="px-3 py-2 border-b bg-slate-100 font-semibold text-slate-700">Bảng Nhận</div>
                                  <Table className="app-table">
                                    <TableHeader>
                                      {hasAdjustment ? (
                                        <TableRow>
                                          <TableHead>NCC</TableHead>
                                          <TableHead className="text-right">SL Kho</TableHead>
                                          <TableHead className="text-right">SL Điều tiết</TableHead>
                                        </TableRow>
                                      ) : (
                                        <TableRow>
                                          <TableHead>NCC</TableHead>
                                          <TableHead className="text-right">SL Kho</TableHead>
                                        </TableRow>
                                      )}
                                    </TableHeader>
                                    <TableBody>
                                      {receiveRows.map((row, idx) =>
                                        hasAdjustment ? (
                                          <TableRow key={`${rowKey}-nhan-${idx}`}>
                                            <TableCell>{row.name}</TableCell>
                                            <TableCell className="text-right">{row.quantity.toLocaleString("vi-VN")}</TableCell>
                                            <TableCell className="text-right text-slate-500">—</TableCell>
                                          </TableRow>
                                        ) : (
                                          <TableRow key={`${rowKey}-nhan-${idx}`}>
                                            <TableCell>{row.name}</TableCell>
                                            <TableCell className="text-right">{row.quantity.toLocaleString("vi-VN")}</TableCell>
                                          </TableRow>
                                        )
                                      )}
                                      {hasAdjustment ? (
                                        <TableRow className="bg-slate-100 font-semibold">
                                          <TableCell>Tổng</TableCell>
                                          <TableCell className="text-right">{receiveBaseTotal.toLocaleString("vi-VN")}</TableCell>
                                          <TableCell className={`text-right ${receiveAdjust === 0 ? "text-slate-600" : receiveAdjust > 0 ? "text-green-700" : "text-red-700"}`}>
                                            {receiveAdjust > 0 ? "+" : ""}{receiveAdjust.toLocaleString("vi-VN")}
                                          </TableCell>
                                        </TableRow>
                                      ) : (
                                        <TableRow className="bg-slate-100 font-semibold">
                                          <TableCell>Tổng</TableCell>
                                          <TableCell className="text-right">{receiveBaseTotal.toLocaleString("vi-VN")}</TableCell>
                                        </TableRow>
                                      )}
                                      <TableRow className="bg-slate-100 font-semibold">
                                        <TableCell colSpan={hasAdjustment ? 2 : 1}>Tổng Nhận</TableCell>
                                        <TableCell className="text-right">{totalNhanWithAdjust.toLocaleString("vi-VN")}</TableCell>
                                      </TableRow>
                                    </TableBody>
                                  </Table>
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </>
                    );
                  })}
                </TableBody>
              </Table>
              </div>
            </Card>
          );
        })}
      </div>

      {filteredInventory.length === 0 && (
        <div className="text-center py-12 text-slate-500">
          Không có dữ liệu kho vé
        </div>
      )}
    </div>
  );
}