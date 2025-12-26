import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import { ArrowLeft, Phone, Home, Users, Calendar, MapPin, Plus, Edit3, Trash2, X } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/contexts/UserContext';

interface ResidenceMember {
  id: string;
  residence_id: string;
  name: string;
  relation: string;
  age: number;
  is_general_body: boolean;
  user_id?: string;
  gb_membership_no?: string;
  gb_mobile?: string;
  created_at: string;
  updated_at: string;
}

interface Residence {
  id: string;
  name: string;
  house_no: string;
  building_no: string;
  floor?: string;
  phone?: string;
  email?: string;
  move_in_date?: string;
  total_members: number;
  general_body_members: number;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

const RELATIONS = ['Owner', 'Spouse', 'Son', 'Daughter', 'Parent', 'Sibling', 'Other'];

export default function ResidenceDetailScreen() {
  const { profile } = useUser();
  const { id } = useLocalSearchParams();
  const [activeTab, setActiveTab] = useState<'details' | 'members'>('details');
  const [residence, setResidence] = useState<Residence | null>(null);
  const [members, setMembers] = useState<ResidenceMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingMember, setEditingMember] = useState<ResidenceMember | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const [memberName, setMemberName] = useState('');
  const [relation, setRelation] = useState('');
  const [age, setAge] = useState('');
  const [isGeneralBody, setIsGeneralBody] = useState(false);
  const [gbMembershipNo, setGbMembershipNo] = useState('');
  const [mobileNo, setMobileNo] = useState('');

  useEffect(() => {
    if (id) {
      fetchResidenceDetails();
    }
  }, [id]);

  const fetchResidenceDetails = async () => {
    try {
      setLoading(true);

      const { data: residenceData, error: residenceError } = await supabase
        .from('residences')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (residenceError) throw residenceError;
      if (!residenceData) {
        Alert.alert('Error', 'Residence not found');
        router.back();
        return;
      }

      setResidence(residenceData);

      const { data: membersData, error: membersError } = await supabase
        .from('residence_members')
        .select('*')
        .eq('residence_id', id)
        .order('created_at');

      if (membersError) throw membersError;

      setMembers(membersData || []);
    } catch (error) {
      console.error('Error fetching residence details:', error);
      Alert.alert('Error', 'Failed to fetch residence details');
    } finally {
      setLoading(false);
    }
  };

  const updateResidenceCounts = async () => {
    const totalMembers = members.length;
    const gbMembers = members.filter((m) => m.is_general_body).length;

    try {
      await supabase
        .from('residences')
        .update({
          total_members: totalMembers,
          general_body_members: gbMembers,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);
    } catch (error) {
      console.error('Error updating residence counts:', error);
    }
  };

  const handleCreateMember = async () => {
    if (!memberName || !relation || !age) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    if (isGeneralBody && (!gbMembershipNo || !mobileNo)) {
      Alert.alert('Error', 'Please fill in GB Membership No and Mobile No for General Body members');
      return;
    }

    try {
      let userId = null;

      if (isGeneralBody) {
        // Delegate Auth & Profile creation to Edge Function to protect Admin session
        const { data: funcData, error: funcError } = await supabase.functions.invoke('manage-gb-identity', {
          body: {
            action: 'create',
            gb_number: gbMembershipNo,
            mobile: mobileNo,
            name: memberName,
          },
        });

        if (funcError) throw funcError;
        if (!funcData?.user_id) throw new Error('Failed to generate GB account');

        userId = funcData.user_id;
      }

      // 3. Create Residence Member
      const { error } = await supabase.from('residence_members').insert({
        residence_id: id,
        name: memberName,
        relation,
        age: parseInt(age),
        is_general_body: isGeneralBody,
        user_id: userId,
        gb_membership_no: isGeneralBody ? gbMembershipNo : null,
        gb_mobile: isGeneralBody ? mobileNo : null,
      });

      if (error) throw error;

      resetMemberForm();
      setModalVisible(false);
      await fetchResidenceDetails();
      await updateResidenceCounts();

      if (isGeneralBody) {
        Alert.alert('Success', 'Member created and account generated');
      }
    } catch (error: any) {
      console.error('Error creating member:', error);
      Alert.alert('Error', error.message || 'Failed to create member');
    }
  };

  const handleUpdateMember = async () => {
    if (!editingMember || !memberName || !relation || !age) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    try {
      // Check if we are "demoting" from GB to regular member
      const isDemoting = editingMember.is_general_body && !isGeneralBody;

      const updates: any = {
        name: memberName,
        relation,
        age: parseInt(age),
        is_general_body: isGeneralBody,
        updated_at: new Date().toISOString(),
      };

      // 1. Database Unlinking: If demoting, clear the GB fields
      if (isDemoting) {
        updates.gb_membership_no = null;
        updates.user_id = null;
      } else if (isGeneralBody) {
        // If remaining/becoming GB, update the GB number if provided
        if (gbMembershipNo) updates.gb_membership_no = gbMembershipNo;
        if (mobileNo) updates.gb_mobile = mobileNo;

        // Sync mobile to profile if we have a linked user_id
        if (editingMember.user_id && mobileNo) {
          const { error: profileError } = await supabase
            .from('profiles')
            .update({ mobile: mobileNo })
            .eq('id', editingMember.user_id);

          if (profileError) {
            console.error('Error updating profile mobile:', profileError);
          }
        }
      }

      const { error } = await supabase
        .from('residence_members')
        .update(updates)
        .eq('id', editingMember.id);

      if (error) throw error;

      // 2. Account Destruction: If demoting, delete the Auth user
      if (isDemoting && editingMember.user_id) {
        const { error: deleteError } = await supabase.functions.invoke('manage-gb-identity', {
          body: {
            action: 'demote',
            user_id: editingMember.user_id
          },
        });

        if (deleteError) {
          console.error('Error deleting auth user:', deleteError);
          // We alert but don't block the UI since the local DB is already updated
          Alert.alert('Warning', 'Member updated but failed to delete associated account.');
        }
      }

      resetMemberForm();
      setModalVisible(false);
      setEditingMember(null);
      await fetchResidenceDetails();
      await updateResidenceCounts();
    } catch (error) {
      console.error('Error updating member:', error);
      Alert.alert('Error', 'Failed to update member');
    }
  };

  const handleDeleteMember = async (memberId: string) => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete this member?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('residence_members')
                .delete()
                .eq('id', memberId);

              if (error) throw error;

              await fetchResidenceDetails();
              await updateResidenceCounts();
              setOpenMenuId(null);
            } catch (error) {
              console.error('Error deleting member:', error);
              Alert.alert('Error', 'Failed to delete member');
            }
          },
        },
      ]
    );
  };

  const openCreateMemberModal = () => {
    resetMemberForm();
    setEditingMember(null);
    setModalVisible(true);
  };

  const openEditMemberModal = async (member: ResidenceMember) => {
    setEditingMember(member);
    setMemberName(member.name);
    setRelation(member.relation);
    setAge(member.age.toString());
    setIsGeneralBody(member.is_general_body);
    setGbMembershipNo(member.gb_membership_no || '');
    setMobileNo(member.gb_mobile || '');

    setModalVisible(true);
    setOpenMenuId(null);
  };

  const resetMemberForm = () => {
    setMemberName('');
    setRelation('');
    setAge('');
    setIsGeneralBody(false);
    setGbMembershipNo('');
    setMobileNo('');
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'Not specified';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };

  if (loading || !residence) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ArrowLeft size={24} color="#000" strokeWidth={2} />
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeft size={24} color="#000" strokeWidth={2} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Residence Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.residenceHeader}>
          <View style={styles.iconContainerLarge}>
            <Home size={40} color="#0A3289" strokeWidth={2} />
          </View>
          <Text style={styles.residenceName}>{residence.name}</Text>
          <Text style={styles.residenceAddress}>
            House No: {residence.house_no} • Bldg No: {residence.building_no}
          </Text>
          <View
            style={[
              styles.statusBadge,
              residence.status === 'active' ? styles.statusActive : styles.statusInactive,
            ]}>
            <Text
              style={[
                styles.statusText,
                residence.status === 'active' ? styles.statusTextActive : styles.statusTextInactive,
              ]}>
              {residence.status === 'active' ? 'Active' : 'Inactive'}
            </Text>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <View style={styles.statIcon}>
              <Users size={24} color="#0A3289" strokeWidth={2} />
            </View>
            <Text style={styles.statLabel}>Total Members</Text>
            <Text style={styles.statValue}>{residence.total_members}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={styles.statIcon}>
              <Users size={24} color="#0A3289" strokeWidth={2} />
            </View>
            <Text style={styles.statLabel}>GB Members</Text>
            <Text style={styles.statValue}>{residence.general_body_members}</Text>
          </View>
        </View>

        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'details' && styles.tabActive]}
            onPress={() => setActiveTab('details')}>
            <Text style={[styles.tabText, activeTab === 'details' && styles.tabTextActive]}>
              Details
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'members' && styles.tabActive]}
            onPress={() => setActiveTab('members')}>
            <Text style={[styles.tabText, activeTab === 'members' && styles.tabTextActive]}>
              Members
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tabContent}>
          {activeTab === 'details' && (
            <View style={styles.detailsContent}>
              <View style={styles.infoCard}>
                <View style={styles.infoItem}>
                  <View style={styles.infoIconContainer}>
                    <Phone size={20} color="#0A3289" strokeWidth={2} />
                  </View>
                  <View style={styles.infoTextContainer}>
                    <Text style={styles.infoLabel}>Phone Number</Text>
                    <Text style={styles.infoValue}>{residence.phone || 'Not provided'}</Text>
                  </View>
                </View>

                <View style={styles.divider} />



                <View style={styles.infoItem}>
                  <View style={styles.infoIconContainer}>
                    <Calendar size={20} color="#0A3289" strokeWidth={2} />
                  </View>
                  <View style={styles.infoTextContainer}>
                    <Text style={styles.infoLabel}>Move-in Date</Text>
                    <Text style={styles.infoValue}>{formatDate(residence.move_in_date)}</Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.infoItem}>
                  <View style={styles.infoIconContainer}>
                    <MapPin size={20} color="#0A3289" strokeWidth={2} />
                  </View>
                  <View style={styles.infoTextContainer}>
                    <Text style={styles.infoLabel}>Floor</Text>
                    <Text style={styles.infoValue}>{residence.floor || 'Not specified'}</Text>
                  </View>
                </View>
              </View>
            </View>
          )}

          {activeTab === 'members' && (
            <View style={styles.membersContent}>
              {members.length === 0 ? (
                <View style={styles.emptyMembers}>
                  <Text style={styles.emptyMembersTitle}>No Members Yet</Text>
                  <Text style={styles.emptyMembersText}>Add family members to this residence</Text>
                </View>
              ) : (
                members.map((member) => (
                  <View key={member.id} style={styles.memberCard}>
                    <View style={styles.memberAvatar}>
                      <Text style={styles.memberAvatarText}>
                        {member.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .toUpperCase()
                          .slice(0, 2)}
                      </Text>
                    </View>
                    <View style={styles.memberInfo}>
                      <View style={styles.memberNameRow}>
                        <Text style={styles.memberName}>{member.name}</Text>
                        {member.is_general_body && (
                          <View style={styles.gbBadge}>
                            <Text style={styles.gbBadgeText}>GB</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.memberRelation}>
                        {member.relation} • Age: {member.age}
                      </Text>
                    </View>
                    {profile?.user_role !== 'residence' && (
                      <View style={styles.memberMenuContainer}>
                        <TouchableOpacity
                          style={styles.memberMenuButton}
                          onPress={() => setOpenMenuId(openMenuId === member.id ? null : member.id)}>
                          <Edit3 size={16} color="#666" strokeWidth={2} />
                        </TouchableOpacity>
                        {openMenuId === member.id && (
                          <>
                            <TouchableOpacity
                              style={{
                                position: 'absolute',
                                top: -10000,
                                bottom: -10000,
                                left: -10000,
                                right: -10000,
                                zIndex: 9998,
                                backgroundColor: 'transparent',
                              }}
                              activeOpacity={1}
                              onPress={() => setOpenMenuId(null)}
                            />
                            <View style={styles.memberDropdown}>
                              <TouchableOpacity
                                style={styles.menuItem}
                                onPress={() => openEditMemberModal(member)}>
                                <Edit3 size={16} color="#0A3289" strokeWidth={2} />
                                <Text style={styles.menuItemText}>Edit</Text>
                              </TouchableOpacity>
                              <View style={styles.menuDivider} />
                              <TouchableOpacity
                                style={styles.menuItem}
                                onPress={() => handleDeleteMember(member.id)}>
                                <Trash2 size={16} color="#ef4444" strokeWidth={2} />
                                <Text style={[styles.menuItemText, styles.menuItemDelete]}>Delete</Text>
                              </TouchableOpacity>
                            </View>
                          </>
                        )}
                      </View>
                    )}
                  </View>
                ))
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {activeTab === 'members' && profile?.user_role !== 'residence' && (
        <TouchableOpacity style={styles.fab} onPress={openCreateMemberModal}>
          <Plus size={28} color="#fff" strokeWidth={2} />
        </TouchableOpacity>
      )}

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setModalVisible(false)}
          />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingMember ? 'Edit Member' : 'Add Member'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={24} color="#999" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Ahmed Hassan"
                value={memberName}
                onChangeText={setMemberName}
              />

              <Text style={styles.label}>Relation</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.relationScroll}>
                {RELATIONS.map((rel) => (
                  <TouchableOpacity
                    key={rel}
                    style={[
                      styles.relationChip,
                      relation === rel && styles.relationChipActive,
                    ]}
                    onPress={() => setRelation(rel)}>
                    <Text
                      style={[
                        styles.relationChipText,
                        relation === rel && styles.relationChipTextActive,
                      ]}>
                      {rel}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.label}>Age</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., 25"
                value={age}
                onChangeText={setAge}
                keyboardType="number-pad"
              />

              <TouchableOpacity
                style={styles.gbToggle}
                onPress={() => setIsGeneralBody(!isGeneralBody)}>
                <View
                  style={[
                    styles.gbCheckbox,
                    isGeneralBody && styles.gbCheckboxActive,
                  ]}>
                  {isGeneralBody && <Text style={styles.gbCheckmark}>✓</Text>}
                </View>
                <Text style={styles.gbLabel}>General Body Member</Text>
              </TouchableOpacity>

              {isGeneralBody && (
                <View style={{ marginTop: 8, gap: 16 }}>
                  <View>
                    <Text style={styles.label}>GB Membership No</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g., GB123"
                      value={gbMembershipNo}
                      onChangeText={setGbMembershipNo}
                    />
                  </View>

                  <View>
                    <Text style={styles.label}>Mobile No</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g., 9876543210"
                      value={mobileNo}
                      onChangeText={setMobileNo}
                      keyboardType="phone-pad"
                    />
                  </View>
                </View>
              )}

              <TouchableOpacity
                style={[
                  styles.submitButton,
                  (!memberName || !relation || !age) && styles.submitButtonDisabled,
                ]}
                onPress={editingMember ? handleUpdateMember : handleCreateMember}
                disabled={!memberName || !relation || !age}>
                <Text style={styles.submitButtonText}>
                  {editingMember ? 'Update Member' : 'Add Member'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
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
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  content: {
    flex: 1,
  },
  residenceHeader: {
    backgroundColor: '#fff',
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  iconContainerLarge: {
    width: 80,
    height: 80,
    borderRadius: 16,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  residenceName: {
    fontSize: 24,
    fontWeight: '600',
    color: '#000',
    lineHeight: 32,
    marginBottom: 8,
    textAlign: 'center',
  },
  residenceAddress: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    lineHeight: 21,
    marginBottom: 12,
  },
  statusBadge: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  statusActive: {
    backgroundColor: '#d1fae5',
  },
  statusInactive: {
    backgroundColor: '#f5f5f5',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 21,
  },
  statusTextActive: {
    color: '#10b981',
  },
  statusTextInactive: {
    color: '#999',
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 20,
    alignItems: 'center',
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#999',
    lineHeight: 18,
    marginBottom: 4,
    textAlign: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0A3289',
    lineHeight: 24,
    textAlign: 'center',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginTop: 16,
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 24,
  },
  tab: {
    paddingBottom: 12,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#0A3289',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#999',
    lineHeight: 21,
  },
  tabTextActive: {
    color: '#0A3289',
    fontWeight: '600',
  },
  tabContent: {
    backgroundColor: '#fff',
    paddingBottom: 32,
  },
  detailsContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  infoCard: {
    backgroundColor: '#f5f5f5',
    borderRadius: 20,
    padding: 20,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTextContainer: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#999',
    lineHeight: 18,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    lineHeight: 22,
  },
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginVertical: 12,
  },
  membersContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 100,
  },
  emptyMembers: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyMembersTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    lineHeight: 24,
    marginBottom: 8,
  },
  emptyMembersText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    lineHeight: 21,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    gap: 12,
  },
  memberAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0A3289',
  },
  memberInfo: {
    flex: 1,
  },
  memberNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    lineHeight: 22,
  },
  gbBadge: {
    backgroundColor: '#0A3289',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  gbBadgeText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#fff',
    lineHeight: 14,
  },
  memberRelation: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
    lineHeight: 18,
  },
  memberMenuContainer: {
    position: 'relative',
  },
  memberMenuButton: {
    width: 32,
    height: 32,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberDropdown: {
    position: 'absolute',
    right: 0,
    top: 40,
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'visible',
    minWidth: 120,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 100,
    zIndex: 9999,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  menuItemText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#000',
    lineHeight: 21,
  },
  menuItemDelete: {
    color: '#ef4444',
  },
  menuDivider: {
    height: 1,
    backgroundColor: '#f0f0f0',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#0A3289',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingBottom: Platform.OS === 'android' ? 20 : 40,
    paddingHorizontal: 20,
    height: Platform.OS === 'android' ? '90%' : undefined,
    maxHeight: Platform.OS === 'ios' ? '80%' : undefined,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    lineHeight: 24,
  },
  form: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#000',
    lineHeight: 21,
    marginBottom: 8,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 15,
    lineHeight: 22,
    backgroundColor: '#f5f5f5',
  },
  relationScroll: {
    marginTop: 8,
    marginBottom: 8,
  },
  relationChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
    marginRight: 8,
  },
  relationChipActive: {
    backgroundColor: '#0A3289',
  },
  relationChipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    lineHeight: 21,
  },
  relationChipTextActive: {
    color: '#fff',
  },
  gbToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    gap: 12,
  },
  gbCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#e5e5e5',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gbCheckboxActive: {
    backgroundColor: '#0A3289',
    borderColor: '#0A3289',
  },
  gbCheckmark: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  gbLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: '#000',
    lineHeight: 22,
  },
  submitButton: {
    backgroundColor: '#0A3289',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  submitButtonDisabled: {
    backgroundColor: '#e5e5e5',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    lineHeight: 24,
  },
});
