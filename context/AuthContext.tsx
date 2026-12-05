import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useSegments } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";
import { AppState } from "react-native";

export interface AuthUser {
  id: string;
  username: string;
  email: string;
}

interface StoredSession {
  user: AuthUser;
  expiresAt: number;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  signIn: (user: AuthUser) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (updates: Partial<Pick<AuthUser, "username" | "email">>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const SESSION_KEY = "budgtr_session";
const SESSION_DURATION_MS = 60 * 60 * 1000;

async function getSessionValue(): Promise<string | null> {
  try {
    const storedValue = await SecureStore.getItemAsync(SESSION_KEY);
    if (storedValue) {
      return storedValue;
    }
  } catch (error) {
    console.warn(
      "SecureStore read failed, falling back to AsyncStorage",
      error,
    );
  }

  try {
    return await AsyncStorage.getItem(SESSION_KEY);
  } catch (error) {
    console.warn("AsyncStorage read failed", error);
    return null;
  }
}

async function readStoredSession(): Promise<StoredSession | null> {
  const storedValue = await getSessionValue();
  if (!storedValue) {
    return null;
  }

  try {
    const parsed = JSON.parse(storedValue) as Partial<StoredSession>;

    if (!parsed.user || typeof parsed.expiresAt !== "number") {
      await clearStoredSession();
      return null;
    }

    if (Date.now() >= parsed.expiresAt) {
      await clearStoredSession();
      return null;
    }

    return parsed as StoredSession;
  } catch (error) {
    console.warn("Session parsing failed", error);
    await clearStoredSession();
    return null;
  }
}

async function writeStoredSession(session: StoredSession) {
  const value = JSON.stringify(session);

  try {
    await SecureStore.setItemAsync(SESSION_KEY, value);
  } catch (error) {
    console.warn(
      "SecureStore write failed, falling back to AsyncStorage",
      error,
    );
  }

  try {
    await AsyncStorage.setItem(SESSION_KEY, value);
  } catch (error) {
    console.warn("AsyncStorage write failed", error);
  }
}

async function clearStoredSession() {
  try {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  } catch (error) {
    console.warn("SecureStore clear failed", error);
  }

  try {
    await AsyncStorage.removeItem(SESSION_KEY);
  } catch (error) {
    console.warn("AsyncStorage clear failed", error);
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const segments = useSegments();

  useEffect(() => {
    const bootstrapSession = async () => {
      const storedSession = await readStoredSession();
      if (storedSession) {
        setUser(storedSession.user);
        setExpiresAt(storedSession.expiresAt);
      }
      setLoading(false);
    };

    void bootstrapSession();
  }, []);

  useEffect(() => {
    if (loading) {
      return;
    }

    const currentRoute = segments[0];
    const authRoutes = ["onboarding", "login", "login-setup"];
    const isOnAuthRoute = currentRoute
      ? authRoutes.includes(currentRoute)
      : false;

    if (user && isOnAuthRoute) {
      router.replace("/(tabs)");
      return;
    }

    if (
      !user &&
      currentRoute &&
      currentRoute !== "onboarding" &&
      currentRoute !== "login" &&
      currentRoute !== "login-setup"
    ) {
      router.replace("/login");
    }
  }, [loading, segments, user]);

  const signIn = useCallback(async (nextUser: AuthUser) => {
    const nextExpiresAt = Date.now() + SESSION_DURATION_MS;
    setUser(nextUser);
    setExpiresAt(nextExpiresAt);
    await writeStoredSession({ user: nextUser, expiresAt: nextExpiresAt });
  }, []);

  const signOut = useCallback(async () => {
    setUser(null);
    setExpiresAt(null);
    await clearStoredSession();
    router.replace("/login");
  }, []);

  const updateUser = useCallback(
    async (updates: Partial<Pick<AuthUser, "username" | "email">>) => {
      if (!user || expiresAt === null) return;
      const nextUser = { ...user, ...updates };
      setUser(nextUser);
      await writeStoredSession({ user: nextUser, expiresAt });
    },
    [user, expiresAt],
  );

  useEffect(() => {
    if (!user || expiresAt === null) {
      return;
    }

    const remaining = expiresAt - Date.now();
    if (remaining <= 0) {
      void signOut();
      return;
    }

    const timeout = setTimeout(() => {
      void signOut();
    }, remaining);

    return () => clearTimeout(timeout);
  }, [user, expiresAt, signOut]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (
        state === "active" &&
        user &&
        expiresAt !== null &&
        Date.now() >= expiresAt
      ) {
        void signOut();
      }
    });

    return () => subscription.remove();
  }, [user, expiresAt, signOut]);

  const value = useMemo(
    () => ({ user, loading, signIn, signOut, updateUser }),
    [user, loading, signIn, signOut, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
