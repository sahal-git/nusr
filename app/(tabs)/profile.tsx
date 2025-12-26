import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Image, ActivityIndicator, Alert } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { SafeAreaView } from 'react-native-safe-area-context';
import { User, Mail, Phone, Camera, LogOut, Edit2, Save, X, ChevronRight, FileText } from 'lucide-react-native';
import CertificateRequestModal from '@/components/CertificateRequestModal';
import { supabase } from '../../lib/supabase';
import { useUser } from '../../contexts/UserContext';
import { uploadToCloudinary, deleteFromCloudinary } from '../../lib/cloudinary';

export default function ProfileScreen() {
  const { session, profile, loading: contextLoading, refreshProfile } = useUser();
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Form state
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  // Certificate State
  const [residenceId, setResidenceId] = useState<string | null>(null);
  const [showCertModal, setShowCertModal] = useState(false);

  useEffect(() => {
    // Initialize form with profile data
    if (profile) {
      setFullName(profile.full_name || '');
      setBio(profile.bio || '');
      setPhone(profile.phone || '');
      setAvatarUrl(profile.avatar_url || '');

      fetchResidenceData();
    }
  }, [profile]);

  const fetchResidenceData = async () => {
    if (!session?.user) return;
    try {
      const { data: memberData } = await supabase
        .from('residence_members')
        .select('residence_id')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (memberData) {
        setResidenceId(memberData.residence_id);
      }
    } catch (e) {
      console.log('Error fetching residence data', e);
    }
  };

  async function updateProfile() {
    try {
      setLoading(true);
      if (!session?.user) throw new Error('No user on the session!');

      const updates = {
        id: session.user.id,
        full_name: fullName,
        bio,
        phone,
        avatar_url: avatarUrl,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from('profiles')
        .upsert(updates);

      if (error) {
        throw error;
      }

      await refreshProfile();
      setIsEditing(false);
      Alert.alert('Success', 'Profile updated successfully');
    } catch (error) {
      if (error instanceof Error) {
        Alert.alert('Error', error.message);
      }
    } finally {
      setLoading(false);
    }
  }



  async function pickImage() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
      });

      if (!result.canceled) {
        await uploadAvatar(result.assets[0]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  }

  async function uploadAvatar(imageAsset: ImagePicker.ImagePickerAsset) {
    try {
      setLoading(true);
      if (!session?.user) throw new Error('No user on the session!');

      const uri = imageAsset.uri;
      console.log('Starting upload for URI:', uri);

      // Check if user has an existing avatar to delete
      if (profile?.public_id) {
        await deleteFromCloudinary(profile.public_id);
      }

      const result = await uploadToCloudinary(uri, 'bolt-expo-starter/profiles');

      console.log('Upload successful:', result);
      setAvatarUrl(result.secure_url);

      // Update profile in database
      const { error } = await supabase.from('profiles').upsert({
        id: session.user.id,
        avatar_url: result.secure_url,
        public_id: result.public_id,
        updated_at: new Date().toISOString(),
      });

      if (error) throw error;

      await refreshProfile();
      Alert.alert('Success', 'Profile picture uploaded successfully!');
    } catch (error) {
      console.error('Full error object:', error);
      if (error instanceof Error) {
        Alert.alert('Upload Error', error.message);
      } else {
        Alert.alert('Upload Error', 'An unknown error occurred');
      }
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) Alert.alert('Error', error.message);
  }

  if (contextLoading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#0A3289" />
      </View>
    );
  }

  if (!session) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.emptyState}>
          <View style={styles.iconContainer}>
            <User size={48} color="#999" strokeWidth={2} />
          </View>
          <Text style={styles.emptyTitle}>Sign in Required</Text>
          <Text style={styles.emptyText}>Please sign in to view your profile.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
        <TouchableOpacity onPress={signOut} style={styles.logoutButton}>
          <LogOut size={20} color="#ef4444" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <User size={48} color="#999" />
              </View>
            )}
            {isEditing && (
              <TouchableOpacity style={styles.editAvatarButton} onPress={pickImage}>
                <Camera size={16} color="#fff" />
              </TouchableOpacity>
            )}
          </View>

          {!isEditing && (
            <>
              <Text style={styles.profileName}>{profile?.full_name || 'No Name'}</Text>
              <Text style={styles.profileEmail}>{session.user.email}</Text>
            </>
          )}
        </View>

        {isEditing ? (
          <View style={styles.editForm}>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Enter your full name"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Bio</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={bio}
                onChangeText={setBio}
                placeholder="Tell us about yourself"
                multiline
                numberOfLines={4}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Phone</Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                placeholder="+1 234 567 8900"
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.editActions}>
              <TouchableOpacity
                style={[styles.button, styles.secondaryButton, styles.cancelButton]}
                onPress={() => setIsEditing(false)}>
                <X size={20} color="#666" />
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.primaryButton, styles.saveButton]}
                onPress={updateProfile}>
                <Save size={20} color="#fff" />
                <Text style={styles.primaryButtonText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.infoContainer}>
            <View style={styles.infoSection}>
              <Text style={styles.sectionTitle}>About</Text>
              <Text style={styles.bioText}>
                {profile?.bio || 'No bio provided yet.'}
              </Text>
            </View>

            <View style={styles.infoSection}>
              <Text style={styles.sectionTitle}>Contact Information</Text>
              <View style={styles.infoRow}>
                <Mail size={20} color="#666" />
                <Text style={styles.infoText}>{session.user.email}</Text>
              </View>
              <View style={styles.infoRow}>
                <Phone size={20} color="#666" />
                <Text style={styles.infoText}>{profile?.phone || 'No phone number'}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.editButton}
              onPress={() => setIsEditing(true)}>
              <Edit2 size={20} color="#fff" />
              <Text style={styles.editButtonText}>Edit Profile</Text>
            </TouchableOpacity>


          </View>
        )}

        {/* Certificates Section */}
        {/* Certificates Section */}
        {profile?.user_role === 'residence' && !isEditing && (
          <View style={styles.infoContainer}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Certificates</Text>
              <TouchableOpacity
                onPress={() => {
                  if (!residenceId) {
                    Alert.alert('Notice', 'Residence information is loading or not found. Please try refreshing.');
                    fetchResidenceData();
                    return;
                  }
                  setShowCertModal(true);
                }}
                style={{ padding: 8 }}
              >
                <Text style={{ color: '#0A3289', fontWeight: '600' }}>Request New</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.certButton}
              onPress={() => router.push('/my-certificates')}
            >
              <View style={styles.certButtonContent}>
                <View style={styles.certButtonIcon}>
                  <FileText size={24} color="#0A3289" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.certButtonTitle}>My Certificates</Text>
                  <Text style={styles.certButtonSubtitle}>View request history</Text>
                </View>
                <ChevronRight size={20} color="#999" />
              </View>
            </TouchableOpacity>
          </View>
        )}

        <CertificateRequestModal
          visible={showCertModal}
          onClose={() => setShowCertModal(false)}
          residenceId={residenceId || ''}
          onSuccess={() => {
            // Optional: You could show a success message here or refetch if needed
            setShowCertModal(false);
          }}
        />



      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#000',
  },
  logoutButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#fee2e2',
  },
  content: {
    paddingBottom: 40,
  },
  profileHeader: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editAvatarButton: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    backgroundColor: '#0A3289',
    padding: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#fff',
  },
  profileName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 16,
    color: '#6b7280',
  },
  infoContainer: {
    padding: 20,
  },
  infoSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  bioText: {
    fontSize: 16,
    color: '#4b5563',
    lineHeight: 24,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 16,
    color: '#4b5563',
    marginLeft: 12,
  },
  editForm: {
    padding: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    flex: 1,
    padding: 12,
    fontSize: 16,
    color: '#1f2937',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  editActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  primaryButton: {
    backgroundColor: '#0A3289',
  },
  secondaryButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '600',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0A3289',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
  },
  editButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#fee2e2',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginTop: 12,
  },
  deleteButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    flex: 1,
  },
  saveButton: {
    flex: 2,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    lineHeight: 24,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    lineHeight: 21,
    textAlign: 'center',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  addCertButton: {
    flexDirection: 'row',
    backgroundColor: '#0A3289',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignItems: 'center',
    gap: 4,
  },
  addCertText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  certButton: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#eee',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  certButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  certButtonIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e0e7ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  certButtonTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  certButtonSubtitle: {
    fontSize: 14,
    color: '#666',
  },
});
