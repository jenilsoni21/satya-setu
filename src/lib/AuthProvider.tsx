import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '@/lib/supabaseClient';
import type { Session, User } from '@supabase/supabase-js';

export type UserRole = 'admin' | 'registrar' | 'staff';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  employee_code: string;
  department: string | null;
  designation: string | null;
  avatar_url: string | null;
  phone?: string | null;
  is_active: boolean;
}

interface AuthContextProps {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  role: UserRole | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);

  // Listen for auth state changes
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, sess) => {
        if (event === 'SIGNED_OUT' || !sess) {
          setSession(null);
          setUser(null);
          setProfile(null);
          setRole(null);
          return;
        }

        setSession(sess);
        setUser(sess.user);
        if (sess.user?.user_metadata?.role) {
          setRole(sess.user.user_metadata.role as UserRole);
        }
      }
    );

    // Check initial session
    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      if (initialSession?.user) {
        setSession(initialSession);
        setUser(initialSession.user);
        if (initialSession.user.user_metadata?.role) {
          setRole(initialSession.user.user_metadata.role as UserRole);
        }
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Fetch profile & role whenever user changes
  useEffect(() => {
    if (!user) {
      setProfile(null);
      setRole(null);
      return;
    }

    const fetchProfile = async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (!error && data) {
          let profileData = { ...data } as UserProfile;
          let needsDbSync = false;

          // Ensure Admin name is Divyansh Kugasiya
          if (
            profileData.role === 'admin' &&
            (!profileData.full_name ||
              profileData.full_name.includes('Rameshwar') ||
              profileData.full_name === 'Admin' ||
              profileData.full_name === 'Principal')
          ) {
            profileData.full_name = 'Divyansh Kugasiya';
            needsDbSync = true;
          }

          // Ensure Staff name is Rajvi Zinzuvadiya
          if (
            profileData.role === 'staff' &&
            (!profileData.full_name ||
              profileData.full_name.includes('Sunita') ||
              profileData.full_name === 'Teacher' ||
              profileData.full_name === 'Faculty')
          ) {
            profileData.full_name = 'Rajvi Zinzuvadiya';
            needsDbSync = true;
          }

          if (needsDbSync) {
            supabase
              .from('profiles')
              .update({ full_name: profileData.full_name })
              .eq('id', user.id)
              .then(() => {});
          }

          setProfile(profileData);
          if (profileData.role) {
            setRole(profileData.role as UserRole);
          }
        } else {
          // If profile table query fails, fallback to user_metadata rather than kicking out user
          const fallbackRole = (user.user_metadata?.role as UserRole) || 'staff';
          setRole(fallbackRole);
          setProfile((prev) => prev ?? {
            id: user.id,
            full_name: user.user_metadata?.full_name || 'Staff Member',
            email: user.email || '',
            role: fallbackRole,
            employee_code: user.user_metadata?.employee_code || '',
            department: user.user_metadata?.department || null,
            designation: user.user_metadata?.designation || null,
            avatar_url: null,
            is_active: true,
          });
        }
      } catch (err) {
        console.warn('Profile fetch exception, preserving metadata:', err);
        const fallbackRole = (user.user_metadata?.role as UserRole) || 'staff';
        setRole(fallbackRole);
      }
    };

    fetchProfile();
  }, [user]);

  const signIn = async (identifier: string, password: string) => {
    setLoading(true);
    try {
      let emailToUse = identifier.trim();

      // If staff/admin typed their Employee ID (e.g. SSP-ADM-001), resolve to registered email
      if (!emailToUse.includes('@')) {
        const { data: resolvedEmail } = await supabase.rpc('get_email_by_employee_code', {
          p_code: emailToUse,
        });
        if (resolvedEmail) {
          emailToUse = resolvedEmail;
        }
      }

      const { data, error } = await supabase.auth.signInWithPassword({ email: emailToUse, password });
      if (error) {
        setLoading(false);
        return { error };
      }

      if (data?.session && data?.user) {
        setSession(data.session);
        setUser(data.user);
        const userMeta = data.user.user_metadata;
        const initialRole = (userMeta?.role as UserRole) || 'staff';
        setRole(initialRole);
        if (userMeta?.full_name) {
          setProfile({
            id: data.user.id,
            full_name: userMeta.full_name,
            email: data.user.email || emailToUse,
            role: initialRole,
            employee_code: userMeta.employee_code || '',
            department: userMeta.department || null,
            designation: userMeta.designation || null,
            avatar_url: null,
            is_active: true,
          });
        }
      }
      setLoading(false);
      return { error: null };
    } catch (err: any) {
      setLoading(false);
      return { error: err };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, profile, role, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
