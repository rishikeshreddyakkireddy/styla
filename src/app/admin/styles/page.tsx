import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db, styles } from "@/lib/db";
import { desc } from "drizzle-orm";
import { StylesAdminClient } from "./styles-admin-client";

export default async function AdminStylesPage() {
  const session = await auth();
  if (session?.user?.role !== "admin") redirect("/gallery");

  const allStyles = await db
    .select()
    .from(styles)
    .orderBy(desc(styles.createdAt));

  return <StylesAdminClient styles={allStyles} />;
}
