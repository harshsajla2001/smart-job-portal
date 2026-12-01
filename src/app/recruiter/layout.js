import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth.js";

export const dynamic = "force-dynamic";

export default async function RecruiterLayout({ children }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "RECRUITER") {
    redirect(user.role === "CANDIDATE" ? "/candidate/dashboard" : "/admin/dashboard");
  }

  return <>{children}</>;
}
