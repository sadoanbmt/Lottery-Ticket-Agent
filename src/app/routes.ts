import { createBrowserRouter } from "react-router";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { Customers } from "./pages/Customers";
import { CompanyManagement } from "./pages/CompanyManagement";
import { AgentManagement } from "./pages/AgentManagement";
import { TicketInventory } from "./pages/TicketInventory";
import { UnsoldManagement } from "./pages/UnsoldManagement";
import { CustomerDebt } from "./pages/CustomerDebt";
import { CompanyDebt } from "./pages/CompanyDebt";
import { DraftPaymentSlips } from "./pages/DraftPaymentSlips";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: Dashboard },
      { path: "inventory", Component: TicketInventory },
      { path: "unsold", Component: UnsoldManagement },
      { path: "suppliers", Component: Customers },
      { path: "company", Component: CompanyManagement },
      { path: "agent", Component: AgentManagement },
      { path: "company-debt", Component: CompanyDebt },
      { path: "customer-debt", Component: CustomerDebt },
      { path: "customer-debt-draft", Component: DraftPaymentSlips },
    ],
  },
]);