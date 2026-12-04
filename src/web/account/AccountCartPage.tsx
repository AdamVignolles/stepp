import type { CartView } from "../../api/schemas/cartSchemas.ts";
import CartPage from "../pages/CartPage.tsx";
import AccountSection from "./AccountSection.tsx";

export interface AccountCartPageProps {
  cart: CartView;
}

/** Le panier complet (quantités, retrait, validation) dans l'espace compte. */
const AccountCartPage = ({ cart }: AccountCartPageProps) => (
  <AccountSection
    title="Mon panier"
    text="Les prix et le stock sont relus par le serveur à la validation."
  >
    <CartPage cart={cart} embedded />
  </AccountSection>
);

export default AccountCartPage;
