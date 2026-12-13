import AsyncStorage from "@react-native-async-storage/async-storage";

export const MAX_LOGIN_ATTEMPTS = 3;
export const LOGIN_LOCKOUT_MS = 25 * 60 * 1000;

const LOGIN_LOCK_KEY = "login-passkey-lock";

type LoginLockState = {
  failedAttempts: number;
  lockoutUntil: number | null;
};

export type LoginLockSnapshot = LoginLockState & {
  remainingMs: number;
};

const EMPTY_LOCK_STATE: LoginLockSnapshot = {
  failedAttempts: 0,
  lockoutUntil: null,
  remainingMs: 0,
};

export async function readLoginLock(): Promise<LoginLockSnapshot> {
  try {
    const raw = await AsyncStorage.getItem(LOGIN_LOCK_KEY);
    if (!raw) {
      return EMPTY_LOCK_STATE;
    }

    const parsed = JSON.parse(raw) as Partial<LoginLockState>;
    const failedAttempts = Number(parsed.failedAttempts) || 0;
    const lockoutUntil =
      typeof parsed.lockoutUntil === "number" ? parsed.lockoutUntil : null;

    if (lockoutUntil && lockoutUntil > Date.now()) {
      return {
        failedAttempts,
        lockoutUntil,
        remainingMs: lockoutUntil - Date.now(),
      };
    }

    await AsyncStorage.removeItem(LOGIN_LOCK_KEY);
    return EMPTY_LOCK_STATE;
  } catch (error) {
    console.error("Error reading login lock state:", error);
    return EMPTY_LOCK_STATE;
  }
}

export async function recordLoginFailure(
  failedAttempts: number,
): Promise<LoginLockSnapshot> {
  const nextFailedAttempts = failedAttempts + 1;

  if (nextFailedAttempts >= MAX_LOGIN_ATTEMPTS) {
    const lockoutUntil = Date.now() + LOGIN_LOCKOUT_MS;
    const state: LoginLockState = {
      failedAttempts: nextFailedAttempts,
      lockoutUntil,
    };

    try {
      await AsyncStorage.setItem(LOGIN_LOCK_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Error saving login lock state:", error);
    }

    return {
      ...state,
      remainingMs: LOGIN_LOCKOUT_MS,
    };
  }

  const state: LoginLockState = {
    failedAttempts: nextFailedAttempts,
    lockoutUntil: null,
  };

  try {
    await AsyncStorage.setItem(LOGIN_LOCK_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("Error saving login lock state:", error);
  }

  return {
    ...state,
    remainingMs: 0,
  };
}

export async function clearLoginLock(): Promise<void> {
  try {
    await AsyncStorage.removeItem(LOGIN_LOCK_KEY);
  } catch (error) {
    console.error("Error clearing login lock state:", error);
  }
}

export function formatLockoutTime(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
    2,
    "0",
  )}`;
}
