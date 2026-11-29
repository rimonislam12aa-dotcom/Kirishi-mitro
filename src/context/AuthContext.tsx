import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { AppLanguage } from '../types/agri';

interface AuthContextValue {
  user: User | null;
  isAuthReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  signInWithGoogle: (lang?: AppLanguage) => Promise<User | null>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatAuthError(error: unknown, lang: AppLanguage): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return lang === 'bn'
      ? 'গুগল লগইন পপ-আপ বন্ধ করা হয়েছে। আবার চেষ্টা করুন।'
      : lang === 'hi'
      ? 'Google लॉगिन पॉप-अप बंद किया गया। कृपया पुनः प्रयास करें।'
      : 'Google sign-in popup was closed. Please try again.';
  }

  if (code === 'auth/popup-blocked') {
    return lang === 'bn'
      ? 'ব্রাউজার লগইন পপ-আপ ব্লক করেছে। দয়া করে এই সাইটের পপ-আপ অনুমতি দিন।'
      : lang === 'hi'
      ? 'ब्राउज़र ने लॉगिन पॉप-अप ब्लॉक किया है। कृपया इस साइट के लिए पॉप-अप अनुमति दें।'
      : 'Your browser blocked the sign-in popup. Please allow popups for this site.';
  }

  if (code === 'auth/network-request-failed') {
    return lang === 'bn'
      ? 'ইন্টারনেট সংযোগ দুর্বল থাকায় লগইন সম্পন্ন হয়নি। অনলাইনে এসে আবার চেষ্টা করুন।'
      : lang === 'hi'
      ? 'कमज़ोर इंटरनेट कनेक्शन के कारण लॉगिन पूरा नहीं हुआ।'
      : 'Network error during authentication. Please check your internet connection.';
  }

  if (code === 'auth/unauthorized-domain') {
    return lang === 'bn'
      ? 'এই ডোমেইনটি Firebase Auth-এ অনুমোদিত তালিকায় যুক্ত করতে হবে।'
      : lang === 'hi'
      ? 'यह डोमेन Firebase Auth की अधिकृत सूची में जोड़ना आवश्यक है।'
      : 'This domain needs to be added to Firebase Authorized Domains.';
  }

  const msg = error instanceof Error ? error.message : String(error);
  return msg || (lang === 'bn' ? 'গুগল লগইন ব্যর্থ হয়েছে।' : 'Google sign-in failed.');
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setIsAuthReady(true);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async (lang: AppLanguage = 'bn'): Promise<User | null> => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return cred.user;
    } catch (error) {
      setAuthError(formatAuthError(error, lang));
      return null;
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthReady,
        isSigningIn,
        authError,
        signInWithGoogle,
        logout,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
