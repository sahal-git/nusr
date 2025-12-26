import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, Alert, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
import { Search, Plus, DollarSign, X, Edit3, Trash2, MoreHorizontal } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { router } from 'expo-router';
import { useUser } from '@/contexts/UserContext';


interface Offering {
  id: string;
  title: string;
  description: string;
  amount: number;
  due_date: string;
  status: string;
  total_paid: number;
  total_pending: number;
  total_residences: number;
  paid_residences: number;
  target_amount?: number;
}

export default function OfferingsScreen() {
  const { profile } = useUser();
  const [searchQuery, setSearchQuery] = useState('');
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingOffering, setEditingOffering] = useState<Offering | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setDate(selectedDate);
      setDueDate(selectedDate.toISOString().split('T')[0]);
    }
  };

  useEffect(() => {
    fetchOfferings();

    // Set default due date to 30 days from now
    const nextMonth = new Date();
    nextMonth.setDate(nextMonth.getDate() + 30);
    setDate(nextMonth);
    setDueDate(nextMonth.toISOString().split('T')[0]);
  }, []);

  const fetchOfferings = async () => {
    try {
      setLoading(true);

      const { data: offeringsData, error: offeringsError } = await supabase
        .from('offerings')
        .select('*')
        .order('due_date', { ascending: false });

      if (offeringsError) throw offeringsError;

      const { data: residencesData, count: totalResidences, error: residencesError } = await supabase
        .from('residences')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'active');

      if (residencesError) throw residencesError;

      const enrichedOfferings = await Promise.all(
        (offeringsData || []).map(async (offering) => {
          // Fetch contributions
          const { data: contributionsData } = await supabase
            .from('offering_contributions')
            .select('member_id, amount_paid, amount_offered, residence_members(residence_id)')
            .eq('offering_id', offering.id);

          const totalPaid = contributionsData?.reduce((sum, c) => sum + Number(c.amount_paid), 0) || 0;

          // Calculate stats
          // Calculate stats
          const activeResCount = totalResidences || 0;
          const targetAmount = Number(offering.amount);

          // Pending is Target - Paid (Global View)
          const totalPending = Math.max(0, targetAmount - totalPaid);

          // Identify unique residences that have contributed
          const distinctResidences = new Set();
          contributionsData?.forEach((c: any) => {
            if (c.residence_members?.residence_id) {
              distinctResidences.add(c.residence_members.residence_id);
            }
          });

          return {
            ...offering,
            amount: Number(offering.amount),
            target_amount: targetAmount,
            total_paid: totalPaid,
            total_pending: totalPending,
            total_residences: activeResCount,
            paid_residences: distinctResidences.size,
          };
        })
      );

      setOfferings(enrichedOfferings);
    } catch (error) {
      console.error('Error fetching offerings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddOffering = async () => {
    if (!title || !amount || !dueDate) return;

    try {
      const { error } = await supabase.from('offerings').insert({
        title,
        description,
        amount: parseFloat(amount),
        due_date: dueDate,
        status: 'active',
      });

      if (error) throw error;

      resetForm();
      setModalVisible(false);
      fetchOfferings();
    } catch (error) {
      console.error('Error adding offering:', error);
      Alert.alert('Error', 'Failed to create offering. Please try again.');
    }
  };

  const handleUpdateOffering = async () => {
    if (!editingOffering || !title || !amount || !dueDate) return;

    try {
      const { error } = await supabase
        .from('offerings')
        .update({
          title,
          description,
          amount: parseFloat(amount),
          due_date: dueDate,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingOffering.id);

      if (error) throw error;

      resetForm();
      setModalVisible(false);
      setEditingOffering(null);
      fetchOfferings();
    } catch (error) {
      console.error('Error updating offering:', error);
      Alert.alert('Error', 'Failed to update offering. Please try again.');
    }
  };

  const handleDeleteOffering = async (offeringId: string) => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete this offering? This will also delete all associated contributions.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase.from('offerings').delete().eq('id', offeringId);

              if (error) throw error;

              fetchOfferings();
              setOpenMenuId(null);
            } catch (error) {
              console.error('Error deleting offering:', error);
              Alert.alert('Error', 'Failed to delete offering. Please try again.');
            }
          },
        },
      ]
    );
  };

  const openCreateModal = () => {
    resetForm();
    setEditingOffering(null);
    setModalVisible(true);

    const nextMonth = new Date();
    nextMonth.setDate(nextMonth.getDate() + 30);
    setDate(nextMonth);
    setDueDate(nextMonth.toISOString().split('T')[0]);
  };

  const openEditModal = (offering: Offering) => {
    setEditingOffering(offering);
    setTitle(offering.title);
    setDescription(offering.description || '');
    setAmount(offering.amount.toString());
    setDueDate(offering.due_date);
    setDate(new Date(offering.due_date));
    setModalVisible(true);
    setOpenMenuId(null);
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setAmount('');
    setDueDate('');
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getProgressPercentage = (offering: Offering) => {
    // Current Progress = (Total Paid / Target Amount) * 100
    // If target_amount is unknown (legacy?), fallback to paid + pending

    // We added target_amount to the object in fetchOfferings.
    // However, TypeScript interface doesn't know it yet. We should add it to interface or cast.

    // Let's assume target_amount is available.
    const target = (offering as any).target_amount || (offering.total_paid + offering.total_pending);

    if (target === 0) return 0;
    return Math.min(100, (offering.total_paid / target) * 100);
  };

  const filteredOfferings = offerings.filter((offering) =>
    offering.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    offering.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Offerings</Text>
        <View style={styles.searchContainer}>
          <View style={styles.searchInputWrapper}>
            <Search size={20} color="#999" strokeWidth={2} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search offerings"
              placeholderTextColor="#999"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>
      </View>

      <ScrollView style={styles.offeringsList} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading offerings...</Text>
          </View>
        ) : filteredOfferings.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <DollarSign size={48} color="#999" strokeWidth={2} />
            </View>
            <Text style={styles.emptyTitle}>No Offerings Yet</Text>
            <Text style={styles.emptyText}>Create your first offering to start tracking contributions</Text>
          </View>
        ) : (
          filteredOfferings.map((offering) => {
            const progress = getProgressPercentage(offering);
            const isOverdue = new Date(offering.due_date) < new Date() && offering.status === 'active';

            return (
              <TouchableOpacity
                key={offering.id}
                style={styles.offeringCard}
                onPress={() => router.push(`/(tabs)/offering-detail?id=${offering.id}`)}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardLeft}>
                    <View style={styles.iconContainer}>
                      <DollarSign size={20} color="#0A3289" strokeWidth={2} />
                    </View>
                    <View style={styles.cardInfo}>
                      <Text style={styles.offeringTitle}>{offering.title}</Text>
                      {offering.description ? (
                        <Text style={styles.offeringDescription} numberOfLines={1}>
                          {offering.description}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                  <View style={styles.cardActions}>
                    <View
                      style={[
                        styles.statusBadge,
                        offering.status === 'active'
                          ? isOverdue
                            ? styles.statusOverdue
                            : styles.statusActive
                          : styles.statusCompleted,
                      ]}>
                      <Text
                        style={[
                          styles.statusText,
                          offering.status === 'active'
                            ? isOverdue
                              ? styles.statusTextOverdue
                              : styles.statusTextActive
                            : styles.statusTextCompleted,
                        ]}>
                        {offering.status === 'active' ? (isOverdue ? 'Overdue' : 'Active') : 'Completed'}
                      </Text>
                    </View>
                    {profile?.user_role !== 'residence' && (
                      <View style={styles.menuContainer}>
                        <TouchableOpacity
                          style={styles.menuButton}
                          onPress={() => setOpenMenuId(openMenuId === offering.id ? null : offering.id)}>
                          <MoreHorizontal size={20} color="#999" strokeWidth={2} />
                        </TouchableOpacity>
                        {openMenuId === offering.id && (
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
                            <View style={styles.dropdown}>
                              <TouchableOpacity
                                style={styles.menuItem}
                                onPress={() => openEditModal(offering)}>
                                <Edit3 size={16} color="#0A3289" strokeWidth={2} />
                                <Text style={styles.menuItemText}>Edit</Text>
                              </TouchableOpacity>
                              <View style={styles.menuDivider} />
                              <TouchableOpacity
                                style={styles.menuItem}
                                onPress={() => handleDeleteOffering(offering.id)}>
                                <Trash2 size={16} color="#ef4444" strokeWidth={2} />
                                <Text style={[styles.menuItemText, styles.menuItemDelete]}>Delete</Text>
                              </TouchableOpacity>
                            </View>
                          </>
                        )}
                      </View>
                    )}
                  </View>
                </View>

                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Total Goal</Text>
                    <Text style={styles.statValue}>
                      {formatCurrency(offering.target_amount || offering.amount)}
                    </Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Due Date</Text>
                    <Text style={styles.statValue}>{formatDate(offering.due_date)}</Text>
                  </View>
                </View>

                <View style={styles.progressSection}>
                  <View style={styles.progressHeader}>
                    <Text style={styles.progressLabel}>Collection Progress</Text>
                    <Text style={styles.progressPercentage}>{progress.toFixed(0)}%</Text>
                  </View>
                  <View style={styles.progressBarContainer}>
                    <View
                      style={[
                        styles.progressBar,
                        { width: `${progress}%` },
                        progress === 100 && styles.progressBarComplete,
                      ]}
                    />
                  </View>
                  <View style={styles.progressStats}>
                    <Text style={styles.progressStatText}>
                      Collected: {formatCurrency(offering.total_paid)}
                    </Text>
                    <Text style={styles.progressStatText}>
                      Pending: {formatCurrency(offering.total_pending)}
                    </Text>
                  </View>
                  <Text style={styles.residenceStats}>
                    {offering.paid_residences} of {offering.total_residences} residences participating
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {profile?.user_role !== 'residence' && (
        <TouchableOpacity style={styles.fab} onPress={openCreateModal}>
          <Plus size={28} color="#fff" strokeWidth={2} />
        </TouchableOpacity>
      )}

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingOffering ? 'Edit Offering' : 'New Offering'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={24} color="#999" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <View style={styles.form}>
              <Text style={styles.label}>Title</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Eid Collection 2025"
                value={title}
                onChangeText={setTitle}
              />

              <Text style={styles.label}>Description (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="Add details about this offering"
                value={description}
                onChangeText={setDescription}
                multiline
              />

              <Text style={styles.label}>Total Collection Target</Text>
              <TextInput
                style={styles.input}
                placeholder="0.00"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />

              <Text style={styles.label}>Due Date</Text>
              <TouchableOpacity
                style={styles.input}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={{ color: dueDate ? '#000' : '#999', fontSize: 15, paddingVertical: 4 }}>
                  {dueDate || 'YYYY-MM-DD'}
                </Text>
              </TouchableOpacity>

              {showDatePicker && (
                <DateTimePicker
                  value={date}
                  mode="date"
                  display="default"
                  onChange={handleDateChange}
                  minimumDate={new Date()}
                />
              )}

              <TouchableOpacity
                style={[styles.submitButton, (!title || !amount || !dueDate) && styles.submitButtonDisabled]}
                onPress={editingOffering ? handleUpdateOffering : handleAddOffering}
                disabled={!title || !amount || !dueDate}>
                <Text style={styles.submitButtonText}>
                  {editingOffering ? 'Update Offering' : 'Create Offering'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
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
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#000',
    lineHeight: 32,
    marginBottom: 12,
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
  offeringsList: {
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
  offeringCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 12,
    padding: 20,
    borderRadius: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  offeringTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    lineHeight: 22,
    marginBottom: 2,
  },
  offeringDescription: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
    lineHeight: 18,
  },
  statusBadge: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  statusActive: {
    backgroundColor: '#d1fae5',
  },
  statusOverdue: {
    backgroundColor: '#fee2e2',
  },
  statusCompleted: {
    backgroundColor: '#f5f5f5',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 18,
  },
  statusTextActive: {
    color: '#10b981',
  },
  statusTextOverdue: {
    color: '#ef4444',
  },
  statusTextCompleted: {
    color: '#999',
  },
  menuContainer: {
    position: 'relative',
  },
  menuButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdown: {
    position: 'absolute',
    right: 0,
    top: 32,
    backgroundColor: '#fff',
    borderRadius: 12,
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  menuItemText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#000',
  },
  menuItemDelete: {
    color: '#ef4444',
  },
  menuDivider: {
    height: 1,
    backgroundColor: '#f0f0f0',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#f0f0f0',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#999',
    lineHeight: 18,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    lineHeight: 21,
  },
  progressSection: {
    gap: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
    lineHeight: 18,
  },
  progressPercentage: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0A3289',
    lineHeight: 21,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#f5f5f5',
    borderRadius: 20,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#0A3289',
    borderRadius: 20,
  },
  progressBarComplete: {
    backgroundColor: '#10b981',
  },
  progressStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressStatText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
    lineHeight: 18,
  },
  residenceStats: {
    fontSize: 12,
    fontWeight: '500',
    color: '#999',
    lineHeight: 18,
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
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingBottom: 40,
    paddingHorizontal: 20,
    maxHeight: '80%',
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
    gap: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#000',
    lineHeight: 21,
    marginBottom: 8,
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
  submitButton: {
    backgroundColor: '#0A3289',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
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
