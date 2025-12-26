import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, Profile } from '../lib/supabase';

interface UserContextType {
    session: any;
    profile: Profile | null;
    loading: boolean;
    refreshProfile: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: React.ReactNode }) {
    const [session, setSession] = useState<any>(null);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Get initial session
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            if (session) {
                getProfile(session);
            } else {
                setLoading(false);
            }
        });

        // Listen for auth changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
            if (session) {
                getProfile(session);
            } else {
                setProfile(null);
                setLoading(false);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    async function getProfile(currentSession: any) {
        try {
            setLoading(true);
            if (!currentSession?.user) {
                setProfile(null);
                return;
            }

            const { data, error, status } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', currentSession.user.id)
                .single();

            if (error && status !== 406) {
                console.error('Error loading user profile:', error);
            }

            if (data) {
                setProfile(data);
            } else {
                // No profile found - sign out the user
                console.error('No profile found for authenticated user. Signing out...');
                await supabase.auth.signOut();
                setSession(null);
                setProfile(null);
            }
        } catch (error) {
            console.error('Error in getProfile:', error);
            // On any error fetching profile, sign out for security
            await supabase.auth.signOut();
            setSession(null);
            setProfile(null);
        } finally {
            setLoading(false);
        }
    }

    async function refreshProfile() {
        if (session) {
            await getProfile(session);
        }
    }

    return (
        <UserContext.Provider value={{ session, profile, loading, refreshProfile }}>
            {children}
        </UserContext.Provider>
    );
}

export function useUser() {
    const context = useContext(UserContext);
    if (context === undefined) {
        throw new Error('useUser must be used within a UserProvider');
    }
    return context;
}
