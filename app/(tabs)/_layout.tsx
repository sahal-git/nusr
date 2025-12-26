import { useState, useEffect } from 'react';
import { Tabs } from 'expo-router';
import { Home, DollarSign, Briefcase, User, Building2, Wallet, FileText } from 'lucide-react-native';
import { useUser } from '../../contexts/UserContext';
import { supabase } from '@/lib/supabase';

export default function TabLayout() {
  const { profile, session } = useUser();
  const [hasNewCerts, setHasNewCerts] = useState(false);

  useEffect(() => {
    checkCertificates();
  }, [profile, session]);

  const checkCertificates = async () => {
    if (profile?.user_role === 'residence' && session?.user) {
      const { data: member } = await supabase
        .from('residence_members')
        .select('residence_id')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (member) {
        const { count } = await supabase
          .from('certificate_requests')
          .select('*', { count: 'exact', head: true })
          .eq('residence_id', member.residence_id)
          .eq('status', 'approved');

        setHasNewCerts((count || 0) > 0);
      }
    }
  };

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#0A3289',
        tabBarInactiveTintColor: '#999',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: '#f0f0f0',
          paddingTop: 8,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
          marginTop: 4,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ size, color }) => (
            <Home size={size} color={color} strokeWidth={2} />
          ),
        }}
      />

      {profile?.user_role !== 'residence' ? (
        <Tabs.Screen
          name="accounts"
          options={{
            title: 'Accounts',
            tabBarIcon: ({ size, color }) => (
              <Wallet size={size} color={color} strokeWidth={2} />
            ),
          }}
        />
      ) : (
        <Tabs.Screen name="accounts" redirect />
      )}

      <Tabs.Screen
        name="certificates"
        options={{
          title: 'Certificates',
          tabBarIcon: ({ size, color }) => (
            <FileText size={size} color={color} strokeWidth={2} />
          ),
          href: profile?.user_role !== 'residence' ? '/certificates' : null,
        }}
      />

      <Tabs.Screen
        name="residence"
        options={{
          title: 'Residences',
          tabBarIcon: ({ size, color }) => (
            <Building2 size={size} color={color} strokeWidth={2} />
          ),
        }}
      />
      <Tabs.Screen
        name="offerings"
        options={{
          title: 'Offerings',
          tabBarIcon: ({ size, color }) => (
            <DollarSign size={size} color={color} strokeWidth={2} />
          ),
        }}
      />
      <Tabs.Screen
        name="jobs"
        options={{
          title: 'Jobs',
          tabBarIcon: ({ size, color }) => (
            <Briefcase size={size} color={color} strokeWidth={2} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarBadge: hasNewCerts ? '•' : undefined,
          tabBarBadgeStyle: { backgroundColor: 'red', color: 'red', minWidth: 8, height: 8, borderRadius: 4, fontSize: 0 },
          tabBarIcon: ({ size, color }) => (
            <User size={size} color={color} strokeWidth={2} />
          ),
        }}
      />

      <Tabs.Screen
        name="notifications"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="job-detail"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="residence-detail"
        options={{
          href: null,
        }}
      />

      <Tabs.Screen
        name="offering-detail"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
