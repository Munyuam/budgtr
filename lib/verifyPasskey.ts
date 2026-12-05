import { supabase } from "@/lib/supabase";
import { hashPin } from "@/security/hash";

export async function verifyPasskey(
  userId: string,
  passkey: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from("bgtr_users")
    .select("passkey, salt")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) {
    console.error("Error verifying passkey:", error);
    return false;
  }

  if (!data.salt) {
    return data.passkey === passkey;
  }

  return (await hashPin(passkey, data.salt)) === data.passkey;
}
