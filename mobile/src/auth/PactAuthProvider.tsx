import type { Session } from "@supabase/supabase-js";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { fetchCurrentUser, type CurrentUserResponse } from "./api";
import { isAuthConfigured } from "./config";
import { supabase } from "./supabase";

type PactAuthContextValue = {
  session: Session | null;
  currentUser: CurrentUserResponse["user"] | null;
  error: string | null;
  getAccessToken: () => Promise<string>;
  isConfigured: boolean;
  isLoading: boolean;
  isSignedIn: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshCurrentUser: () => Promise<void>;
};

const PactAuthContext = createContext<PactAuthContextValue | null>(null);

const normalizeError = (error: unknown): string => {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }

  return "Something went wrong while contacting Supabase";
};

export const PactAuthProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [session, setSession] = useState<Session | null>(null);
  const [currentUser, setCurrentUser] = useState<CurrentUserResponse["user"] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const getAccessToken = useCallback(async (): Promise<string> => {
    if (!supabase) {
      throw new Error("Supabase auth is not configured");
    }

    const currentSession = session ?? (await supabase.auth.getSession()).data.session;
    if (!currentSession?.access_token) {
      throw new Error("No Supabase session is available");
    }

    return currentSession.access_token;
  }, [session]);

  const refreshCurrentUser = useCallback(async (): Promise<void> => {
    if (!isAuthConfigured || !supabase) {
      setCurrentUser(null);
      setError(null);
      return;
    }

    const accessToken = await getAccessToken();
    const me = await fetchCurrentUser(accessToken);
    setCurrentUser(me.user);
    setError(null);
  }, [getAccessToken]);

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      if (!isAuthConfigured || !supabase) {
        if (!cancelled) {
          setSession(null);
          setCurrentUser(null);
          setError(null);
          setIsLoading(false);
        }
        return;
      }

      const { data, error: sessionError } = await supabase.auth.getSession();
      if (cancelled) {
        return;
      }

      if (sessionError) {
        setError(normalizeError(sessionError));
        setSession(null);
        setCurrentUser(null);
        setIsLoading(false);
        return;
      }

      setSession(data.session);

      if (!data.session) {
        setCurrentUser(null);
        setError(null);
        setIsLoading(false);
        return;
      }

      try {
        const me = await fetchCurrentUser(data.session.access_token);
        if (!cancelled) {
          setCurrentUser(me.user);
          setError(null);
          setIsLoading(false);
        }
      } catch (bootstrapError) {
        if (!cancelled) {
          setCurrentUser(null);
          setError(normalizeError(bootstrapError));
          setIsLoading(false);
        }
      }
    };

    void bootstrap();

    const subscription = supabase?.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setCurrentUser(null);
        setError(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      void fetchCurrentUser(nextSession.access_token)
        .then((me) => {
          setCurrentUser(me.user);
          setError(null);
        })
        .catch((authError) => {
          setCurrentUser(null);
          setError(normalizeError(authError));
        })
        .finally(() => {
          setIsLoading(false);
        });
    });

    return () => {
      cancelled = true;
      subscription?.data.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase || !isAuthConfigured) {
      throw new Error("Supabase auth is not configured");
    }

    setIsLoading(true);
    setError(null);

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        throw signInError;
      }

      if (!data.session?.access_token) {
        throw new Error("Supabase did not return an authenticated session");
      }

      const me = await fetchCurrentUser(data.session.access_token);
      setSession(data.session);
      setCurrentUser(me.user);
    } catch (signInError) {
      await supabase.auth.signOut().catch(() => undefined);
      setCurrentUser(null);
      const message = normalizeError(signInError);
      setError(message);
      throw new Error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    if (!supabase || !isAuthConfigured) {
      throw new Error("Supabase auth is not configured");
    }

    setIsLoading(true);
    setError(null);

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            name: name.trim(),
          },
        },
      });

      if (signUpError) {
        throw signUpError;
      }

      const activeSession =
        data.session ??
        (
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          })
        ).data.session;

      if (!activeSession?.access_token) {
        throw new Error(
          "Supabase sign-up succeeded but no session was returned. Disable email confirmation for local MVP testing or confirm the account first.",
        );
      }

      const me = await fetchCurrentUser(activeSession.access_token);
      setSession(activeSession);
      setCurrentUser(me.user);
    } catch (signUpError) {
      await supabase.auth.signOut().catch(() => undefined);
      setCurrentUser(null);
      const message = normalizeError(signUpError);
      setError(message);
      throw new Error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    if (!supabase) {
      setSession(null);
      setCurrentUser(null);
      setError(null);
      return;
    }

    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        throw signOutError;
      }
    } catch (logoutError) {
      setError(normalizeError(logoutError));
      throw logoutError;
    } finally {
      setSession(null);
      setCurrentUser(null);
      setIsLoading(false);
    }
  }, []);

  const value = useMemo<PactAuthContextValue>(
    () => ({
      session,
      currentUser,
      error,
      getAccessToken,
      isConfigured: isAuthConfigured,
      isLoading,
      isSignedIn: Boolean(session?.access_token && currentUser),
      signIn,
      signUp,
      logout,
      refreshCurrentUser,
    }),
    [currentUser, error, getAccessToken, isLoading, logout, refreshCurrentUser, session, signIn, signUp],
  );

  return <PactAuthContext.Provider value={value}>{children}</PactAuthContext.Provider>;
};

export const usePactAuth = () => {
  const context = useContext(PactAuthContext);
  if (!context) {
    throw new Error("usePactAuth must be used within PactAuthProvider");
  }

  return context;
};
