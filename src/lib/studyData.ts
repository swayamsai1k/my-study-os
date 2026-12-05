
import { supabase } from "@/lib/supabase";

export type StudySection =
  | "planner"
  | "subjects"
  | "timer"
  | "notes"
  | "note_folders"
  | "excel"
  | "settings"
  | "notifications";

export async function loadStudyData<T>(
  section: StudySection
): Promise<T | null> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) throw new Error("Please sign in first.");

  const { data, error } = await supabase
    .from("study_data")
    .select("data")
    .eq("user_id", user.id)
    .eq("section", section)
    .maybeSingle();

  if (error) throw error;

  return data ? (data.data as T) : null;
}

export async function saveStudyData(
  section: StudySection,
  value: unknown
): Promise<void> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) throw new Error("Please sign in first.");

  const { error } = await supabase
    .from("study_data")
    .upsert(
      {
        user_id: user.id,
        section,
        data: value,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,section" }
    );

  if (error) throw error;
}
