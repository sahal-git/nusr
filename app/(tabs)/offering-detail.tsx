import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, KeyboardAvoidingView, Platform, Alert, ActivityIndicator, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect, useMemo } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import { ArrowLeft, DollarSign, Plus, X, Search, ChevronDown, ChevronUp, User, Check } from 'lucide-react-native';
import { useUser } from '@/contexts/UserContext';
import { supabase } from '@/lib/supabase';

interface ResidenceMember {
  id: string;
  residence_id: string;
  name: string;
  relation: string;
  is_general_body: boolean;
}

interface Residence {
  id: string;
  name: string;
  house_no: string;
  building_no: string;
  members?: ResidenceMember[];
}

interface Offering {
  id: string;
  title: string;
  description: string;
  amount: number;
  due_date: string;
  status: string;
}

interface OfferingContribution {
  id: string;
  offering_id: string;
  member_id: string;
  amount_offered: number;
  amount_paid: number;
  status: 'offered' | 'partial' | 'paid';
  is_admin_entry: boolean;
  notes: string | null;
  payment_date: string | null;
}

interface ContributorItem {
  member: ResidenceMember;
  residence: Residence;
  contribution: OfferingContribution;
}

export default function OfferingDetailScreen() {
  const { profile } = useUser();
  const { id } = useLocalSearchParams();
  const [offering, setOffering] = useState<Offering | null>(null);

  // Data for Main List (Flat List of Contributors)
  const [contributors, setContributors] = useState<ContributorItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Data for "Add" Wizard
  const [allResidences, setAllResidences] = useState<Residence[]>([]);
  const [wizardStep, setWizardStep] = useState<'residence' | 'member' | 'form'>('residence');
  const [selectedResidence, setSelectedResidence] = useState<Residence | null>(null);
  const [selectedMember, setSelectedMember] = useState<ResidenceMember | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // UI State
  const [modalVisible, setModalVisible] = useState(false);

  // Form State
  const [offerAmount, setOfferAmount] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [notes, setNotes] = useState('');

  // New state for additive updates
  const [additiveMode, setAdditiveMode] = useState(false);
  const [baseOfferedAmount, setBaseOfferedAmount] = useState(0);

  const isAdmin = profile?.user_role !== 'residence';

  useEffect(() => {
    if (id) {
      fetchDetails();
    }
  }, [id, profile]);

  const fetchDetails = async () => {
    try {
      setLoading(true);

      // 1. Fetch Offering
      const { data: offeringData, error: offeringError } = await supabase
        .from('offerings')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (offeringError) throw offeringError;
      if (!offeringData) {
        Alert.alert('Error', 'Offering not found');
        return;
      }
      setOffering(offeringData);

      // 2. Fetch Existing Contributions
      const { data: contribData, error: contribError } = await supabase
        .from('offering_contributions')
        .select(`
            *,
            member:residence_members (
                id, name, relation, is_general_body, residence_id,
                residence:residences (id, name, house_no, building_no)
            )
        `)
        .eq('offering_id', id)
        .order('created_at', { ascending: false });

      if (contribError) {
        console.warn("Contributions fetch warning:", contribError);
      }

      const list: ContributorItem[] = [];

      if (contribData) {
        contribData.forEach((c: any) => {
          const member = c.member;

          // If member or residence details are missing (e.g. due to RLS), show placeholders
          const memberData = member ? {
            id: member.id,
            residence_id: member.residence_id || 'unknown',
            name: member.name || 'Unknown Member',
            relation: member.relation || 'Member',
            is_general_body: member.is_general_body || false
          } : {
            id: c.member_id,
            residence_id: 'unknown',
            name: 'Private Member',
            relation: '',
            is_general_body: false
          };

          const residenceData = (member && member.residence) ? {
            id: member.residence.id,
            name: member.residence.name,
            house_no: member.residence.house_no,
            building_no: member.residence.building_no
          } : {
            id: 'unknown',
            name: 'Unknown Residence',
            house_no: '-',
            building_no: '-'
          };

          list.push({
            member: memberData,
            residence: residenceData,
            contribution: {
              id: c.id,
              offering_id: c.offering_id,
              member_id: c.member_id,
              amount_offered: c.amount_offered,
              amount_paid: c.amount_paid,
              status: c.status,
              is_admin_entry: c.is_admin_entry,
              notes: c.notes,
              payment_date: c.payment_date
            }
          });
        });
      }

      setContributors(list);

    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  // --- WIZARD LOGIC (Admin Only or User self-add) ---

  const handleOpenAddModal = async (editItem?: ContributorItem) => {
    // Reset state
    setWizardStep('residence');
    setSelectedResidence(null);
    setSelectedMember(null);
    setSearchQuery('');
    setOfferAmount('');
    setPaidAmount('0');
    setNotes('');
    setAdditiveMode(false);
    setBaseOfferedAmount(0);

    // If directly editing an item (from list click)
    if (editItem) {
      handleDirectEdit(editItem);
      setModalVisible(true);
      return;
    }

    setModalVisible(true);

    // Fetch list of residences for selection
    if (isAdmin && allResidences.length === 0) {
      const { data } = await supabase
        .from('residences')
        .select('*')
        .eq('status', 'active')
        .order('building_no')
        .order('house_no');

      if (data) setAllResidences(data);
    } else if (!isAdmin) {
      // For standard user, skip residence selection, go to member selection for THEIR residence
      if (profile?.email) {
        const { data: myRes } = await supabase
          .from('residences')
          .select('id, name, house_no, building_no, status')
          .eq('email', profile.email)
          .single();

        if (myRes) {
          handleSelectResidence(myRes);
        }
      }
    }
  };

  const handleDirectEdit = (item: ContributorItem) => {
    setSelectedResidence(item.residence);
    setSelectedMember(item.member);

    const c = item.contribution;

    // LOGIC: If I am Residence AND it is Admin Entry -> Additive Mode
    if (!isAdmin && c.is_admin_entry) {
      setAdditiveMode(true);
      setBaseOfferedAmount(c.amount_offered);
      setOfferAmount(''); // Start empty for "Add More"
      setPaidAmount(c.amount_paid.toString()); // Keep paid amount visible/editable? Usually residents can't edit paid.
      setNotes('');
    } else {
      // Normal Edit Mode
      setAdditiveMode(false);
      setOfferAmount(c.amount_offered.toString());
      setPaidAmount(c.amount_paid.toString());
      setNotes(c.notes || '');
    }

    setWizardStep('form');
  };

  const handleSelectResidence = async (res: Residence) => {
    setSelectedResidence(res);
    // Fetch members for this residence
    const { data } = await supabase
      .from('residence_members')
      .select('*')
      .eq('residence_id', res.id);

    if (data) {
      setSelectedResidence({ ...res, members: data });
    }
    setWizardStep('member');
  };

  const handleSelectMember = (member: ResidenceMember) => {
    setSelectedMember(member);

    // Check if existing contribution in the loaded list?
    const existingItem = contributors.find(i => i.member.id === member.id);

    if (existingItem) {
      const c = existingItem.contribution;
      // Logic same as direct edit
      if (!isAdmin && c.is_admin_entry) {
        setAdditiveMode(true);
        setBaseOfferedAmount(c.amount_offered);
        setOfferAmount('');
        setPaidAmount(c.amount_paid.toString());
        setNotes('');
      } else {
        setAdditiveMode(false);
        setOfferAmount(c.amount_offered.toString());
        setPaidAmount(c.amount_paid.toString());
        setNotes(c.notes || '');
      }
    } else {
      setAdditiveMode(false);
      setOfferAmount('');
      setPaidAmount('0');
      setNotes('');
    }

    setWizardStep('form');
  };

  const handleSave = async () => {
    if (!selectedMember || !offering) return;

    try {
      const inputVal = parseFloat(offerAmount) || 0;

      // Validation for Additive Mode
      if (additiveMode && inputVal <= 0) {
        Alert.alert("Invalid Amount", "Please enter an amount to add to the existing pledge.");
        return;
      }

      let finalOffered = inputVal;

      // If adding on top, sum it up
      if (additiveMode) {
        finalOffered = baseOfferedAmount + inputVal;
      }

      const paidVal = parseFloat(paidAmount) || 0;

      let status: 'offered' | 'partial' | 'paid' = 'offered';
      if (paidVal >= finalOffered && finalOffered > 0) status = 'paid';
      else if (paidVal > 0) status = 'partial';

      const existingItem = contributors.find(i => i.member.id === selectedMember.id);

      // Determine is_admin_entry: 
      // 1. If Admin is saving -> true.
      // 2. If existing item was Admin Entry -> keep it true (to support continuous additive mode).
      // 3. Else -> false (Residence entry).
      let finalIsAdminEntry = isAdmin;
      if (existingItem && existingItem.contribution.is_admin_entry) {
        finalIsAdminEntry = true;
      }

      const payload = {
        offering_id: offering.id,
        member_id: selectedMember.id,
        amount_offered: finalOffered,
        amount_paid: paidVal,
        status,
        notes: additiveMode ? (notes ? `Added top-up: ${notes}` : null) : notes,
        is_admin_entry: finalIsAdminEntry,
        updated_at: new Date().toISOString(),
        payment_date: paidVal > 0 ? new Date().toISOString() : null
      };

      let error;
      if (existingItem) {
        const { error: err, data } = await supabase
          .from('offering_contributions')
          .update(payload)
          .eq('id', existingItem.contribution.id)
          .select();

        error = err;

        if (!error && (!data || data.length === 0)) {
          Alert.alert("Permission Denied", "Could not update this contribution. The system is blocking updates to this Admin Entry. Please ensure the Database Permissions have been updated.");
          return;
        }

      } else {
        const { error: err } = await supabase.from('offering_contributions').insert(payload);
        error = err;
      }

      if (error) {
        throw error;
      }

      setModalVisible(false);
      fetchDetails(); // Reload main list

    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  // Filter for Wizard
  const filteredResidences = useMemo(() => {
    if (!searchQuery) return allResidences;
    const q = searchQuery.toLowerCase();
    return allResidences.filter(r =>
      r.name.toLowerCase().includes(q) ||
      r.house_no.toLowerCase().includes(q)
    );
  }, [allResidences, searchQuery]);


  // Helper Renders
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
  };

  // Totals
  const totalOffered = contributors.reduce((sum, c) => sum + (c.contribution.amount_offered || 0), 0);
  const totalCollected = contributors.reduce((sum, c) => sum + (c.contribution.amount_paid || 0), 0);

  if (loading || !offering) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0A3289" />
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
        <Text style={styles.headerTitle}>Offering Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Summary Header */}
        <View style={styles.summaryCard}>
          <Text style={styles.offeringTitle}>{offering.title}</Text>
          <View style={styles.statsGrid}>
            <View>
              <Text style={styles.statsLabel}>Total Goal</Text>
              <Text style={styles.statsValue}>{formatCurrency(offering.amount)}</Text>
            </View>
            <View>
              <Text style={styles.statsLabel}>Pledged</Text>
              <Text style={styles.statsValue}>{formatCurrency(totalOffered)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.statsLabel}>Collected</Text>
              <Text style={[styles.statsValue, { color: '#10b981' }]}>{formatCurrency(totalCollected)}</Text>
            </View>
          </View>
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${totalOffered > 0 ? Math.min((totalCollected / totalOffered) * 100, 100) : 0}%` }
              ]}
            />
          </View>
        </View>

        {/* Flat List of Contributors */}
        <View style={styles.listContainer}>
          <Text style={styles.sectionTitle}>Contributions ({contributors.length})</Text>

          {contributors.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No contributions recorded yet.</Text>
              <Text style={styles.emptySubText}>Tap the + button to add one.</Text>
            </View>
          ) : (
            contributors.map(item => {
              const { member, contribution, residence } = item;
              return (
                <TouchableOpacity
                  key={contribution.id}
                  style={styles.contributorCard}
                  onPress={() => handleOpenAddModal(item)}
                >
                  <View style={styles.cardHeaderRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={styles.avatarSmall}><Text style={styles.avatarText}>{member.name[0]}</Text></View>
                      <View>
                        <Text style={styles.memberName}>{member.name}</Text>
                        <Text style={styles.residenceLabel}>{residence.name} • {residence.house_no}</Text>
                      </View>
                    </View>
                    <View style={[styles.statusBadge, styles[`status_${contribution.status}`]]}>
                      <Text style={[styles.statusText, styles[`statusText_${contribution.status}`]]}>
                        {contribution.status}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardDivider} />

                  <View style={styles.cardStatsRow}>
                    <View>
                      <Text style={styles.statsLabelSmall}>Offered</Text>
                      <Text style={styles.statsValueSmall}>{formatCurrency(contribution.amount_offered)}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.statsLabelSmall}>Paid</Text>
                      <Text style={[styles.statsValueSmall, { color: contribution.amount_paid > 0 ? '#10b981' : '#666' }]}>
                        {formatCurrency(contribution.amount_paid)}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => handleOpenAddModal()}>
        <Plus size={28} color="#fff" />
      </TouchableOpacity>

      {/* WIZARD MODAL */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {wizardStep === 'residence' ? 'Select Residence' :
                  wizardStep === 'member' ? 'Select Member' :
                    'Contribution Details'}
              </Text>
              {wizardStep !== 'residence' && wizardStep !== 'form' && (isAdmin) && (
                <TouchableOpacity onPress={() => setWizardStep('residence')} style={{ marginRight: 'auto', marginLeft: -40 }}>
                  <Text style={{ color: '#0A3289' }}>Back</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={24} color="#999" />
              </TouchableOpacity>
            </View>

            {/* STEP 1: Select Residence */}
            {wizardStep === 'residence' && (
              <View style={{ height: 400 }}>
                <View style={styles.searchBox}>
                  <Search size={20} color="#999" />
                  <TextInput
                    style={{ flex: 1, padding: 8 }}
                    placeholder="Search Name or House No"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                </View>
                <FlatList
                  data={filteredResidences}
                  keyExtractor={item => item.id}
                  renderItem={({ item }) => (
                    <TouchableOpacity style={styles.listItem} onPress={() => handleSelectResidence(item)}>
                      <Text style={styles.listItemTitle}>{item.name}</Text>
                      <Text style={styles.listItemSub}>{item.house_no}, {item.building_no}</Text>
                    </TouchableOpacity>
                  )}
                />
              </View>
            )}

            {/* STEP 2: Select Member */}
            {wizardStep === 'member' && selectedResidence && (
              <View style={{ height: 400 }}>
                <View style={styles.selectedBadge}>
                  <Text style={{ color: '#0A3289', fontWeight: '600' }}>{selectedResidence.name}</Text>
                </View>
                <FlatList
                  data={selectedResidence.members}
                  keyExtractor={m => m.id}
                  renderItem={({ item }) => (
                    <TouchableOpacity style={styles.listItem} onPress={() => handleSelectMember(item)}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <View style={styles.avatarSmall}><Text style={styles.avatarText}>{item.name[0]}</Text></View>
                        <View>
                          <Text style={styles.listItemTitle}>{item.name}</Text>
                          <Text style={styles.listItemSub}>{item.relation}</Text>
                        </View>
                      </View>
                      {contributors.find(c => c.member.id === item.id) && <Check size={16} color="#10b981" />}
                    </TouchableOpacity>
                  )}
                />
              </View>
            )}

            {/* STEP 3: Form */}
            {wizardStep === 'form' && selectedMember && (
              <ScrollView>
                <View style={styles.userHeader}>
                  <User size={24} color="#0A3289" />
                  <View>
                    <Text style={styles.userName}>{selectedMember.name}</Text>
                    <Text style={styles.userSub}>{selectedResidence?.name}</Text>
                  </View>
                </View>

                {additiveMode && (
                  <View style={{ marginBottom: 16, backgroundColor: '#eff6ff', padding: 12, borderRadius: 8 }}>
                    <Text style={{ color: '#1e40af', fontSize: 13 }}>
                      This member has a locked Admin pledge of <Text style={{ fontWeight: 'bold' }}>{formatCurrency(baseOfferedAmount)}</Text>.
                    </Text>
                    <Text style={{ color: '#1e40af', fontSize: 13, marginTop: 4 }}>
                      Enter an amount below to add to this pledge.
                    </Text>
                  </View>
                )}

                <Text style={styles.label}>
                  {additiveMode ? "Additional Pledge Amount" : "Pledged Amount"}
                </Text>
                <TextInput
                  style={styles.input}
                  value={offerAmount}
                  onChangeText={setOfferAmount}
                  keyboardType="decimal-pad"
                  placeholder={additiveMode ? "e.g. 500" : "0.00"}
                />

                {(isAdmin || !additiveMode) && (
                  <>
                    <Text style={styles.label}>Paid Amount</Text>
                    <TextInput
                      style={styles.input}
                      value={paidAmount}
                      onChangeText={setPaidAmount}
                      keyboardType="decimal-pad"
                      editable={isAdmin} // Residents typically shouldn't edit paid? or maybe they can? User didn't specify. Assuming only Admin marks paid for now based on prev context.
                    />
                  </>
                )}

                <Text style={styles.label}>Notes</Text>
                <TextInput
                  style={[styles.input, { height: 80 }]}
                  multiline
                  value={notes}
                  onChangeText={setNotes}
                />

                <TouchableOpacity style={styles.submitButton} onPress={handleSave}>
                  <Text style={styles.submitButtonText}>
                    {additiveMode ? "Update Total Pledge" : "Save Details"}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}

          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  headerTitle: { fontSize: 16, fontWeight: '600', color: '#000' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { flex: 1 },

  summaryCard: { margin: 20, padding: 20, backgroundColor: '#fff', borderRadius: 16, elevation: 2 },
  offeringTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 16, color: '#0A3289' },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  statsLabel: { fontSize: 12, color: '#666', marginBottom: 4 },
  statsValue: { fontSize: 18, fontWeight: '700', color: '#333' },
  progressBarBg: { height: 6, backgroundColor: '#f0f0f0', borderRadius: 3, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: '#10b981' },

  listContainer: { paddingHorizontal: 20, paddingBottom: 100 },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginBottom: 12, color: '#666' },
  emptyState: { alignItems: 'center', padding: 40 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#333' },
  emptySubText: { color: '#999', marginTop: 8 },

  // New Flat Card Styles
  contributorCard: { backgroundColor: '#fff', borderRadius: 12, marginBottom: 12, padding: 16, elevation: 1 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  memberName: { fontWeight: '600', fontSize: 15, color: '#333' },
  residenceLabel: { fontSize: 12, color: '#666', marginTop: 2 },
  cardDivider: { height: 1, backgroundColor: '#f0f0f0', marginVertical: 12 },
  cardStatsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statsLabelSmall: { fontSize: 11, color: '#999', marginBottom: 2 },
  statsValueSmall: { fontSize: 14, fontWeight: '600', color: '#333' },

  avatarSmall: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#e0e7ff', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#4f46e5', fontWeight: '700', fontSize: 14 },

  statusBadge: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 6 },
  status_offered: { backgroundColor: '#eff6ff' },
  status_partial: { backgroundColor: '#fff7ed' },
  status_paid: { backgroundColor: '#ecfdf5' },
  statusText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  statusText_offered: { color: '#3b82f6' },
  statusText_partial: { color: '#f97316' },
  statusText_paid: { color: '#10b981' },

  fab: { position: 'absolute', bottom: 24, right: 24, width: 56, height: 56, borderRadius: 28, backgroundColor: '#0A3289', alignItems: 'center', justifyContent: 'center', elevation: 6 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '700' },

  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f5f5', borderRadius: 12, paddingHorizontal: 12, marginBottom: 16 },
  listItem: { paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  listItemTitle: { fontSize: 16, fontWeight: '500', color: '#333' },
  listItemSub: { fontSize: 13, color: '#666' },
  selectedBadge: { backgroundColor: '#e0e7ff', padding: 8, borderRadius: 8, alignSelf: 'flex-start', marginBottom: 12 },

  userHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20, padding: 16, backgroundColor: '#f5f5f5', borderRadius: 12 },
  userName: { fontSize: 16, fontWeight: '700', color: '#0A3289' },
  userSub: { color: '#666' },

  label: { fontWeight: '500', marginBottom: 6, color: '#333' },
  input: { backgroundColor: '#f5f5f5', padding: 14, borderRadius: 12, marginBottom: 16, fontSize: 16 },
  submitButton: { backgroundColor: '#0A3289', padding: 16, borderRadius: 12, alignItems: 'center' },
  submitButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});
