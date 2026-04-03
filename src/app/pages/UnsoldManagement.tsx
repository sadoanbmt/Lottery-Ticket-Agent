import { useState, useMemo } from "react";
import { Search, TrendingDown, AlertCircle, ArrowDownToLine, ArrowUpFromLine, Save } from "lucide-react";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { mockTicketInventory, mockProvinces, mockCustomers, mockCustomerTickets, mockUnsoldRecords, mockExchangeRates } from "../data/mockData";
import { TicketInventory, CustomerTicket, UnsoldRecord } from "../types";
import { getExchangeRateAt, getUnsoldQuantity, upsertManualUnsoldEntry } from "../data/ledger";

export function UnsoldManagement() {
  const [selectedProvince, setSelectedProvince] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [unsoldInputs, setUnsoldInputs] = useState<Record<string, number>>({});

  // Lọc ngày hợp lệ dựa trên đài đã chọn
  const availableDates = useMemo(() => {
    if (!selectedProvince) return [];
    
    const province = mockProvinces.find(p => p.id === selectedProvince);
    if (!province?.dayOfWeek) return [];
    
    const dates: string[] = [];
    const today = new Date();
    
    // Tạo danh sách ngày trong 30 ngày qua
    for (let i = 0; i < 30; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dayOfWeek = date.getDay();
      
      if (province.dayOfWeek.includes(dayOfWeek)) {
        dates.push(date.toISOString().split('T')[0]);
      }
    }
    
    return dates;
  }, [selectedProvince]);

  // Lấy danh sách NCC (khách hàng sỉ) có giao dịch nhập với đài/ngày đã chọn
  const importCustomers = useMemo(() => {
    if (!selectedProvince || !selectedDate) return [];
    
    return mockCustomers
      .filter(customer => customer.type === 'wholesale')
      .filter(customer => 
        mockCustomerTickets.some(ticket => 
          ticket.customerId === customer.id &&
          ticket.provinceId === selectedProvince &&
          ticket.date === selectedDate
        )
      );
  }, [selectedProvince, selectedDate]);

  // Lấy danh sách NPP (khách hàng lẻ) có giao dịch xuất với đài/ngày đã chọn
  const exportCustomers = useMemo(() => {
    if (!selectedProvince || !selectedDate) return [];
    
    return mockCustomers
      .filter(customer => customer.type === 'retail')
      .filter(customer => 
        mockCustomerTickets.some(ticket => 
          ticket.customerId === customer.id &&
          ticket.provinceId === selectedProvince &&
          ticket.date === selectedDate
        )
      );
  }, [selectedProvince, selectedDate]);

  // Lấy dữ liệu ế hiện tại
  const currentUnsoldData = useMemo(() => {
    if (!selectedProvince || !selectedDate) return [];
    
    return mockUnsoldRecords.filter(record => 
      record.provinceId === selectedProvince && 
      record.date === selectedDate
    );
  }, [selectedProvince, selectedDate]);

  // Tổng ế nhập / bán
  const totalUnsoldImportPairs = useMemo(() => {
    const importCustomerIds = new Set(mockCustomers.filter(c => c.type === 'wholesale').map(c => c.id));
    return currentUnsoldData
      .filter(r => importCustomerIds.has(r.customerId))
      .reduce((sum, r) => sum + r.unsoldQuantity, 0);
  }, [currentUnsoldData]);

  const totalUnsoldSellPairs = useMemo(() => {
    const sellCustomerIds = new Set(mockCustomers.filter(c => c.type === 'retail').map(c => c.id));
    return currentUnsoldData
      .filter(r => sellCustomerIds.has(r.customerId))
      .reduce((sum, r) => sum + r.unsoldQuantity, 0);
  }, [currentUnsoldData]);

  const totalUnsoldImportPairsNew = useMemo(() => {
    return importCustomers.reduce((sum, customer) => {
      const changed = unsoldInputs[customer.id];
      return sum + (typeof changed === 'number' ? changed : 0);
    }, 0);
  }, [importCustomers, unsoldInputs]);

  const totalUnsoldSellPairsNew = useMemo(() => {
    return exportCustomers.reduce((sum, customer) => {
      const changed = unsoldInputs[customer.id];
      return sum + (typeof changed === 'number' ? changed : 0);
    }, 0);
  }, [exportCustomers, unsoldInputs]);

  const getExchangeRateForDate = (dateStr: string) => getExchangeRateAt(dateStr);

  const totalUnsoldImportValue = totalUnsoldImportPairs * getExchangeRateForDate(selectedDate);
  const totalUnsoldSellValue = totalUnsoldSellPairs * getExchangeRateForDate(selectedDate);

  const totalUnsoldImportValueNew = totalUnsoldImportPairsNew * getExchangeRateForDate(selectedDate);
  const totalUnsoldSellValueNew = totalUnsoldSellPairsNew * getExchangeRateForDate(selectedDate);

  const handleUnsoldChange = (customerId: string, value: number) => {
    setUnsoldInputs(prev => ({
      ...prev,
      [customerId]: value
    }));
  };

  const handleSave = () => {
    if (!selectedProvince || !selectedDate) return;

    [...importCustomers, ...exportCustomers].forEach((customer) => {
      const qty = unsoldInputs[customer.id] ?? getUnsoldQuantity(customer.id, selectedProvince, selectedDate);
      upsertManualUnsoldEntry({
        customerId: customer.id,
        provinceId: selectedProvince,
        date: selectedDate,
        quantity: Math.max(0, qty || 0),
      });
    });

    console.log("Saved manual unsold entries", { selectedProvince, selectedDate, unsoldInputs });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const dayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    const dayOfWeek = dayNames[date.getDay()];
    return `${dayOfWeek}, ${date.toLocaleDateString("vi-VN")}`;
  };

  return (
    <div className="px-4 sm:px-8 py-8 max-w-[1200px] mx-auto">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="app-page-title mb-2 text-[1.82rem] tracking-[0.005em]">Quản lý Ế</h1>
            <p className="app-page-subtitle">Quản lý số lượng vé ế theo khách hàng</p>
          </div>
        </div>

        {/* Bộ lọc */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Chọn đài</label>
            <Select value={selectedProvince} onValueChange={setSelectedProvince}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn đài" />
              </SelectTrigger>
              <SelectContent>
                {mockProvinces.map((province) => (
                  <SelectItem key={province.id} value={province.id}>
                    {province.name} ({province.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Chọn ngày</label>
            <Select 
              value={selectedDate} 
              onValueChange={setSelectedDate}
              disabled={!selectedProvince}
            >
              <SelectTrigger>
                <SelectValue placeholder="Chọn ngày" />
              </SelectTrigger>
              <SelectContent>
                {availableDates.map((date) => (
                  <SelectItem key={date} value={date}>
                    {formatDate(date)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-end">
            <Button 
              onClick={handleSave}
              disabled={!selectedProvince || !selectedDate}
              className="w-full bg-[var(--brand-moss)] hover:bg-[var(--brand-olive)]"
            >
              <Save className="size-4 mr-2" />
              Lưu dữ liệu ế
            </Button>
          </div>
        </div>

        {/* Hiển thị thông tin đài/ngày đã chọn */}
        {selectedProvince && selectedDate && (
          <Card className="app-summary-card p-4 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="font-medium text-[var(--brand-moss)]">
                  {mockProvinces.find(p => p.id === selectedProvince)?.name} - {formatDate(selectedDate)}
                </h3>
                <p className="app-text-sm text-[var(--brand-muted)]">
                  Công ty liên quan: {importCustomers.length} | Đại lý liên quan: {exportCustomers.length}
                </p>
              </div>
              <div className="text-right">
                <p className="app-summary-label">Tổng ế Nhận</p>
                <p className="app-summary-value">{totalUnsoldImportPairsNew.toLocaleString('vi-VN')}</p>
                <p className="app-summary-label">Tổng ế Giao</p>
                <p className="app-summary-value">{totalUnsoldSellPairsNew.toLocaleString('vi-VN')}</p>

                <p className="app-summary-label">Trạng thái</p>
                <p
                  className={`app-summary-value ${
                    totalUnsoldImportPairsNew === totalUnsoldSellPairsNew
                      ? 'text-[var(--brand-olive)]'
                      : 'text-[var(--brand-clay)]'
                  }`}
                >
                  {totalUnsoldImportPairsNew === totalUnsoldSellPairsNew ? 'Khớp' : `Lệch ${Math.abs(totalUnsoldImportPairsNew - totalUnsoldSellPairsNew).toLocaleString('vi-VN')}`}
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Tabs cho Danh sách Nhập/Xuất */}
        {selectedProvince && selectedDate && (
          <Tabs defaultValue="import" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="import" className="flex items-center gap-2">
                <ArrowDownToLine className="size-4" />
                Danh sách Ế Nhận
              </TabsTrigger>
              <TabsTrigger value="export" className="flex items-center gap-2">
                <ArrowUpFromLine className="size-4" />
                Danh sách Ế Giao
              </TabsTrigger>
            </TabsList>

            <TabsContent value="import" className="mt-6">
              <Card className="app-surface">
                <div className="p-4 border-b">
                  <h3 className="font-medium">Danh sách nhà cung cấp</h3>
                </div>
                <Table className="app-table table-fixed w-full mt-4 mb-4">
                  <TableHeader>
                    <TableRow>
                        <TableHead className="w-40 text-center p-1">Tên NCC</TableHead>
                        <TableHead className="w-32 text-center p-1">SL Nhận</TableHead>
                        <TableHead className="w-24 text-center p-1">SL Ế</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {importCustomers.map((customer) => {
                      const customerTickets = mockCustomerTickets.filter(t => 
                        t.customerId === customer.id &&
                        t.provinceId === selectedProvince &&
                        t.date === selectedDate
                      );
                      const totalImportPairs = customerTickets.reduce((sum, t) => sum + t.quantity, 0);

                      const unsoldValue = unsoldInputs[customer.id] ?? getUnsoldQuantity(customer.id, selectedProvince, selectedDate);
                      return (
                        <TableRow key={customer.id}>
                          <TableCell className="text-center">{customer.name}</TableCell>
                          <TableCell className="text-center">{totalImportPairs.toLocaleString('vi-VN')}</TableCell>
                          <TableCell className="text-center p-1">
                            <Input
                              type="number"
                              min={0}
                              value={unsoldValue ?? ""}
                              onChange={(e) => handleUnsoldChange(customer.id, e.target.value === "" ? undefined : Number(e.target.value))}
                              className="w-24 text-center mx-auto"
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {importCustomers.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8 text-slate-500">
                          Không có NCC nào có giao dịch nhập với đài này trong ngày đã chọn
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>

            <TabsContent value="export" className="mt-6">
              <Card className="app-surface">
                <div className="p-4 border-b">
                  <h3 className="font-medium">Danh sách nhà phân phối</h3>
                </div>
                <Table className="app-table table-fixed w-full mt-4 mb-4">
                  <TableHeader>
                    <TableRow>
                        <TableHead className="w-40 text-center p-1">Tên NPP</TableHead>
                        <TableHead className="w-32 text-center p-1">SL Giao</TableHead>
                        <TableHead className="w-24 text-center p-1">SL Ế</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {exportCustomers.map((customer) => {
                      const customerTickets = mockCustomerTickets.filter(t => 
                        t.customerId === customer.id &&
                        t.provinceId === selectedProvince &&
                        t.date === selectedDate
                      );
                      const totalSoldPairs = customerTickets.reduce((sum, t) => sum + (t.quantity - t.unsold), 0);

                      const unsoldValue = unsoldInputs[customer.id] ?? getUnsoldQuantity(customer.id, selectedProvince, selectedDate);
                      return (
                        <TableRow key={customer.id}>
                          <TableCell className="text-center">{customer.name}</TableCell>
                          <TableCell className="text-center">{totalSoldPairs.toLocaleString('vi-VN')}</TableCell>
                          <TableCell className="text-center p-1">
                            <Input
                              type="number"
                              min={0}
                              value={unsoldValue ?? ""}
                              onChange={(e) => handleUnsoldChange(customer.id, e.target.value === "" ? undefined : Number(e.target.value))}
                              className="w-24 text-center mx-auto"
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {exportCustomers.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8 text-slate-500">
                          Không có NPP nào có giao dịch xuất với đài này trong ngày đã chọn
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>
          </Tabs>
        )}

        {!selectedProvince && (
          <Card className="app-surface p-8 text-center">
            <AlertCircle className="size-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">Chọn đài để bắt đầu</h3>
            <p className="text-slate-600">Vui lòng chọn đài trước, sau đó chọn ngày để xem danh sách NCC/NPP liên quan.</p>
          </Card>
        )}
      </div>
    </div>
  );
}
