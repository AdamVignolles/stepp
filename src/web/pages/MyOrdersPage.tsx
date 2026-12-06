import type { OrderList } from "../../api/schemas/orderSchemas.ts";
import AccountOrdersPage from "../account/AccountOrdersPage.tsx";

export interface MyOrdersPageProps {
  orders: OrderList;
}

/** Ancienne adresse /mes-commandes : l'historique de l'espace compte, seul. */
const MyOrdersPage = ({ orders }: MyOrdersPageProps) => (
  <div className="wrap max-w-3xl pt-10">
    <AccountOrdersPage orders={orders} />
  </div>
);

export default MyOrdersPage;
