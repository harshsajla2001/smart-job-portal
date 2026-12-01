import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth.js";

export const dynamic = "force-dynamic";

export default async function CandidateLayout({ children }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "CANDIDATE") {
    redirect(user.role === "RECRUITER" ? "/recruiter/dashboard" : "/admin/dashboard");
  }

  return <>{children}</>;
}
