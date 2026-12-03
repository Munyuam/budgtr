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

export interface AuthUser {
  id: string;
  username: string;
  email: string;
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

async function readStoredSession(): Promise<AuthUser | null> {
  try {
    const storedValue = await SecureStore.getItemAsync(SESSION_KEY);
    if (storedValue) {
      return JSON.parse(storedValue) as AuthUser;
    }
  } catch (error) {
    console.warn(
      "SecureStore read failed, falling back to AsyncStorage",
      error,
    );
  }

  try {
    const fallbackValue = await AsyncStorage.getItem(SESSION_KEY);
    return fallbackValue ? (JSON.parse(fallbackValue) as AuthUser) : null;
  } catch (error) {
    console.warn("AsyncStorage read failed", error);
    return null;
  }
}

async function writeStoredSession(user: AuthUser) {
  const value = JSON.stringify(user);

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
  const [loading, setLoading] = useState(true);
  const segments = useSegments();

  useEffect(() => {
    const bootstrapSession = async () => {
      const storedUser = await readStoredSession();
      setUser(storedUser);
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

  const signIn = async (nextUser: AuthUser) => {
    setUser(nextUser);
    await writeStoredSession(nextUser);
  };

  const signOut = async () => {
    setUser(null);
    await clearStoredSession();
    router.replace("/login");
  };

  const updateUser = useCallback(
    async (updates: Partial<Pick<AuthUser, "username" | "email">>) => {
      if (!user) return;
      const nextUser = { ...user, ...updates };
      setUser(nextUser);
      await writeStoredSession(nextUser);
    },
    [user],
  );

  const value = useMemo(
    () => ({ user, loading, signIn, signOut, updateUser }),
    [user, loading, updateUser],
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
