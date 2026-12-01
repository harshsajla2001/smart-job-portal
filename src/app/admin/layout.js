import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth.js";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") {
    redirect(user.role === "RECRUITER" ? "/recruiter/dashboard" : "/candidate/dashboard");
  }

  return <>{children}</>;
}
