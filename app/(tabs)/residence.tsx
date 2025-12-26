import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { Search, Plus, Edit3, Home, Trash2, X } from 'lucide-react-native';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/contexts/UserContext';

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
}

export default function ResidenceScreen() {
  const { profile } = useUser();
  const [searchQuery, setSearchQuery] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [residences, setResidences] = useState<Residence[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingResidence, setEditingResidence] = useState<Residence | null>(null);

  const [name, setName] = useState('');
  const [houseNo, setHouseNo] = useState('');
  const [buildingNo, setBuildingNo] = useState('');
  const [floor, setFloor] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [moveInDate, setMoveInDate] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  useEffect(() => {
    fetchResidences();
  }, []);

  const fetchResidences = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('residences')
        .select('*')
        .order('building_no')
        .order('house_no');

      if (error) throw error;

      setResidences(data || []);
    } catch (error) {
      console.error('Error fetching residences:', error);
      Alert.alert('Error', 'Failed to fetch residences');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!name || !houseNo || !buildingNo || !phone) {
      Alert.alert('Error', 'Please fill in required fields: Name, House No, Building No, Phone (required for login)');
      return;
    }

    try {
      const { error } = await supabase.rpc('create_residence_with_user', {
        p_name: name,
        p_house_no: houseNo,
        p_building_no: buildingNo,
        p_floor: floor,
        p_phone: phone,
        p_email: email || null,
        p_move_in_date: moveInDate || ''
      });

      if (error) throw error;

      Alert.alert(
        'Success',
        `Residence and User created!\nLogin with House No: ${houseNo}\nPassword: ${phone}`,
        [{
          text: 'OK', onPress: () => {
            resetForm();
            setModalVisible(false);
            fetchResidences();
          }
        }]
      );
    } catch (error) {
      console.error('Error creating residence:', error);
      Alert.alert('Error', 'Failed to create residence');
    }
  };

  const handleUpdate = async () => {
    if (!editingResidence || !name || !houseNo || !buildingNo) {
      Alert.alert('Error', 'Please fill in required fields');
      return;
    }

    try {
      const { error } = await supabase
        .from('residences')
        .update({
          name,
          house_no: houseNo,
          building_no: buildingNo,
          floor,
          phone,
          email,
          move_in_date: moveInDate || null,
          status,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingResidence.id);

      if (error) throw error;

      resetForm();
      setModalVisible(false);
      setEditingResidence(null);
      fetchResidences();
    } catch (error) {
      console.error('Error updating residence:', error);
      Alert.alert('Error', 'Failed to update residence');
    }
  };

  const handleDelete = async (id: string) => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete this residence? This will also delete all associated members.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase.from('residences').delete().eq('id', id);

              if (error) throw error;

              fetchResidences();
            } catch (error) {
              console.error('Error deleting residence:', error);
              Alert.alert('Error', 'Failed to delete residence');
            }
          },
        },
      ]
    );
  };

  const openCreateModal = () => {
    resetForm();
    setEditingResidence(null);
    setModalVisible(true);
  };

  const openEditModal = (residence: Residence) => {
    setEditingResidence(residence);
    setName(residence.name);
    setHouseNo(residence.house_no);
    setBuildingNo(residence.building_no);
    setFloor(residence.floor || '');
    setPhone(residence.phone || '');
    setEmail(residence.email || '');
    setMoveInDate(residence.move_in_date || '');
    setStatus(residence.status);
    setModalVisible(true);
  };

  const resetForm = () => {
    setName('');
    setHouseNo('');
    setBuildingNo('');
    setFloor('');
    setPhone('');
    setEmail('');
    setMoveInDate('');
    setStatus('active');
  };

  const filteredResidences = residences.filter((residence) => {
    const searchLower = searchQuery.toLowerCase();
    return (
      residence.name.toLowerCase().includes(searchLower) ||
      residence.house_no.toLowerCase().includes(searchLower) ||
      residence.building_no.toLowerCase().includes(searchLower)
    );
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.headerTitle}>Residences</Text>
          <View style={styles.headerActions}>
            {profile?.user_role !== 'residence' && (
              <>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => setEditMode(!editMode)}>
                  <Edit3 size={20} color={editMode ? '#0A3289' : '#666'} strokeWidth={2} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.addButton} onPress={openCreateModal}>
                  <Plus size={20} color="#fff" strokeWidth={2} />
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
        <View style={styles.searchContainer}>
          <View style={styles.searchInputWrapper}>
            <Search size={20} color="#999" strokeWidth={2} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search residences"
              placeholderTextColor="#999"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>
      </View>

      <ScrollView style={styles.residencesList} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading residences...</Text>
          </View>
        ) : filteredResidences.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Home size={48} color="#999" strokeWidth={2} />
            </View>
            <Text style={styles.emptyTitle}>No Residences Yet</Text>
            <Text style={styles.emptyText}>Add your first residence to get started</Text>
          </View>
        ) : (
          filteredResidences.map((residence) => (
            <View key={residence.id} style={styles.cardWrapper}>
              <TouchableOpacity
                style={styles.residenceCard}
                onPress={() => !editMode && router.push(`/(tabs)/residence-detail?id=${residence.id}`)}>
                <View style={styles.cardContent}>
                  <View style={styles.cardLeft}>
                    <View style={styles.iconContainer}>
                      <Home size={20} color="#0A3289" strokeWidth={2} />
                    </View>
                    <View style={styles.cardInfo}>
                      <Text style={styles.residenceName}>{residence.name}</Text>
                      <Text style={styles.residenceAddress}>
                        {residence.house_no}, {residence.building_no}
                      </Text>
                      <View style={styles.statsCompact}>
                        <Text style={styles.statText}>{residence.total_members} Members</Text>
                        <Text style={styles.statDot}>•</Text>
                        <Text style={styles.statText}>{residence.general_body_members} GB</Text>
                      </View>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      residence.status === 'active' ? styles.statusActive : styles.statusInactive,
                    ]}>
                    <View style={[
                      styles.statusDot,
                      residence.status === 'active' ? styles.statusDotActive : styles.statusDotInactive,
                    ]} />
                  </View>
                </View>
              </TouchableOpacity>
              {editMode && profile?.user_role !== 'residence' && (
                <View style={styles.editActions}>
                  <TouchableOpacity
                    style={styles.editActionButton}
                    onPress={() => openEditModal(residence)}>
                    <Edit3 size={16} color="#0A3289" strokeWidth={2} />
                    <Text style={styles.editActionText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteActionButton}
                    onPress={() => handleDelete(residence.id)}>
                    <Trash2 size={16} color="#ef4444" strokeWidth={2} />
                    <Text style={styles.deleteActionText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>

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
                {editingResidence ? 'Edit Residence' : 'New Residence'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={24} color="#999" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Owner Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Ahmed Hassan"
                value={name}
                onChangeText={setName}
              />

              <Text style={styles.label}>House No</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., A-101"
                value={houseNo}
                onChangeText={setHouseNo}
              />

              <Text style={styles.label}>Building No</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Block A"
                value={buildingNo}
                onChangeText={setBuildingNo}
              />

              <Text style={styles.label}>Floor (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Ground Floor"
                value={floor}
                onChangeText={setFloor}
              />

              <Text style={styles.label}>Phone (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., +971 50 123 4567"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />

              <Text style={styles.label}>Email (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., owner@email.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Text style={styles.label}>Move-in Date (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                value={moveInDate}
                onChangeText={setMoveInDate}
              />

              <Text style={styles.label}>Status</Text>
              <View style={styles.statusSelector}>
                <TouchableOpacity
                  style={[
                    styles.statusButton,
                    status === 'active' && styles.statusButtonActive,
                  ]}
                  onPress={() => setStatus('active')}>
                  <Text
                    style={[
                      styles.statusButtonText,
                      status === 'active' && styles.statusButtonTextActive,
                    ]}>
                    Active
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.statusButton,
                    status === 'inactive' && styles.statusButtonActive,
                  ]}
                  onPress={() => setStatus('inactive')}>
                  <Text
                    style={[
                      styles.statusButtonText,
                      status === 'inactive' && styles.statusButtonTextActive,
                    ]}>
                    Inactive
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[
                  styles.submitButton,
                  (!name || !houseNo || !buildingNo) && styles.submitButtonDisabled,
                ]}
                onPress={editingResidence ? handleUpdate : handleCreate}
                disabled={!name || !houseNo || !buildingNo}>
                <Text style={styles.submitButtonText}>
                  {editingResidence ? 'Update Residence' : 'Create Residence'}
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
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#000',
    lineHeight: 32,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  editButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#0A3289',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchContainer: {
    marginBottom: 4,
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#000',
  },
  residencesList: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 60,
  },
  emptyIconContainer: {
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
  cardWrapper: {
    marginHorizontal: 20,
    marginTop: 12,
  },
  residenceCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
  },
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    flex: 1,
  },
  residenceName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    lineHeight: 22,
    marginBottom: 2,
  },
  residenceAddress: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
    lineHeight: 18,
    marginBottom: 4,
  },
  statsCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#999',
    lineHeight: 18,
  },
  statDot: {
    fontSize: 12,
    color: '#999',
  },
  statusBadge: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusActive: {
    backgroundColor: '#10b981',
  },
  statusInactive: {
    backgroundColor: '#999',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusDotActive: {
    backgroundColor: '#10b981',
  },
  statusDotInactive: {
    backgroundColor: '#999',
  },
  editActions: {
    flexDirection: 'row',
    marginTop: 8,
    gap: 8,
  },
  editActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#dbeafe',
    paddingVertical: 10,
    borderRadius: 12,
  },
  editActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0A3289',
    lineHeight: 21,
  },
  deleteActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fee2e2',
    paddingVertical: 10,
    borderRadius: 12,
  },
  deleteActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ef4444',
    lineHeight: 21,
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
    maxHeight: Platform.OS === 'ios' ? '85%' : undefined,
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
  statusSelector: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
    marginBottom: 16,
  },
  statusButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
  },
  statusButtonActive: {
    backgroundColor: '#0A3289',
  },
  statusButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#999',
  },
  statusButtonTextActive: {
    color: '#fff',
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
