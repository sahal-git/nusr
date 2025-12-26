import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, RefreshControl, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useMemo } from 'react';
import { Search, SlidersHorizontal, Plus, Briefcase, User, Mail, ChevronRight, ArrowLeft } from 'lucide-react-native';
import { router } from 'expo-router';
import { useUser } from '@/contexts/UserContext';
import { useJobs, useJobApplications } from '../../hooks/useJobs';
import JobFormModal from '../../components/JobFormModal';

export default function JobsScreen() {
  const { profile } = useUser();
  const [searchQuery, setSearchQuery] = useState('');
  const { jobs, loading: jobsLoading, error: jobsError, fetchJobs } = useJobs();
  const { applications, loading: appsLoading, error: appsError, fetchApplications, updateApplicationStatus } = useJobApplications();
  const [refreshing, setRefreshing] = useState(false);
  const [showJobForm, setShowJobForm] = useState(false);
  const [viewMode, setViewMode] = useState<'jobs' | 'applications'>('jobs');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  const isLoading = viewMode === 'jobs' ? jobsLoading : appsLoading;
  const error = viewMode === 'jobs' ? jobsError : appsError;

  const onRefresh = async () => {
    setRefreshing(true);
    if (viewMode === 'jobs') {
      await fetchJobs();
    } else {
      await fetchApplications();
    }
    setRefreshing(false);
  };

  const handleUpdateStatus = async (appId: string, status: string) => {
    setUpdatingStatus(appId);
    await updateApplicationStatus(appId, status);
    setUpdatingStatus(null);
  };

  const filteredJobs = jobs.filter((job) => {
    const matchesSearch = job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.company.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const filteredApplications = applications.filter((app) => {
    const matchesSearch = app.jobs?.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.profiles?.full_name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const groupedApplications = useMemo(() => {
    const groups: Record<string, { job: any, count: number, apps: any[] }> = {};
    filteredApplications.forEach(app => {
      if (app.jobs) {
        if (!groups[app.job_id]) {
          groups[app.job_id] = { job: app.jobs, count: 0, apps: [] };
        }
        groups[app.job_id].count++;
        groups[app.job_id].apps.push(app);
      }
    });
    return Object.values(groups);
  }, [filteredApplications]);

  const renderJobs = () => (
    filteredJobs.length === 0 ? (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyText}>
          {searchQuery ? '🔍 No jobs found matching your search' : '📋 No jobs available'}
        </Text>
        {!searchQuery && profile?.user_role !== 'residence' && (
          <TouchableOpacity
            style={styles.createFirstButton}
            onPress={() => setShowJobForm(true)}
          >
            <Text style={styles.createFirstButtonText}>Create First Job</Text>
          </TouchableOpacity>
        )}
      </View>
    ) : (
      <ScrollView
        style={styles.jobsList}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#0A3289']} />
        }
      >
        {filteredJobs.map((job) => (
          <TouchableOpacity
            key={job.id}
            style={styles.jobCard}
            onPress={() => router.push(`/(tabs)/job-detail?id=${job.id}` as any)}
            activeOpacity={0.7}
          >
            <View style={styles.jobCardHeader}>
              <View style={[styles.companyLogo, { backgroundColor: job.company_logo_bg }]}>
                <Text style={styles.companyLogoText}>{job.company_logo}</Text>
              </View>
            </View>

            <Text style={styles.jobTitle} numberOfLines={2}>{job.title}</Text>
            <Text style={styles.jobCompany}>{job.company}</Text>

            {job.location && (
              <Text style={styles.jobLocation}>📍 {job.location}</Text>
            )}

            <View style={styles.jobTags}>
              <View style={styles.jobTag}>
                <Text style={styles.jobTagText}>{job.job_type}</Text>
              </View>
              <View style={styles.jobTag}>
                <Text style={styles.jobTagText}>{job.working_model}</Text>
              </View>
              <View style={styles.jobTag}>
                <Text style={styles.jobTagText}>{job.level}</Text>
              </View>
            </View>

            {job.salary_min && job.salary_max && (
              <View style={styles.salaryContainer}>
                <Text style={styles.salaryText}>
                  💰 {new Intl.NumberFormat('en-US', { style: 'currency', currency: job.currency || 'USD', maximumFractionDigits: 0 }).format(job.salary_min)} - {new Intl.NumberFormat('en-US', { style: 'currency', currency: job.currency || 'USD', maximumFractionDigits: 0 }).format(job.salary_max)}/{job.salary_period}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
        <View style={{ height: 20 }} />
      </ScrollView>
    )
  );

  const renderApplications = () => {
    if (selectedJobId) {
      const jobGroup = groupedApplications.find(g => g.job.id === selectedJobId);
      const apps = jobGroup?.apps || [];

      return (
        <View style={{ flex: 1 }}>
          <View style={styles.subHeader}>
            <TouchableOpacity onPress={() => setSelectedJobId(null)} style={styles.backButton}>
              <ArrowLeft size={20} color="#0A3289" />
              <Text style={styles.backButtonText}>Back to Jobs</Text>
            </TouchableOpacity>
            <Text style={styles.subHeaderTitle} numberOfLines={1}>
              {jobGroup?.job.title}
            </Text>
          </View>
          <ScrollView
            style={styles.jobsList}
            showsVerticalScrollIndicator={false}
          >
            {apps.map((app) => (
              <View key={app.id} style={styles.applicationCard}>
                <View style={styles.applicationHeader}>
                  <View style={styles.applicantDetails}>
                    <Text style={styles.applicantName}>{app.applicant_name || app.profiles?.full_name || 'Unknown'}</Text>
                    <Text style={styles.applicantContact}>{app.contact_info || app.profiles?.email}</Text>
                    {app.biodata ? (
                      <Text style={styles.applicantBio} numberOfLines={2}>
                        {app.biodata}
                      </Text>
                    ) : null}
                    <Text style={styles.submittedByText}>
                      Submitted by: {app.profiles?.full_name}
                    </Text>
                  </View>
                  <View style={[
                    styles.statusBadge,
                    app.status === 'accepted' ? styles.statusAccepted :
                      app.status === 'rejected' ? styles.statusRejected :
                        styles.statusPending
                  ]}>
                    <Text style={[
                      styles.statusText,
                      app.status === 'accepted' ? styles.statusTextAccepted :
                        app.status === 'rejected' ? styles.statusTextRejected :
                          styles.statusTextPending
                    ]}>
                      {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                    </Text>
                  </View>
                </View>

                {/* Removed redundant job details since we are in job view */}

                <View style={styles.appFooter}>
                  <Text style={styles.appDate}>Applied on {new Date(app.created_at).toLocaleDateString()}</Text>

                  {app.status === 'pending' && (
                    <View style={styles.actionButtons}>
                      <TouchableOpacity
                        style={[styles.actionButton, styles.rejectButton]}
                        onPress={() => handleUpdateStatus(app.id, 'rejected')}
                        disabled={updatingStatus === app.id}
                      >
                        <Text style={styles.rejectButtonText}>Reject</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionButton, styles.acceptButton]}
                        onPress={() => handleUpdateStatus(app.id, 'accepted')}
                        disabled={updatingStatus === app.id}
                      >
                        {updatingStatus === app.id ? (
                          <ActivityIndicator size="small" color="#fff" />
                        ) : (
                          <Text style={styles.acceptButtonText}>Accept</Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            ))}
            <View style={{ height: 20 }} />
          </ScrollView>
        </View>
      );
    }

    return groupedApplications.length === 0 ? (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyText}>
          {searchQuery ? '🔍 No applications found' : '📋 No applications yet'}
        </Text>
      </View>
    ) : (
      <ScrollView
        style={styles.jobsList}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#0A3289']} />
        }
      >
        {groupedApplications.map((group) => (
          <TouchableOpacity
            key={group.job.id}
            style={styles.jobGroupCard}
            onPress={() => setSelectedJobId(group.job.id)}
          >
            <View style={styles.jobGroupInfo}>
              <Text style={styles.jobGroupTitle}>{group.job.title}</Text>
              <Text style={styles.jobGroupCompany}>{group.job.company}</Text>
            </View>
            <View style={styles.jobGroupRight}>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{group.count} Applications</Text>
              </View>
              <ChevronRight size={20} color="#999" />
            </View>
          </TouchableOpacity>
        ))}
        <View style={{ height: 20 }} />
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.headerTitle}>
            {profile?.user_role === 'residence' ? 'Jobs' : 'Recruitment'}
          </Text>
          {profile?.user_role !== 'residence' && viewMode === 'jobs' && (
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setShowJobForm(true)}
            >
              <Plus size={24} color="#fff" strokeWidth={2} />
            </TouchableOpacity>
          )}
        </View>

        {profile?.user_role !== 'residence' && (
          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[styles.tab, viewMode === 'jobs' && styles.activeTab]}
              onPress={() => setViewMode('jobs')}
            >
              <Text style={[styles.tabText, viewMode === 'jobs' && styles.activeTabText]}>Jobs</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, viewMode === 'applications' && styles.activeTab]}
              onPress={() => setViewMode('applications')}
            >
              <Text style={[styles.tabText, viewMode === 'applications' && styles.activeTabText]}>Applications</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.searchContainer}>
          <View style={styles.searchInputWrapper}>
            <Search size={20} color="#999" strokeWidth={2} />
            <TextInput
              style={styles.searchInput}
              placeholder={viewMode === 'jobs' ? "Search jobs..." : "Search applications..."}
              placeholderTextColor="#999"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          <TouchableOpacity style={styles.filterButton}>
            <SlidersHorizontal size={20} color="#0A3289" strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>

      {isLoading && !refreshing ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#0A3289" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>⚠️ {error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={onRefresh}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        viewMode === 'jobs' ? renderJobs() : renderApplications()
      )}

      <JobFormModal
        visible={showJobForm}
        onClose={() => setShowJobForm(false)}
      />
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
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#000',
    lineHeight: 32,
  },
  addButton: {
    width: 48,
    height: 48,
    backgroundColor: '#0A3289',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    backgroundColor: '#f5f5f5',
    padding: 4,
    borderRadius: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  activeTabText: {
    fontWeight: '600',
    color: '#0A3289',
  },
  searchContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  searchInputWrapper: {
    flex: 1,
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
  filterButton: {
    width: 48,
    height: 48,
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    fontWeight: '500',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#0A3289',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginBottom: 20,
  },
  createFirstButton: {
    backgroundColor: '#0A3289',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createFirstButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  jobsList: {
    flex: 1,
  },
  jobCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 12,
    padding: 20,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  applicationCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 12,
    padding: 20,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  jobCardHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  companyLogo: {
    width: 56,
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  companyLogoText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
  },
  jobTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    lineHeight: 24,
    marginBottom: 4,
  },
  jobCompany: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    lineHeight: 21,
    marginBottom: 8,
  },
  jobLocation: {
    fontSize: 13,
    fontWeight: '500',
    color: '#0A3289',
    lineHeight: 20,
    marginBottom: 12,
  },
  jobTags: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    flexWrap: 'wrap',
  },
  jobTag: {
    backgroundColor: '#f5f5f5',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  jobTagText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
    lineHeight: 18,
  },
  salaryContainer: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  salaryText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10b981',
    lineHeight: 21,
  },
  applicationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  applicantInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f0f0f0',
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
  },
  applicantDetails: {
    flex: 1,
    marginRight: 12,
  },
  applicantName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
    marginBottom: 2,
  },
  applicantContact: {
    fontSize: 13,
    color: '#0A3289',
    fontWeight: '500',
    marginBottom: 4,
  },
  applicantBio: {
    fontSize: 13,
    color: '#4b5563',
    lineHeight: 18,
    marginBottom: 6,
  },
  submittedByText: {
    fontSize: 11,
    color: '#9ca3af',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusPending: {
    backgroundColor: '#fff7ed',
  },
  statusAccepted: {
    backgroundColor: '#ecfdf5',
  },
  statusRejected: {
    backgroundColor: '#fef2f2',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusTextPending: {
    color: '#ea580c',
  },
  statusTextAccepted: {
    color: '#10b981',
  },
  statusTextRejected: {
    color: '#ef4444',
  },
  applicationJobDetails: {
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  appJobTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  appJobCompany: {
    fontSize: 14,
    color: '#666',
  },
  appDate: {
    fontSize: 12,
    color: '#999',
  },
  appFooter: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptButton: {
    backgroundColor: '#10b981',
  },
  rejectButton: {
    backgroundColor: '#fee2e2',
  },
  acceptButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  rejectButtonText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '600',
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
    marginTop: 8,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  backButtonText: {
    fontSize: 14,
    color: '#0A3289',
    fontWeight: '600',
    marginLeft: 4,
  },
  subHeaderTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    flex: 1,
  },
  jobGroupCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 12,
    padding: 16,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  jobGroupInfo: {
    flex: 1,
    marginRight: 12,
  },
  jobGroupTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  jobGroupCompany: {
    fontSize: 14,
    color: '#666',
  },
  jobGroupRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  countBadge: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0A3289',
  },
});
