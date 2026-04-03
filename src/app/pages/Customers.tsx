import { useState } from "react";
import { Plus, Search, Edit, Trash2, X } from "lucide-react";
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
  DialogTrigger,
} from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { mockCustomers } from "../data/mockData";
import { Customer } from "../types";

// Interface cho Cử trong tuần
interface WeekSession {
  id: string;
  date: string;
}

export function Customers() {
  const [customers] = useState<Customer[]>(mockCustomers);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<"all" | "wholesale" | "retail">("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [sessionDates, setSessionDates] = useState<WeekSession[]>([]);

  const addSessionDate = () => {
    const today = new Date().toISOString().split("T")[0];
    setSessionDates([...sessionDates, { id: crypto.randomUUID(), date: today }]);
  };

  const removeSessionDate = (id: string) => {
    setSessionDates(sessionDates.filter((session) => session.id !== id));
  };

  const updateSessionDate = (id: string, newDate: string) => {
    setSessionDates(
      sessionDates.map((session) =>
        session.id === id ? { ...session, date: newDate } : session
      )
    );
  };

  const handleOpenDialog = () => {
    setSessionDates([]);
    setIsDialogOpen(true);
  };

  const filteredCustomers = customers.filter((customer) => {
    const matchesSearch =
      customer.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === "all" || customer.type === filterType;
    return matchesSearch && matchesType;
  });

  const weekDays = [
    { value: 0, label: "Chủ nhật" },
    { value: 1, label: "Thứ 2" },
    { value: 2, label: "Thứ 3" },
    { value: 3, label: "Thứ 4" },
    { value: 4, label: "Thứ 5" },
    { value: 5, label: "Thứ 6" },
    { value: 6, label: "Thứ 7" },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl text-slate-900 mb-2">Quản lý NCC/NPP</h1>
            <p className="text-slate-600">Danh sách Nhà cung cấp và Nhà phân phối</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700" onClick={handleOpenDialog}>
                <Plus className="size-4 mr-2" />
                Thêm khách hàng
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Thêm khách hàng mới</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Tên khách hàng *</Label>
                  <Input id="name" placeholder="Nguyễn Văn A" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="type">Loại khách hàng *</Label>
                  <Select defaultValue="wholesale">
                    <SelectTrigger id="type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="wholesale">Khách hàng Sỉ</SelectItem>
                      <SelectItem value="retail">Khách hàng Lẻ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Số điện thoại</Label>
                  <Input id="phone" placeholder="0901234567" />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label htmlFor="address">Địa chỉ</Label>
                  <Input id="address" placeholder="Quận 1, TP.HCM" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="weekStart">Ngày bắt đầu tuần</Label>
                  <Select defaultValue="1">
                    <SelectTrigger id="weekStart">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {weekDays.map((day) => (
                        <SelectItem key={day.value} value={day.value.toString()}>
                          {day.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Cử trong tuần */}
              <div className="mt-6 border-t pt-4">
                <div className="flex items-center justify-between mb-4">
                  <Label className="text-base">Cử trong tuần</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addSessionDate}
                  >
                    <Plus className="size-4 mr-1" />
                    Thêm cử
                  </Button>
                </div>

                {sessionDates.length === 0 ? (
                  <div className="text-center py-8 text-slate-500 text-sm bg-slate-50 rounded-lg">
                    Chưa có cử nào. Nhấn "Thêm cử" để thêm ngày giao dịch.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-60 overflow-y-auto">
                    {sessionDates.map((session, index) => {
                      const sessionDate = new Date(session.date);
                      const dayName = weekDays.find(d => d.value === sessionDate.getDay())?.label;
                      
                      return (
                        <div 
                          key={session.id}
                          className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                        >
                          <div className="flex items-center gap-3 flex-1">
                            <Input
                              type="date"
                              value={session.date}
                              onChange={(e) => updateSessionDate(session.id, e.target.value)}
                              className="w-40"
                            />
                            <span className="text-sm text-slate-500">
                              {dayName}
                            </span>
                          </div>

                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => removeSessionDate(session.id)}
                          >
                            <X className="size-4" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Hủy
                </Button>
                <Button
                  className="bg-blue-600 hover:bg-blue-700"
                  onClick={() => {
                    console.log('Saving customer with sessions:', sessionDates);
                    setIsDialogOpen(false);
                  }}
                >
                  Thêm khách hàng
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <div className="flex gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <Input
              placeholder="Tìm kiếm theo tên hoặc mã..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={filterType} onValueChange={(value: any) => setFilterType(value)}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả</SelectItem>
              <SelectItem value="wholesale">Khách hàng Sỉ</SelectItem>
              <SelectItem value="retail">Khách hàng Lẻ</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      <Card className="p-6">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tên khách hàng</TableHead>
              <TableHead>Loại</TableHead>
              <TableHead>Số điện thoại</TableHead>
              <TableHead>Địa chỉ</TableHead>
              <TableHead>Ngày tạo</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCustomers.map((customer) => (
              <TableRow key={customer.id}>
                <TableCell>{customer.name}</TableCell>
                <TableCell>
                  <span
                    className={`px-2 py-1 rounded text-xs ${
                      customer.type === "wholesale"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-green-50 text-green-700"
                    }`}
                  >
                    {customer.type === "wholesale" ? "Sỉ" : "Lẻ"}
                  </span>
                </TableCell>
                <TableCell className="text-slate-600">{customer.phone || "—"}</TableCell>
                <TableCell className="text-slate-600">{customer.address || "—"}</TableCell>
                <TableCell className="text-slate-600">
                  {new Date(customer.createdAt).toLocaleDateString("vi-VN")}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm">
                      <Edit className="size-4" />
                    </Button>
                    <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* Dialog Quản lý Cử trong tuần */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Quản lý Cử trong tuần
            </DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            <div className="space-y-3">
              {sessionDates.map((session) => {
                const sessionDate = new Date(session.date);
                const dayName = weekDays.find(d => d.value === sessionDate.getDay())?.label;
                
                return (
                  <div 
                    key={session.id}
                    className="flex items-center gap-4 p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex-shrink-0 w-20">
                      <span className="text-sm font-medium text-slate-900">
                        Cử {sessionDates.indexOf(session) + 1}
                      </span>
                    </div>
                    
                    <div className="flex-1">
                      <Label htmlFor={`date-${session.id}`} className="text-sm text-slate-600">
                        Chọn ngày:
                      </Label>
                    </div>

                    <div className="flex items-center gap-2">
                      <Input
                        id={`date-${session.id}`}
                        type="date"
                        value={session.date}
                        onChange={(e) => updateSessionDate(session.id, e.target.value)}
                        className="w-40"
                      />
                      <span className="text-sm text-slate-500 w-24">
                        ({dayName})
                      </span>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:text-red-700"
                      onClick={() => removeSessionDate(session.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <Button
                variant="outline"
                onClick={() => addSessionDate()}
              >
                Thêm cử
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700"
                onClick={() => {
                  // Lưu cử trong tuần
                  console.log("Saving week sessions:", sessionDates);
                  setIsDialogOpen(false);
                }}
              >
                Lưu cử trong tuần
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {filteredCustomers.length === 0 && (
        <div className="text-center py-12 text-slate-500">
          Không tìm thấy khách hàng nào
        </div>
      )}
    </div>
  );
}