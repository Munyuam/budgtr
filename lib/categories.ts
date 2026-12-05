import { supabase } from "@/lib/supabase";

export type CategoryType = "income" | "expense";

/**
 * Returns the id of a category with the given name, creating it if needed.
 * Custom "Other" category names entered by the user are persisted here so the
 * transaction can reference them and every screen can display the real name.
 */
export async function resolveCategoryId(
  name: string,
  type: CategoryType,
): Promise<string | null> {
  const trimmed = name.trim();
  if (!trimmed) return null;

  const { data: categories, error: lookupError } = await supabase
    .from("bgtr_categories")
    .select("id, name")
    .eq("type", type);

  if (lookupError) {
    console.error("Error looking up categories:", lookupError);
    return null;
  }

  const existing = (categories || []).find(
    (category) => category.name.toLowerCase() === trimmed.toLowerCase(),
  );

  if (existing) return existing.id;

  const { data: created, error: insertError } = await supabase
    .from("bgtr_categories")
    .insert({ name: trimmed, type })
    .select("id")
    .single();

  if (insertError) {
    console.error("Error creating category:", insertError);
    return null;
  }

  return created?.id ?? null;
}
