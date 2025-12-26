import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import { ArrowLeft, Share2, Briefcase, Wallet, Monitor, BarChart3, Edit, Trash2 } from 'lucide-react-native';
import { useUser } from '@/contexts/UserContext';
import { useJob, useJobApplications, useJobs } from '../../hooks/useJobs';
import JobFormModal from '../../components/JobFormModal';
import JobApplicationModal from '../../components/JobApplicationModal';

export default function JobDetailScreen() {
  const { profile } = useUser();
  const { id } = useLocalSearchParams();
  const { job, myApplications, loading, fetchJob } = useJob(id as string);
  const hasApplied = myApplications && myApplications.length > 0;
  const { deleteJob } = useJobs(); // Import useJobs for generic actions
  const { applyForJob } = useJobApplications();
  const [activeTab, setActiveTab] = useState<'about' | 'company' | 'review' | 'application'>('about');
  const [deleting, setDeleting] = useState(false);
  const [applying, setApplying] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showApplicationModal, setShowApplicationModal] = useState(false);

  // Need useJobs for delete logic
  // Wait, I can't call useJobs() just for delete inside here efficiently if I didn't export it separately. 
  // Actually I did.

  const formatSalary = (min: number | undefined, max: number | undefined, currency: string | undefined) => {
    if (!min || !max) return 'Not specified';
    const formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
    return `${formatter.format(min)} - ${formatter.format(max)}`;
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Job',
      'Are you sure you want to delete this job? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (!job) return;
            setDeleting(true);
            const { error } = await deleteJob(job.id);
            setDeleting(false);

            if (error) {
              Alert.alert('Error', error);
            } else {
              Alert.alert('Success', 'Job deleted successfully', [
                { text: 'OK', onPress: () => router.back() }
              ]);
            }
          },
        },
      ]
    );
  };

  const handleApply = async () => {
    if (!profile) {
      Alert.alert('Error', 'You must be logged in to apply');
      return;
    }
    setShowApplicationModal(true);
  };

  const handleSubmitApplication = async (data: { applicant_name: string; biodata: string; contact_info: string }) => {
    if (!job || !profile) return;

    setApplying(true);
    const { error } = await applyForJob(job.id, profile.id, data);

    if (error) {
      Alert.alert('Error', error);
      setApplying(false);
    } else {
      Alert.alert('Success', 'Application submitted successfully!');
      fetchJob(); // Refresh to update hasApplied status
      setShowApplicationModal(false);
      setApplying(false);
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'reviewed':
        return { bg: '#fef9c3', text: '#000', label: 'On Review' }; // Yellow
      case 'accepted':
        return { bg: '#10b981', text: '#fff', label: 'Approved' }; // Green
      case 'rejected':
        return { bg: '#ef4444', text: '#fff', label: 'Rejected' }; // Red
      default:
        return { bg: '#6b7280', text: '#fff', label: 'Pending' }; // Gray
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ArrowLeft size={24} color="#000" strokeWidth={2} />
          </TouchableOpacity>
        </View>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#0A3289" />
          <Text style={styles.loadingText}>Loading job details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!job) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ArrowLeft size={24} color="#000" strokeWidth={2} />
          </TouchableOpacity>
        </View>
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>⚠️ Job not found</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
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
        <View style={styles.headerActions}>
          {profile?.user_role !== 'residence' && (
            <>
              <TouchableOpacity onPress={() => setShowEditForm(true)}>
                <Edit size={24} color="#000" strokeWidth={2} />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleDelete} disabled={deleting}>
                <Trash2 size={24} color={deleting ? '#999' : '#ef4444'} strokeWidth={2} />
              </TouchableOpacity>
            </>
          )}
          <TouchableOpacity>
            <Share2 size={24} color="#000" strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.jobHeader}>
          <View style={[styles.companyLogo, { backgroundColor: job.company_logo_bg }]}>
            <Text style={styles.companyLogoText}>{job.company_logo}</Text>
          </View>
          <Text style={styles.jobTitle}>{job.title}</Text>
          <Text style={styles.jobCompany}>{job.company}</Text>
          <View style={styles.locationContainer}>
            <Text style={styles.locationText}>📍 {job.location}</Text>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <View style={styles.statIcon}>
              <Wallet size={24} color="#0A3289" strokeWidth={2} />
            </View>
            <Text style={styles.statLabel}>Salary ({job.salary_period})</Text>
            <Text style={styles.statValue}>{formatSalary(job.salary_min, job.salary_max, job.currency)}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={styles.statIcon}>
              <Briefcase size={24} color="#0A3289" strokeWidth={2} />
            </View>
            <Text style={styles.statLabel}>Job Type</Text>
            <Text style={styles.statValue}>{job.job_type}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={styles.statIcon}>
              <Monitor size={24} color="#0A3289" strokeWidth={2} />
            </View>
            <Text style={styles.statLabel}>Working Model</Text>
            <Text style={styles.statValue}>{job.working_model}</Text>
          </View>

          <View style={styles.statCard}>
            <View style={styles.statIcon}>
              <BarChart3 size={24} color="#0A3289" strokeWidth={2} />
            </View>
            <Text style={styles.statLabel}>Level</Text>
            <Text style={styles.statValue}>{job.level}</Text>
          </View>
        </View>

        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'about' && styles.tabActive]}
            onPress={() => setActiveTab('about')}
          >
            <Text style={[styles.tabText, activeTab === 'about' && styles.tabTextActive]}>
              About
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'company' && styles.tabActive]}
            onPress={() => setActiveTab('company')}
          >
            <Text style={[styles.tabText, activeTab === 'company' && styles.tabTextActive]}>
              Company
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'review' && styles.tabActive]}
            onPress={() => setActiveTab('review')}
          >
            <Text style={[styles.tabText, activeTab === 'review' && styles.tabTextActive]}>
              Review
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'application' && styles.tabActive]}
            onPress={() => setActiveTab('application')}
          >
            <Text style={[styles.tabText, activeTab === 'application' && styles.tabTextActive]}>
              Application
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tabContent}>
          {activeTab === 'about' && (
            <View style={styles.aboutContent}>
              <Text style={styles.sectionTitle}>Job Description</Text>
              <Text style={styles.sectionText}>
                {job.description || `We are looking for a talented ${job.title} to join our team at ${job.company}. This is a ${job.job_type.toLowerCase()} position with ${job.working_model.toLowerCase()} work arrangement.`}
              </Text>

              <Text style={styles.sectionTitle}>Requirements</Text>
              <Text style={styles.sectionText}>
                {job.requirements || `• Proven experience as a ${job.title}\n• Strong portfolio demonstrating relevant skills\n• Excellent communication and teamwork abilities\n• ${job.level} level experience preferred`}
              </Text>

              <Text style={styles.sectionTitle}>Benefits</Text>
              <Text style={styles.sectionText}>
                • Competitive salary package{'\n'}
                • Health insurance{'\n'}
                • Professional development opportunities{'\n'}
                • Flexible working hours{'\n'}
                • {job.working_model} work environment
              </Text>
            </View>
          )}

          {activeTab === 'company' && (
            <View style={styles.aboutContent}>
              <Text style={styles.sectionTitle}>About {job.company}</Text>
              <Text style={styles.sectionText}>
                {job.company} is a leading company in the industry, dedicated to innovation and excellence. We foster a collaborative work environment where talented professionals can grow and thrive.
              </Text>

              <Text style={styles.sectionTitle}>Company Culture</Text>
              <Text style={styles.sectionText}>
                We believe in work-life balance, continuous learning, and creating meaningful impact through our work. Our team is diverse, inclusive, and passionate about what we do.
              </Text>
            </View>
          )}

          {activeTab === 'review' && (
            <View style={styles.aboutContent}>
              <Text style={styles.sectionTitle}>Employee Reviews</Text>
              <Text style={styles.sectionText}>
                Reviews and ratings will appear here once available.
              </Text>
            </View>
          )}

          {activeTab === 'application' && (
            <View style={styles.applicationsSection}>
              {myApplications.length > 0 ? (
                <>
                  <Text style={styles.sectionTitle}>Your Applications ({myApplications.length})</Text>
                  {myApplications.map((app) => {
                    const statusStyle = getStatusStyle(app.status);
                    return (
                      <View key={app.id} style={styles.applicationCard}>
                        <View style={styles.appHeader}>
                          <Text style={styles.applicantName}>{app.applicant_name}</Text>
                          <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                            <Text style={[styles.statusText, { color: statusStyle.text }]}>
                              {statusStyle.label}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.appContact} numberOfLines={1}>
                          {app.contact_info} • {new Date(app.created_at).toLocaleDateString()}
                        </Text>
                      </View>
                    );
                  })}
                </>
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyStateText}>No applications submitted yet.</Text>
                </View>
              )}
            </View>
          )}
        </View>


      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.applyButton, hasApplied && styles.appliedButton]}
          onPress={handleApply}
          disabled={applying}
        >
          {applying ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.applyButtonText}>
              {hasApplied ? 'Apply for Another Person' : 'Apply for Job'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <JobFormModal
        visible={showEditForm}
        onClose={() => {
          setShowEditForm(false);
          fetchJob();
        }}
        jobId={job.id}
        job={job}
      />

      <JobApplicationModal
        visible={showApplicationModal}
        onClose={() => setShowApplicationModal(false)}
        jobTitle={job.title}
        onSubmit={handleSubmitApplication}
      />
    </SafeAreaView >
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
  headerActions: {
    flexDirection: 'row',
    gap: 16,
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
  backButton: {
    backgroundColor: '#0A3289',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  jobHeader: {
    backgroundColor: '#fff',
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  companyLogo: {
    width: 80,
    height: 80,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  companyLogoText: {
    fontSize: 36,
    fontWeight: '700',
    color: '#fff',
  },
  jobTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#000',
    lineHeight: 32,
    marginBottom: 8,
    textAlign: 'center',
  },
  jobCompany: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    lineHeight: 21,
    marginBottom: 8,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0A3289',
    lineHeight: 21,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
  },
  statCard: {
    width: '48%',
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
    fontSize: 15,
    fontWeight: '600',
    color: '#0A3289',
    lineHeight: 22,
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
    paddingBottom: 100,
  },
  aboutContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    lineHeight: 24,
    marginBottom: 12,
    marginTop: 16,
  },
  sectionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    lineHeight: 21,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  applyButton: {
    backgroundColor: '#0A3289',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  appliedButton: {
    backgroundColor: '#10b981',
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  applicationsSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#666',
  },
  applicationCard: {
    backgroundColor: '#f9fafb',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  appHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  applicantName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  appContact: {
    fontSize: 13,
    color: '#6b7280',
  },
});