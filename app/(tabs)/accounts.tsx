import { View, Text, StyleSheet, FlatList, ScrollView, TouchableOpacity, TextInput, Modal, KeyboardAvoidingView, Platform, RefreshControl, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useEffect, useCallback } from 'react';
import { Plus, TrendingUp, TrendingDown, DollarSign, X, Briefcase, ShoppingBag, Utensils, Car, Tv, Heart, Gift, Wallet, Calendar, Wrench, Zap, User } from 'lucide-react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { supabase } from '../../lib/supabase';
import { useUser } from '@/contexts/UserContext';

type TransactionType = 'income' | 'expense';

interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  description: string | null;
  date: string;
  created_at?: string;
}

const FilterChip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
  <TouchableOpacity
    style={[styles.filterChip, active && styles.filterChipActive]}
    onPress={onPress}
  >
    <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
      {label}
    </Text>
  </TouchableOpacity>
);

const CATEGORIES = {
  income: ['Donation', 'Membership', 'Event', 'Sponsorship', 'Grant', 'Other'],
  expense: ['Event', 'Maintenance', 'Salary', 'Utilities', 'Charity', 'Admin', 'Other'],
};

export default function AccountsScreen() {
  const { profile } = useUser();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Data State
  const [globalStats, setGlobalStats] = useState({ income: 0, expense: 0, balance: 0 });

  // Filter State
  const [filterType, setFilterType] = useState<'All' | 'income' | 'expense'>('All');
  const [dateRange, setDateRange] = useState<{ start: Date; end: Date } | null>(null);

  // Date Modal State
  const [dateModalVisible, setDateModalVisible] = useState(false);
  const [tempStartDate, setTempStartDate] = useState(new Date());
  const [tempEndDate, setTempEndDate] = useState(new Date());
  const [showStartPicker, setShowStartPicker] = useState(false); // Android
  const [showEndPicker, setShowEndPicker] = useState(false);   // Android

  // Form State
  const [modalVisible, setModalVisible] = useState(false);
  const [transactionType, setTransactionType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchGlobalStats = async () => {
    try {
      const { data, error } = await supabase
        .from('finance_entries')
        .select('amount, type');

      if (error) throw error;

      const income = data
        ?.filter((t) => t.type === 'income')
        .reduce((sum, t) => sum + Number(t.amount), 0) || 0;

      const expense = data
        ?.filter((t) => t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount), 0) || 0;

      setGlobalStats({
        income,
        expense,
        balance: income - expense,
      });
    } catch (error) {
      console.error('Error fetching global stats:', error);
    }
  };

  const fetchFilteredTransactions = async () => {
    try {
      let query = supabase
        .from('finance_entries')
        .select('*')
        .order('date', { ascending: false })
        .order('created_at', { ascending: false });

      // Apply Type Filter
      if (filterType !== 'All') {
        query = query.eq('type', filterType);
      }

      // Apply Date Filter
      if (dateRange) {
        const startStr = dateRange.start.toISOString().split('T')[0];
        const endStr = dateRange.end.toISOString().split('T')[0];
        query = query.gte('date', startStr).lte('date', endStr);
      }

      const { data, error } = await query;

      if (error) throw error;

      setTransactions(data || []);
    } catch (error) {
      console.error('Error fetching transactions:', error);
      Alert.alert('Error', 'Failed to load transactions');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchGlobalStats();
  }, []);

  useEffect(() => {
    fetchFilteredTransactions();
  }, [filterType, dateRange]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Promise.all([fetchGlobalStats(), fetchFilteredTransactions()]).finally(() => {
      setRefreshing(false);
    });
  }, [filterType, dateRange]);

  const handleApplyDateRange = () => {
    setDateRange({ start: tempStartDate, end: tempEndDate });
    setDateModalVisible(false);
  };

  const formatDateRangeDisplay = () => {
    if (!dateRange) return 'Date Range';
    const start = dateRange.start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const end = dateRange.end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${start} - ${end}`;
  };







  const handleAddTransaction = async () => {
    if (!amount || !category) return;

    setSubmitting(true);
    try {
      const { error } = await supabase.from('finance_entries').insert({
        type: transactionType,
        amount: parseFloat(amount),
        category,
        description: description || null,
        date: new Date().toISOString().split('T')[0],
      });

      if (error) throw error;

      // Reset form
      setAmount('');
      setCategory('');
      setDescription('');
      setModalVisible(false);

      // Refresh data
      // Refresh data
      fetchFilteredTransactions();
      fetchGlobalStats();
    } catch (error) {
      console.error('Error adding transaction:', error);
      Alert.alert('Error', 'Failed to add transaction');
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getCategoryIcon = (category: string, type: TransactionType) => {
    const iconColor = type === 'income' ? '#10b981' : '#ef4444';
    const iconSize = 20;
    const iconStroke = 2;

    const iconMap: { [key: string]: React.ReactElement } = {
      'Donation': <Heart size={iconSize} color={iconColor} strokeWidth={iconStroke} />,
      'Membership': <User size={iconSize} color={iconColor} strokeWidth={iconStroke} />,
      'Event': <Calendar size={iconSize} color={iconColor} strokeWidth={iconStroke} />,
      'Sponsorship': <Briefcase size={iconSize} color={iconColor} strokeWidth={iconStroke} />,
      'Grant': <Gift size={iconSize} color={iconColor} strokeWidth={iconStroke} />,
      'Maintenance': <Wrench size={iconSize} color={iconColor} strokeWidth={iconStroke} />,
      'Salary': <Wallet size={iconSize} color={iconColor} strokeWidth={iconStroke} />,
      'Utilities': <Zap size={iconSize} color={iconColor} strokeWidth={iconStroke} />,
      'Charity': <Heart size={iconSize} color={iconColor} strokeWidth={iconStroke} />,
      'Admin': <Briefcase size={iconSize} color={iconColor} strokeWidth={iconStroke} />,
    };

    return iconMap[category] || <DollarSign size={iconSize} color={iconColor} strokeWidth={iconStroke} />;
  };


  if (loading && !refreshing) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#0A3289" />
      </View>
    );
  }

  const renderHeader = () => (
    <>
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Total Balance</Text>
        <Text style={[styles.balanceAmount, globalStats.balance < 0 && styles.negativeBalance]}>
          {formatCurrency(globalStats.balance)}
        </Text>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <View style={styles.statIconContainer}>
              <TrendingUp size={20} color="#10b981" strokeWidth={2} />
            </View>
            <Text style={styles.statLabel}>Income</Text>
            <Text style={styles.statAmountPositive}>{formatCurrency(globalStats.income)}</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <View style={styles.statIconContainer}>
              <TrendingDown size={20} color="#ef4444" strokeWidth={2} />
            </View>
            <Text style={styles.statLabel}>Expenses</Text>
            <Text style={styles.statAmountNegative}>{formatCurrency(globalStats.expense)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterLeftScroll}>
          <FilterChip
            label="All"
            active={filterType === 'All'}
            onPress={() => setFilterType('All')}
          />
          <FilterChip
            label="Income"
            active={filterType === 'income'}
            onPress={() => setFilterType('income')}
          />
          <FilterChip
            label="Expense"
            active={filterType === 'expense'}
            onPress={() => setFilterType('expense')}
          />
        </ScrollView>

        <TouchableOpacity
          style={[styles.dateFilterButton, dateRange !== null && styles.dateFilterButtonActive]}
          onPress={() => setDateModalVisible(true)}
        >
          <Calendar size={16} color={dateRange ? '#fff' : '#666'} />
          <Text style={[styles.dateFilterText, dateRange && styles.dateFilterTextActive]}>
            {formatDateRangeDisplay()}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Transactions</Text>
      </View>
    </>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Accounts</Text>
      </View>

      <FlatList
        data={transactions}
        renderItem={({ item }) => (
          <View style={styles.transactionItem}>
            <View style={styles.transactionLeft}>
              <View
                style={[
                  styles.transactionIcon,
                  item.type === 'income'
                    ? styles.transactionIconIncome
                    : styles.transactionIconExpense,
                ]}>
                {getCategoryIcon(item.category, item.type)}
              </View>
              <View style={styles.transactionInfo}>
                <Text style={styles.transactionCategory}>{item.category}</Text>
                {item.description ? (
                  <Text style={styles.transactionDescription}>{item.description}</Text>
                ) : null}
              </View>
            </View>
            <View style={styles.transactionRight}>
              <Text
                style={[
                  styles.transactionAmount,
                  item.type === 'income'
                    ? styles.transactionAmountIncome
                    : styles.transactionAmountExpense,
                ]}>
                {item.type === 'income' ? '+' : '-'}
                {formatCurrency(item.amount)}
              </Text>
              <Text style={styles.transactionDate}>{formatDate(item.date)}</Text>
            </View>
          </View>
        )}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0A3289" />
        }
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No transactions yet.</Text>
        }
      />

      {profile?.user_role !== 'residence' && (
        <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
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
              <Text style={styles.modalTitle}>Add Transaction</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={24} color="#999" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <View style={styles.typeSelector}>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  transactionType === 'expense' && styles.typeButtonActive,
                ]}
                onPress={() => {
                  setTransactionType('expense');
                  setCategory('');
                }}>
                <Text
                  style={[
                    styles.typeButtonText,
                    transactionType === 'expense' && styles.typeButtonTextActive,
                  ]}>
                  Expense
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  transactionType === 'income' && styles.typeButtonActive,
                ]}
                onPress={() => {
                  setTransactionType('income');
                  setCategory('');
                }}>
                <Text
                  style={[
                    styles.typeButtonText,
                    transactionType === 'income' && styles.typeButtonTextActive,
                  ]}>
                  Income
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.form}>
              <Text style={styles.label}>Amount</Text>
              <TextInput
                style={styles.input}
                placeholder="0.00"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />

              <Text style={styles.label}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
                {CATEGORIES[transactionType].map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryChip,
                      category === cat && styles.categoryChipActive,
                    ]}
                    onPress={() => setCategory(cat)}>
                    <Text
                      style={[
                        styles.categoryChipText,
                        category === cat && styles.categoryChipTextActive,
                      ]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.label}>Description (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="Add a note"
                value={description}
                onChangeText={setDescription}
              />

              <TouchableOpacity
                style={[styles.submitButton, (!amount || !category || submitting) && styles.submitButtonDisabled]}
                onPress={handleAddTransaction}
                disabled={!amount || !category || submitting}>
                {submitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitButtonText}>Add Transaction</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={dateModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setDateModalVisible(false)}
      >
        <View style={styles.modalOverlayCenter}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setDateModalVisible(false)}
          />
          <View style={styles.dateModalContent}>
            <View style={styles.dateModalHeader}>
              <Text style={styles.dateModalTitle}>Select Date Range</Text>
              <TouchableOpacity onPress={() => setDateModalVisible(false)}>
                <X size={24} color="#999" />
              </TouchableOpacity>
            </View>

            <View style={styles.datePickerContainer}>
              <View style={styles.datePickerField}>
                <Text style={styles.dateLabel}>Start Date</Text>
                {Platform.OS === 'android' ? (
                  <>
                    <TouchableOpacity onPress={() => setShowStartPicker(true)} style={styles.dateButton}>
                      <Text>{tempStartDate.toLocaleDateString()}</Text>
                    </TouchableOpacity>
                    {showStartPicker && (
                      <DateTimePicker
                        value={tempStartDate}
                        mode="date"
                        display="default"
                        onChange={(event, date) => {
                          setShowStartPicker(false);
                          if (date) setTempStartDate(date);
                        }}
                      />
                    )}
                  </>
                ) : (
                  <DateTimePicker
                    value={tempStartDate}
                    mode="date"
                    display="compact"
                    onChange={(event, date) => date && setTempStartDate(date)}
                    style={{ flex: 1 }}
                  />
                )}
              </View>

              <View style={styles.datePickerDivider} />

              <View style={styles.datePickerField}>
                <Text style={styles.dateLabel}>End Date</Text>
                {Platform.OS === 'android' ? (
                  <>
                    <TouchableOpacity onPress={() => setShowEndPicker(true)} style={styles.dateButton}>
                      <Text>{tempEndDate.toLocaleDateString()}</Text>
                    </TouchableOpacity>
                    {showEndPicker && (
                      <DateTimePicker
                        value={tempEndDate}
                        mode="date"
                        display="default"
                        onChange={(event, date) => {
                          setShowEndPicker(false);
                          if (date) setTempEndDate(date);
                        }}
                      />
                    )}
                  </>
                ) : (
                  <DateTimePicker
                    value={tempEndDate}
                    mode="date"
                    display="compact"
                    onChange={(event, date) => date && setTempEndDate(date)}
                    style={{ flex: 1 }}
                  />
                )}
              </View>
            </View>

            <View style={styles.dateModalActions}>
              <TouchableOpacity style={styles.resetButton} onPress={() => {
                setDateRange(null);
                setDateModalVisible(false);
              }}>
                <Text style={styles.resetButtonText}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyButton} onPress={handleApplyDateRange}>
                <Text style={styles.applyButtonText}>Apply Range</Text>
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
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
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
    lineHeight: 32,
  },
  balanceCard: {
    backgroundColor: '#fff',
    marginTop: 12,
    padding: 20,
    borderRadius: 20,
    marginHorizontal: 20,
  },
  balanceLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#999',
    lineHeight: 18,
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
    lineHeight: 36,
    marginBottom: 24,
  },
  negativeBalance: {
    color: '#ef4444',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#999',
    lineHeight: 18,
    marginBottom: 4,
  },
  statAmountPositive: {
    fontSize: 15,
    fontWeight: '600',
    color: '#10b981',
    lineHeight: 22,
  },
  statAmountNegative: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ef4444',
    lineHeight: 22,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#f0f0f0',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    lineHeight: 24,
  },
  transactionsList: {
    // backgroundColor: '#fff', // Typically FlatList itself handles backgrounds, but here we can just pad content
    // marginHorizontal: 20,
    // borderRadius: 20,
    // padding: 20,
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    fontSize: 14,
    padding: 20,
    marginTop: 20,
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20, // Add horizontal padding to items since we removed container padding
    backgroundColor: '#fff',
    marginHorizontal: 20, // Keep card-like look if desired, or flush. Previously it was inside a card.
    // Let's mimic the previous look: one big card for list?
    // FlatList renders items individually. If we want a card look, we should wrap items or style them.
    // The previous design: View with white bg -> list of items.
    // To match:
    // We can make the Item have white bg.
    // First item top radius, last bottom? or just flat list on white bg.
    // Simplest is: make each item white, with border bottom.
    // OR create a wrapper in ListHeader? No.
    // Let's just give them white BG and margin.
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  // Adjusting styles for FlatList approach to match previous design roughly
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  transactionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  transactionIconIncome: {
    backgroundColor: '#d1fae5',
  },
  transactionIconExpense: {
    backgroundColor: '#fee2e2',
  },
  transactionInfo: {
    flex: 1,
  },
  transactionCategory: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
    lineHeight: 22,
    marginBottom: 4,
  },
  transactionDescription: {
    fontSize: 12,
    fontWeight: '500',
    color: '#999',
    lineHeight: 18,
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
    marginBottom: 4,
  },
  transactionAmountIncome: {
    color: '#10b981',
  },
  transactionAmountExpense: {
    color: '#ef4444',
  },
  transactionDate: {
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
  typeSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
  },
  typeButtonActive: {
    backgroundColor: '#0A3289',
  },
  typeButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#999',
  },
  typeButtonTextActive: {
    color: '#fff',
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
  categoryScroll: {
    marginBottom: 8,
  },
  categoryChip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
    marginRight: 8,
  },
  categoryChipActive: {
    backgroundColor: '#0A3289',
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    lineHeight: 21,
  },
  categoryChipTextActive: {
    color: '#fff',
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

  filterContainer: {
    marginTop: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  filterLeftScroll: {
    gap: 8,
    alignItems: 'center',
  },
  dateFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e5e5e5',
  },
  dateFilterButtonActive: {
    backgroundColor: '#0A3289',
    borderColor: '#0A3289',
  },
  dateFilterText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#666',
  },
  dateFilterTextActive: {
    color: '#fff',
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e5e5',
  },
  filterChipActive: {
    backgroundColor: '#0A3289',
    borderColor: '#0A3289',
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#666',
  },
  filterChipTextActive: {
    color: '#fff',
  },
  modalOverlayCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  dateModalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  dateModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  dateModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  datePickerContainer: {
    gap: 16,
    marginBottom: 24,
  },
  datePickerField: {
    gap: 8,
  },
  dateLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  dateButton: {
    backgroundColor: '#f5f5f5',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  datePickerDivider: {
    height: 1,
    backgroundColor: '#f0f0f0',
  },
  dateModalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  applyButton: {
    flex: 1,
    backgroundColor: '#0A3289',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  applyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  resetButton: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
  },
});
