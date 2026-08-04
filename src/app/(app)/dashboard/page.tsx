import { redirect } from "next/navigation";

/** Dashboard removed — ESA/JAXA style entry is Radiation Test Database */
export default function DashboardRedirectPage() {
  redirect("/radiation");
}
