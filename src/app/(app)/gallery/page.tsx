import { db, styles } from "@/lib/db";
import { eq, desc } from "drizzle-orm";
import { GalleryClient } from "./gallery-client";

export default async function GalleryPage() {
  const allStyles = await db
    .select({
      id: styles.id,
      name: styles.name,
      description: styles.description,
      category: styles.category,
      sampleImageUrl: styles.sampleImageUrl,
      creditCost: styles.creditCost,
      isTrending: styles.isTrending,
      totalGenerations: styles.totalGenerations,
    })
    .from(styles)
    .where(eq(styles.isActive, true))
    .orderBy(desc(styles.isTrending), desc(styles.totalGenerations));

  const categories = ["All", ...Array.from(new Set(allStyles.map((s) => s.category)))];

  return <GalleryClient styles={allStyles} categories={categories} />;
}
