import { checkoutIsConfigured } from "@/lib/stripe";
import { Wizard } from "./wizard";
export const dynamic = "force-dynamic";
export default function Design() {
  return <Wizard enabled={checkoutIsConfigured()} />;
}
