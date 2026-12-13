import { supabase } from "@/lib/supabase";

export type PasskeyResetUser = {
  id: number;
  username: string;
  email: string;
};

type ResetResponse = {
  ok: boolean;
  error?: string;
  user?: PasskeyResetUser;
};

const invokeReset = async (body: Record<string, unknown>) => {
  const { data, error } = await supabase.functions.invoke<ResetResponse>(
    "passkey-reset",
    { body },
  );

  if (error) {
    console.error("Passkey recovery request failed:", error);
    throw new Error("Could not reach the recovery service. Try again.");
  }

  if (!data?.ok) {
    throw new Error(data?.error || "Could not reset your passkey. Try again.");
  }

  return data;
};

export async function requestPasskeyReset(email: string) {
  await invokeReset({ action: "request", email });
}

export async function confirmPasskeyReset(
  email: string,
  code: string,
  newPasskey: string,
) {
  const data = await invokeReset({
    action: "confirm",
    email,
    code,
    newPasskey,
  });

  if (!data.user) {
    throw new Error("Could not reset your passkey. Try again.");
  }

  return data.user;
}
