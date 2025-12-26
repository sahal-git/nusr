import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useState, useEffect } from 'react';
import { X } from 'lucide-react-native';
import { useJobs } from '../hooks/useJobs';

interface JobFormModalProps {
    visible: boolean;
    onClose: () => void;
    jobId?: string;
    job?: any;
}

export default function JobFormModal({ visible, onClose, jobId, job }: JobFormModalProps) {
    const { createJob, updateJob } = useJobs();
    const [loading, setLoading] = useState(false);

    const [formData, setFormData] = useState({
        title: job?.title || '',
        company: job?.company || '',
        company_logo: job?.company_logo || '',
        company_logo_bg: job?.company_logo_bg || '#0A3289',
        location: job?.location || '',
        job_type: job?.job_type || 'Full Time',
        working_model: job?.working_model || 'Remote',
        level: job?.level || 'Mid-Level',
        category: job?.category || '',
        salary_min: job?.salary_min?.toString() || '',
        salary_max: job?.salary_max?.toString() || '',
        salary_period: job?.salary_period || 'monthly',
        currency: job?.currency || 'INR',
        description: job?.description || '',
        requirements: job?.requirements || '',
    });

    // Update form data when job prop changes
    useEffect(() => {
        if (job) {
            setFormData({
                title: job.title || '',
                company: job.company || '',
                company_logo: job.company_logo || '',
                company_logo_bg: job.company_logo_bg || '#0A3289',
                location: job.location || '',
                job_type: job.job_type || 'Full Time',
                working_model: job.working_model || 'Remote',
                level: job.level || 'Mid-Level',
                category: job.category || '',
                salary_min: job.salary_min?.toString() || '',
                salary_max: job.salary_max?.toString() || '',
                salary_period: job.salary_period || 'monthly',
                currency: job.currency || 'INR',
                description: job.description || '',
                requirements: job.requirements || '',
            });
        }
    }, [job]);

    const updateField = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = async () => {
        // Validation
        if (!formData.title.trim()) {
            Alert.alert('Validation Error', 'Please enter a job title');
            return;
        }
        if (!formData.company.trim()) {
            Alert.alert('Validation Error', 'Please enter a company name');
            return;
        }

        setLoading(true);

        const jobData = {
            title: formData.title,
            company: formData.company,
            company_logo: formData.company_logo || formData.company.charAt(0).toUpperCase(),
            company_logo_bg: formData.company_logo_bg,
            location: formData.location,
            job_type: formData.job_type,
            working_model: formData.working_model,
            level: formData.level,
            category: formData.category,
            salary_min: parseFloat(formData.salary_min) || 0,
            salary_max: parseFloat(formData.salary_max) || 0,
            salary_period: formData.salary_period,
            currency: formData.currency,
            description: formData.description,
            requirements: formData.requirements,
            is_active: true,
        };

        try {
            if (jobId) {
                const { error } = await updateJob(jobId, jobData);
                if (error) {
                    Alert.alert('Error', error);
                } else {
                    Alert.alert('Success', 'Job updated successfully');
                    onClose();
                }
            } else {
                const { error } = await createJob(jobData as any);
                if (error) {
                    Alert.alert('Error', error);
                } else {
                    Alert.alert('Success', 'Job created successfully');
                    // Reset form
                    setFormData({
                        title: '',
                        company: '',
                        company_logo: '',
                        company_logo_bg: '#0A3289',
                        location: '',
                        job_type: 'Full Time',
                        working_model: 'Remote',
                        level: 'Mid-Level',
                        category: '',
                        salary_min: '',
                        salary_max: '',
                        salary_period: 'monthly',
                        currency: 'INR',
                        description: '',
                        requirements: '',
                    });
                    onClose();
                }
            }
        } catch (error) {
            Alert.alert('Error', 'An unexpected error occurred');
            console.error('Submit error:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.modalOverlay}>
                <TouchableOpacity
                    style={styles.modalBackdrop}
                    activeOpacity={1}
                    onPress={onClose}
                />
                <View style={styles.modalContainer}>
                    <View style={styles.header}>
                        <Text style={styles.headerTitle}>{jobId ? 'Edit Job' : 'Create Job'}</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <X size={24} color="#000" strokeWidth={2} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Basic Information</Text>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Job Title *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="e.g. Senior Product Designer"
                                    placeholderTextColor="#999"
                                    value={formData.title}
                                    onChangeText={(value) => updateField('title', value)}
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Company *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="e.g. Google"
                                    placeholderTextColor="#999"
                                    value={formData.company}
                                    onChangeText={(value) => updateField('company', value)}
                                />
                            </View>

                            <View style={styles.formRow}>
                                <View style={[styles.formGroup, { flex: 1 }]}>
                                    <Text style={styles.label}>Logo</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="G"
                                        placeholderTextColor="#999"
                                        value={formData.company_logo}
                                        onChangeText={(value) => updateField('company_logo', value)}
                                        maxLength={2}
                                    />
                                </View>

                                <View style={[styles.formGroup, { flex: 1 }]}>
                                    <Text style={styles.label}>Color</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="#0A3289"
                                        placeholderTextColor="#999"
                                        value={formData.company_logo_bg}
                                        onChangeText={(value) => updateField('company_logo_bg', value)}
                                    />
                                </View>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Location</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="e.g. San Francisco, CA"
                                    placeholderTextColor="#999"
                                    value={formData.location}
                                    onChangeText={(value) => updateField('location', value)}
                                />
                            </View>
                        </View>

                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Job Details</Text>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Job Type</Text>
                                <View style={styles.optionsRow}>
                                    {['Full Time', 'Part Time', 'Contract', 'Internship'].map((type) => (
                                        <TouchableOpacity
                                            key={type}
                                            style={[
                                                styles.optionButton,
                                                formData.job_type === type && styles.optionButtonActive
                                            ]}
                                            onPress={() => updateField('job_type', type)}
                                        >
                                            <Text style={[
                                                styles.optionButtonText,
                                                formData.job_type === type && styles.optionButtonTextActive
                                            ]}>
                                                {type}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Working Model</Text>
                                <View style={styles.optionsRow}>
                                    {['Remote', 'Hybrid', 'On-site'].map((model) => (
                                        <TouchableOpacity
                                            key={model}
                                            style={[
                                                styles.optionButton,
                                                formData.working_model === model && styles.optionButtonActive
                                            ]}
                                            onPress={() => updateField('working_model', model)}
                                        >
                                            <Text style={[
                                                styles.optionButtonText,
                                                formData.working_model === model && styles.optionButtonTextActive
                                            ]}>
                                                {model}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Experience Level</Text>
                                <View style={styles.optionsRow}>
                                    {['Entry', 'Mid-Level', 'Senior', 'Lead'].map((level) => (
                                        <TouchableOpacity
                                            key={level}
                                            style={[
                                                styles.optionButton,
                                                formData.level === level && styles.optionButtonActive
                                            ]}
                                            onPress={() => updateField('level', level)}
                                        >
                                            <Text style={[
                                                styles.optionButtonText,
                                                formData.level === level && styles.optionButtonTextActive
                                            ]}>
                                                {level}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        </View>

                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Salary Range</Text>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Currency</Text>
                                <View style={styles.optionsRow}>
                                    {['INR', 'USD', 'AED', 'SAR', 'EUR', 'GBP'].map((curr) => (
                                        <TouchableOpacity
                                            key={curr}
                                            style={[
                                                styles.optionButton,
                                                formData.currency === curr && styles.optionButtonActive
                                            ]}
                                            onPress={() => updateField('currency', curr)}
                                        >
                                            <Text style={[
                                                styles.optionButtonText,
                                                formData.currency === curr && styles.optionButtonTextActive
                                            ]}>
                                                {curr}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>

                            <View style={styles.formRow}>
                                <View style={[styles.formGroup, { flex: 1 }]}>
                                    <Text style={styles.label}>Min ($)</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="10000"
                                        placeholderTextColor="#999"
                                        value={formData.salary_min}
                                        onChangeText={(value) => updateField('salary_min', value)}
                                        keyboardType="numeric"
                                    />
                                </View>

                                <View style={[styles.formGroup, { flex: 1 }]}>
                                    <Text style={styles.label}>Max ($)</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="15000"
                                        placeholderTextColor="#999"
                                        value={formData.salary_max}
                                        onChangeText={(value) => updateField('salary_max', value)}
                                        keyboardType="numeric"
                                    />
                                </View>
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Period</Text>
                                <View style={styles.optionsRow}>
                                    {['hourly', 'daily', 'weekly', 'monthly', 'yearly'].map((period) => (
                                        <TouchableOpacity
                                            key={period}
                                            style={[
                                                styles.optionButton,
                                                formData.salary_period === period && styles.optionButtonActive
                                            ]}
                                            onPress={() => updateField('salary_period', period)}
                                        >
                                            <Text style={[
                                                styles.optionButtonText,
                                                formData.salary_period === period && styles.optionButtonTextActive
                                            ]}>
                                                {period.charAt(0).toUpperCase() + period.slice(1)}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        </View>

                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>Description</Text>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Job Description</Text>
                                <TextInput
                                    style={[styles.input, styles.textArea]}
                                    placeholder="Describe the role..."
                                    placeholderTextColor="#999"
                                    value={formData.description}
                                    onChangeText={(value) => updateField('description', value)}
                                    multiline
                                    numberOfLines={4}
                                    textAlignVertical="top"
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Requirements</Text>
                                <TextInput
                                    style={[styles.input, styles.textArea]}
                                    placeholder="• 5+ years experience&#10;• Strong skills..."
                                    placeholderTextColor="#999"
                                    value={formData.requirements}
                                    onChangeText={(value) => updateField('requirements', value)}
                                    multiline
                                    numberOfLines={4}
                                    textAlignVertical="top"
                                />
                            </View>
                        </View>

                        <View style={{ height: 100 }} />
                    </ScrollView>

                    <View style={styles.footer}>
                        <TouchableOpacity
                            style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                            onPress={handleSubmit}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={styles.submitButtonText}>
                                    {jobId ? 'Update Job' : 'Create Job'}
                                </Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modalBackdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContainer: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        height: Platform.OS === 'android' ? '90%' : undefined,
        maxHeight: Platform.OS === 'ios' ? '90%' : undefined,
        paddingTop: 8,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#000',
    },
    closeButton: {
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        flex: 1,
    },
    section: {
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#000',
        marginBottom: 16,
    },
    formGroup: {
        marginBottom: 16,
    },
    formRow: {
        flexDirection: 'row',
        gap: 12,
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
        color: '#000',
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#f5f5f5',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 15,
        color: '#000',
    },
    textArea: {
        minHeight: 80,
        paddingTop: 12,
    },
    optionsRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    optionButton: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 16,
        backgroundColor: '#f5f5f5',
    },
    optionButtonActive: {
        backgroundColor: '#dbeafe',
    },
    optionButtonText: {
        fontSize: 13,
        fontWeight: '500',
        color: '#666',
    },
    optionButtonTextActive: {
        color: '#0A3289',
        fontWeight: '600',
    },
    footer: {
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
        backgroundColor: '#fff',
    },
    submitButton: {
        backgroundColor: '#0A3289',
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
    },
    submitButtonDisabled: {
        opacity: 0.6,
    },
    submitButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#fff',
    },
});
