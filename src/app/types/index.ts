export type CustomerType = 'wholesale' | 'retail';

export interface Customer {
  id: string;
  code: string;
  name: string;
  type: CustomerType;
  phone?: string;
  address?: string;
  weekStartDay?: number; // 0-6, 0 = Chủ nhật
  createdAt: string;
}

export interface Company {
  id: string;
  code: string;
  name: string;
  phone?: string;
  address?: string;
}

export interface Province {
  id: string;
  code: string;
  name: string;
  dayOfWeek?: number[]; // 0 = Chủ nhật, 1 = Thứ 2, ..., 6 = Thứ 7
}

export interface ExchangeRate {
  id: string;
  startDate: string;
  endDate?: string; // null = vô hạn
  rate: number; // đ/cặp
  note?: string;
}

export interface TicketInventory {
  id: string;
  provinceId: string;
  date: string;
  quantityImport: number;
  quantitySold: number;
  unsoldQuantity: number; // Số lượng ế
}

export interface CustomerTicket {
  id: string;
  customerId: string;
  provinceId: string;
  date: string;
  quantity: number;
  quantityDiff: number; // Số lượng chênh lệch
  unsold: number; // Ế
  unsoldDiff: number; // Ế chênh lệch
  price: number; // Giá bán/giao
  totalAmount: number; // Thành tiền
  dayOfWeek: string; // Thứ
}

export interface UnsoldRecord {
  id: string;
  customerId: string;
  provinceId: string;
  date: string;
  unsoldQuantity: number;
  exchangeRate: number;
  totalValue: number;
  note?: string;
}

export interface PaymentSlip {
  id: string;
  customerId: string;
  weekStartDate: string;
  weekEndDate: string;
  totalDelivered: number;
  totalReceived: number;
  difference: number;
  status: 'balanced' | 'owed' | 'overpaid';
  paymentDate?: string;
  note?: string;
}

export interface DebtCalculation {
  customerId: string;
  customerName: string;
  customerType: CustomerType;
  provinceId: string;
  provinceName: string;
  totalConvertedValue: number; // Tổng giá trị quy đổi
  unsoldQuantity: number; // Số lượng ế
  priceGiven: number; // Giá giao
  priceReceived: number; // Giá nhận
  amountGiven: number; // Thành tiền giao
  amountReceived: number; // Thành tiền nhận
  difference: number; // Đào bù/Đào dư
  weekStart: string;
  weekEnd: string;
}