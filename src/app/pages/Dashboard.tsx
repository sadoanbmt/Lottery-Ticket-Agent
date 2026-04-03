import { Package, Users, TrendingUp, DollarSign, Radio } from "lucide-react";
import { Card } from "../components/ui/card";
import { mockCustomers, mockTicketInventory, mockProvinces } from "../data/mockData";

export function Dashboard() {
  const totalCustomers = mockCustomers.length;
  const wholesaleCustomers = mockCustomers.filter(c => c.type === 'wholesale').length;
  const retailCustomers = mockCustomers.filter(c => c.type === 'retail').length;
  
  const totalImport = mockTicketInventory.reduce((sum, item) => sum + item.quantityImport, 0);
  const totalSold = mockTicketInventory.reduce((sum, item) => sum + item.quantitySold, 0);
  const totalUnsold = mockTicketInventory.reduce((sum, item) => sum + item.unsoldQuantity, 0);

  // Tính toán đài có số lượng ế nhiều nhất
  const provinceUnsoldMap = new Map<string, { total: number; imported: number; name: string }>();
  mockTicketInventory.forEach(item => {
    const current = provinceUnsoldMap.get(item.provinceId) || { total: 0, imported: 0, name: '' };
    const province = mockProvinces.find(p => p.id === item.provinceId);
    provinceUnsoldMap.set(item.provinceId, {
      total: current.total + item.unsoldQuantity,
      imported: current.imported + item.quantityImport,
      name: province?.name || '',
    });
  });

  let maxUnsoldProvince = { name: 'N/A', unsold: 0, rate: 0 };
  let maxUnsold = 0;
  provinceUnsoldMap.forEach((value, key) => {
    if (value.total > maxUnsold) {
      maxUnsold = value.total;
      maxUnsoldProvince = {
        name: value.name,
        unsold: value.total,
        rate: value.imported > 0 ? (value.total / value.imported) * 100 : 0,
      };
    }
  });

  const stats = [
    {
      label: "Tổng đài",
      value: mockProvinces.length,
      subtitle: "20 đài phát hành",
      icon: Radio,
      color: "text-[var(--brand-moss)]",
      bgColor: "bg-[var(--brand-moss)]/15",
    },
    {
      label: "Tổng KH Sỉ",
      value: wholesaleCustomers,
      subtitle: "khách hàng",
      icon: Users,
      color: "text-[var(--brand-olive)]",
      bgColor: "bg-[var(--brand-olive)]/15",
    },
    {
      label: "Tổng KH Lẻ",
      value: retailCustomers,
      subtitle: "khách hàng",
      icon: Users,
      color: "text-[var(--brand-olive)]",
      bgColor: "bg-[var(--brand-olive)]/15",
    },
    {
      label: "Ế Đài nhiều nhất",
      value: maxUnsoldProvince.unsold.toLocaleString('vi-VN'),
      subtitle: maxUnsoldProvince.name,
      icon: TrendingUp,
      color: "text-[var(--brand-clay)]",
      bgColor: "bg-[var(--brand-clay)]/15",
    },
    {
      label: "Tỉ lệ ế đài cao nhất",
      value: `${maxUnsoldProvince.rate.toFixed(1)}%`,
      subtitle: maxUnsoldProvince.name,
      icon: DollarSign,
      color: "text-[var(--brand-gold)]",
      bgColor: "bg-[var(--brand-gold)]/15",
    },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="app-page-title mb-2">Tổng quan</h1>
        <p className="app-page-subtitle">
          Theo dõi tổng quan hoạt động kinh doanh vé số
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
        {stats.map((stat) => (
          <Card key={stat.label} className="app-summary-card p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="app-summary-label mb-1">{stat.label}</p>
                <p className="app-summary-value mb-1">{stat.value}</p>
                <p className="app-text-sm text-[var(--brand-muted)]">{stat.subtitle}</p>
              </div>
              <div className={`${stat.bgColor} p-3 rounded-lg`}>
                <stat.icon className={`size-6 ${stat.color}`} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Quick Stats by Province */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="app-surface p-6">
          <h2 className="app-section-title mb-4">Theo dõi theo Đài</h2>
          <div className="space-y-3">
            {mockProvinces.slice(0, 5).map((province) => {
              const provinceData = mockTicketInventory.filter(
                (item) => item.provinceId === province.id
              );
              const imported = provinceData.reduce((sum, item) => sum + item.quantityImport, 0);
              const sold = provinceData.reduce((sum, item) => sum + item.quantitySold, 0);
              const percentage = imported > 0 ? (sold / imported) * 100 : 0;

              return (
                <div key={province.id} className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="app-text-sm text-slate-900">{province.name}</span>
                      <span className="app-text-sm text-slate-600">
                        {sold.toLocaleString('vi-VN')} / {imported.toLocaleString('vi-VN')}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div
                        className="bg-[var(--brand-olive)] h-2 rounded-full transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="app-surface p-6">
          <h2 className="app-section-title mb-4">Khách hàng gần đây</h2>
          <div className="space-y-4">
            {mockCustomers.slice(0, 5).map((customer) => (
              <div key={customer.id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="size-10 bg-slate-100 rounded-full flex items-center justify-center">
                    <Users className="size-5 text-slate-600" />
                  </div>
                  <div>
                    <p className="app-text-sm text-slate-900">{customer.name}</p>
                  </div>
                </div>
                <span
                  className={`px-2 py-1 rounded app-text-xs ${
                    customer.type === "wholesale"
                      ? "bg-[var(--brand-cream)] text-[var(--brand-moss)]"
                      : "bg-[var(--brand-cream)] text-[var(--brand-gold)]"
                  }`}
                >
                  {customer.type === "wholesale" ? "Sỉ" : "Lẻ"}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}