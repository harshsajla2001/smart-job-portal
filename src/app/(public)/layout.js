import { getSessionUser } from "@/lib/auth.js";
import { Navbar } from "@/components/layout/navbar.jsx";
import { Footer } from "@/components/layout/footer.jsx";

export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }) {
  const user = await getSessionUser();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={user} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
