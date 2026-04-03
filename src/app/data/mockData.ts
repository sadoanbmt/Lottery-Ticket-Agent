import { Customer, Province, TicketInventory, CustomerTicket, ExchangeRate, PaymentSlip, UnsoldRecord } from "../types";

// Interface dùng chung cho Quản lý Công ty và Công nợ Công ty
export interface CompanyRecord {
  id: string;
  code: string;
  name: string;
  abbreviation: string;
  representative: string;
  provinceId: string;
  quantity?: number;
  price?: number;
}

export const mockCompanies: CompanyRecord[] = [
  { id: 'c1',  code: 'CT-S001', name: 'Công ty XSKT TP. Hồ Chí Minh',   abbreviation: 'XSKT TP.HCM', representative: 'Nguyễn Văn An',   provinceId: '1'  },
  { id: 'c2',  code: 'CT-S002', name: 'Công ty XSKT Đồng Tháp',          abbreviation: 'XSKT ĐT',     representative: 'Trần Thị Bình',   provinceId: '2'  },
  { id: 'c3',  code: 'CT-S003', name: 'Công ty XSKT Cà Mau',             abbreviation: 'XSKT CM',     representative: 'Lê Văn Cường',    provinceId: '3'  },
  { id: 'c4',  code: 'CT-S004', name: 'Công ty XSKT Bến Tre',            abbreviation: 'XSKT BT',     representative: 'Phạm Thị Dung',   provinceId: '4'  },
  { id: 'c5',  code: 'CT-S005', name: 'Công ty XSKT Bà Rịa - Vũng Tàu', abbreviation: 'XSKT VT',     representative: 'Hoàng Văn Em',    provinceId: '5'  },
  { id: 'c6',  code: 'CT-S006', name: 'Công ty XSKT Bạc Liêu',           abbreviation: 'XSKT BL',     representative: 'Ngô Thị Phương',  provinceId: '6'  },
  { id: 'c7',  code: 'CT-S007', name: 'Công ty XSKT Đồng Nai',           abbreviation: 'XSKT ĐN',     representative: 'Vũ Văn Giang',    provinceId: '7'  },
  { id: 'c8',  code: 'CT-S008', name: 'Công ty XSKT Cần Thơ',            abbreviation: 'XSKT CT',     representative: 'Đỗ Thị Hoa',     provinceId: '8'  },
  { id: 'c9',  code: 'CT-S009', name: 'Công ty XSKT Sóc Trăng',          abbreviation: 'XSKT ST',     representative: 'Bùi Văn Khánh',   provinceId: '9'  },
  { id: 'c10', code: 'CT-S010', name: 'Công ty XSKT Tây Ninh',           abbreviation: 'XSKT TN',     representative: 'Lý Thị Lan',     provinceId: '10' },
  { id: 'c11', code: 'CT-S011', name: 'Công ty XSKT An Giang',           abbreviation: 'XSKT AG',     representative: 'Đinh Văn Minh',   provinceId: '11' },
  { id: 'c12', code: 'CT-S012', name: 'Công ty XSKT Bình Thuận',         abbreviation: 'XSKT BTh',    representative: 'Phan Thị Nga',    provinceId: '12' },
  { id: 'c13', code: 'CT-S013', name: 'Công ty XSKT Vĩnh Long',          abbreviation: 'XSKT VL',     representative: 'Trương Văn Oanh', provinceId: '13' },
  { id: 'c14', code: 'CT-S014', name: 'Công ty XSKT Bình Dương',         abbreviation: 'XSKT BD',     representative: 'Cao Thị Phúc',   provinceId: '14' },
  { id: 'c15', code: 'CT-S015', name: 'Công ty XSKT Trà Vinh',           abbreviation: 'XSKT TV',     representative: 'Dương Văn Quân',  provinceId: '15' },
  { id: 'c16', code: 'CT-S016', name: 'Công ty XSKT TP. Hồ Chí Minh',   abbreviation: 'XSKT TP.HCM', representative: 'Nguyễn Văn An',   provinceId: '16' },
  { id: 'c17', code: 'CT-S017', name: 'Công ty XSKT Long An',            abbreviation: 'XSKT LA',     representative: 'Mai Thị Sương',   provinceId: '17' },
  { id: 'c18', code: 'CT-S018', name: 'Công ty XSKT Bình Phước',         abbreviation: 'XSKT BP',     representative: 'Hà Văn Thắng',    provinceId: '18' },
  { id: 'c19', code: 'CT-S019', name: 'Công ty XSKT Hậu Giang',          abbreviation: 'XSKT HG',     representative: 'Lê Thị Uyên',    provinceId: '19' },
  { id: 'c20', code: 'CT-S020', name: 'Công ty XSKT Tiền Giang',         abbreviation: 'XSKT TG',     representative: 'Trần Văn Việt',   provinceId: '20' },
  { id: 'c21', code: 'CT-S021', name: 'Công ty XSKT Lâm Đồng',          abbreviation: 'XSKT LĐ',     representative: 'Nguyễn Thị Xuân', provinceId: '21' },
];

export const mockProvinces: Province[] = [
  // Thứ 2
  { id: '1', code: 'TP2', name: 'TP Hồ Chí Minh 2', dayOfWeek: [1] },
  { id: '2', code: 'ĐT', name: 'Đồng Tháp', dayOfWeek: [1] },
  { id: '3', code: 'CM', name: 'Cà Mau', dayOfWeek: [1] },
  
  // Thứ 3
  { id: '4', code: 'BT', name: 'Bến Tre', dayOfWeek: [2] },
  { id: '5', code: 'VT', name: 'Vũng Tàu', dayOfWeek: [2] },
  { id: '6', code: 'BL', name: 'Bạc Liêu', dayOfWeek: [2] },
  
  // Thứ 4
  { id: '7', code: 'ĐN', name: 'Đồng Nai', dayOfWeek: [3] },
  { id: '8', code: 'CT', name: 'Cần Thơ', dayOfWeek: [3] },
  { id: '9', code: 'ST', name: 'Sóc Trăng', dayOfWeek: [3] },
  
  // Thứ 5
  { id: '10', code: 'TN', name: 'Tây Ninh', dayOfWeek: [4] },
  { id: '11', code: 'AG', name: 'An Giang', dayOfWeek: [4] },
  { id: '12', code: 'BTh', name: 'Bình Thuận', dayOfWeek: [4] },
  
  // Thứ 6
  { id: '13', code: 'VL', name: 'Vĩnh Long', dayOfWeek: [5] },
  { id: '14', code: 'SB', name: 'Sông Bé', dayOfWeek: [5] },
  { id: '15', code: 'TV', name: 'Trà Vinh', dayOfWeek: [5] },
  
  // Thứ 7
  { id: '16', code: 'TP7', name: "TP Hồ Chí Minh 7", dayOfWeek: [6] },
  { id: '17', code: 'LA', name: 'Long An', dayOfWeek: [6] },
  { id: '18', code: 'BP', name: 'Bình Phước', dayOfWeek: [6] },
  { id: '19', code: 'HG', name: 'Hậu Giang', dayOfWeek: [6] },
  
  // Chủ nhật
  { id: '20', code: 'TG', name: 'Tiền Giang', dayOfWeek: [0] },
  { id: '21', code: 'LĐ', name: 'Kiên Giang', dayOfWeek: [0] },
  { id: '22', code: 'LĐ', name: 'Lâm Đồng', dayOfWeek: [0] },
];

export const mockCustomers: Customer[] = [
  {
    id: '1',
    code: 'KH-S001',
    name: 'Nguyễn Văn A',
    type: 'wholesale',
    phone: '0901234567',
    address: 'Quận 1, TP.HCM',
    weekStartDay: 1, // Thứ 2
    createdAt: '2024-01-15',
  },
  {
    id: '2',
    code: 'KH-S002',
    name: 'Trần Thị B',
    type: 'wholesale',
    phone: '0912345678',
    address: 'Quận 3, TP.HCM',
    weekStartDay: 1,
    createdAt: '2024-01-20',
  },
  {
    id: '3',
    code: 'KH-L001',
    name: 'Lê Văn C',
    type: 'retail',
    phone: '0923456789',
    address: 'Quận 5, TP.HCM',
    weekStartDay: 1,
    createdAt: '2024-02-01',
  },
  {
    id: '4',
    code: 'KH-L002',
    name: 'Phạm Thị D',
    type: 'retail',
    phone: '0934567890',
    address: 'Quận 7, TP.HCM',
    weekStartDay: 1,
    createdAt: '2024-02-05',
  },
  {
    id: '5',
    code: 'KH-S003',
    name: 'Hoàng Văn E',
    type: 'wholesale',
    phone: '0945678901',
    address: 'Quận 10, TP.HCM',
    weekStartDay: 2, // Thứ 3
    createdAt: '2024-02-10',
  },
];

export const mockExchangeRates: ExchangeRate[] = [
  {
    id: '1',
    startDate: '2026-01-01',
    endDate: null,
    rate: 1400,
  },
];

// Dữ liệu kho vé mẫu cho 7 ngày gần nhất
export const mockTicketInventory: TicketInventory[] = [];
const today = new Date('2026-03-30');
for (let i = 0; i < 7; i++) {
  const date = new Date(today);
  date.setDate(date.getDate() - i);
  const dateStr = date.toISOString().split('T')[0];
  const dayOfWeek = date.getDay(); // 0 = Chủ nhật, 1 = Thứ 2, ..., 6 = Thứ 7
  
  mockProvinces.forEach(province => {
    // Chỉ tạo dữ liệu cho đài vào đúng ngày phát hành
    if (province.dayOfWeek && province.dayOfWeek.includes(dayOfWeek)) {
      const quantityImport = Math.floor(Math.random() * 100) + 50;
      const quantitySold = Math.floor(quantityImport * (0.7 + Math.random() * 0.25));
      mockTicketInventory.push({
        id: `inv-${province.id}-${dateStr}`,
        provinceId: province.id,
        date: dateStr,
        quantityImport,
        quantitySold,
        unsoldQuantity: Math.floor(Math.random() * 10),
      });
    }
  });
}

// Dữ liệu vé khách hàng mẫu
export const mockCustomerTickets: CustomerTicket[] = [];
const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
for (let i = 0; i < 7; i++) {
  const date = new Date(today);
  date.setDate(date.getDate() - i);
  const dateStr = date.toISOString().split('T')[0];
  const currentDayOfWeek = date.getDay();
  const dayOfWeekName = dayNames[currentDayOfWeek];
  
  mockCustomers.forEach(customer => {
    // Lọc các đài phát hành vào ngày hiện tại
    const availableProvinces = mockProvinces.filter(p => 
      p.dayOfWeek && p.dayOfWeek.includes(currentDayOfWeek)
    );
    
    // Chọn ngẫu nhiên 3-5 đài để tạo dữ liệu
    const selectedProvinces = availableProvinces.slice(0, Math.min(5, availableProvinces.length));
    
    selectedProvinces.forEach(province => {
      const quantity = Math.floor(Math.random() * 30) + 10;
      const quantityDiff = Math.floor(Math.random() * 5) - 2;
      const unsold = Math.floor(Math.random() * 5);
      const unsoldDiff = Math.floor(Math.random() * 3) - 1;
      const price = customer.type === 'wholesale' ? 15000 : 16000;
      
      mockCustomerTickets.push({
        id: `ticket-${customer.id}-${province.id}-${dateStr}`,
        customerId: customer.id,
        provinceId: province.id,
        date: dateStr,
        quantity,
        quantityDiff,
        unsold,
        unsoldDiff,
        price,
        totalAmount: (quantity - unsold) * price,
        dayOfWeek: dayOfWeekName,
      });
    });
  });
}

// Dữ liệu ế mẫu
export const mockUnsoldRecords: UnsoldRecord[] = [];
mockTicketInventory.forEach(inventory => {
  const province = mockProvinces.find(p => p.id === inventory.provinceId);
  if (province) {
    // Tạo dữ liệu ế cho mỗi khách hàng liên quan đến đài này
    mockCustomers.forEach(customer => {
      // Chỉ tạo cho khách hàng có giao dịch với đài này
      if (Math.random() > 0.5) { // 50% chance
        const unsoldQuantity = Math.floor(Math.random() * 10) + 1;
        mockUnsoldRecords.push({
          id: `unsold-${customer.id}-${inventory.provinceId}-${inventory.date}`,
          customerId: customer.id,
          provinceId: inventory.provinceId,
          date: inventory.date,
          unsoldQuantity,
          exchangeRate: 10000, // Sử dụng giá quy đổi tại thời điểm
          totalValue: unsoldQuantity * 10000,
          note: 'Ế tự nhiên',
        });
      }
    });
  }
});

// Phiếu tính tiền mẫu
export const mockPaymentSlips: PaymentSlip[] = [];
mockCustomers.forEach(customer => {
  // Tạo phiếu cho 4 tuần gần nhất
  for (let week = 0; week < 4; week++) {
    const weekStart = new Date(today);
    weekStart.setDate(weekStart.getDate() - (week * 7) - customer.weekStartDay);
    
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    
    const weekStartStr = weekStart.toISOString().split('T')[0];
    const weekEndStr = weekEnd.toISOString().split('T')[0];
    
    // Tính tổng giao và nhận cho tuần
    let totalDelivered = 0;
    let totalReceived = 0;
    
    mockCustomerTickets
      .filter(ticket => 
        ticket.customerId === customer.id &&
        ticket.date >= weekStartStr &&
        ticket.date <= weekEndStr
      )
      .forEach(ticket => {
        totalDelivered += ticket.totalAmount;
        totalReceived += ticket.totalAmount * 0.95; // Giả sử nhận 95%
      });
    
    const difference = totalDelivered - totalReceived;
    
    mockPaymentSlips.push({
      id: `slip-${customer.id}-${weekStartStr}`,
      customerId: customer.id,
      weekStartDate: weekStartStr,
      weekEndDate: weekEndStr,
      totalDelivered,
      totalReceived,
      difference,
      status: difference > 0 ? 'owed' : difference < 0 ? 'overpaid' : 'balanced',
      paymentDate: null,
      note: difference > 0 ? 'Khách hàng nợ công ty' : difference < 0 ? 'Công ty nợ khách hàng' : 'Cân bằng',
    });
  }
});