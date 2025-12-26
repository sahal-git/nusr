import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, ActivityIndicator, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useState } from 'react';
import { X } from 'lucide-react-native';

interface JobApplicationModalProps {
    visible: boolean;
    onClose: () => void;
    jobTitle: string;
    onSubmit: (data: { applicant_name: string; biodata: string; contact_info: string }) => Promise<void>;
}

export default function JobApplicationModal({ visible, onClose, jobTitle, onSubmit }: JobApplicationModalProps) {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        applicant_name: '',
        biodata: '',
        contact_info: '',
    });

    const updateField = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSubmit = async () => {
        if (!formData.applicant_name.trim()) {
            Alert.alert('Validation Error', 'Please enter the applicant name');
            return;
        }
        if (!formData.biodata.trim()) {
            Alert.alert('Validation Error', 'Please enter biodata / resume details');
            return;
        }
        if (!formData.contact_info.trim()) {
            Alert.alert('Validation Error', 'Please enter contact number');
            return;
        }

        setLoading(true);
        try {
            await onSubmit(formData);
            // Reset form on success (will be handled by parent or here if successful)
            setFormData({
                applicant_name: '',
                biodata: '',
                contact_info: '',
            });
        } catch (error) {
            console.error('Submission error:', error);
            // Alert is handled by parent usually, but we can do it here if onSubmit throws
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
                        <View>
                            <Text style={styles.headerTitle}>Apply for Job</Text>
                            <Text style={styles.headerSubtitle}>{jobTitle}</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <X size={24} color="#000" strokeWidth={2} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                        <View style={styles.section}>
                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Name of Applicant *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter full name"
                                    placeholderTextColor="#999"
                                    value={formData.applicant_name}
                                    onChangeText={(value) => updateField('applicant_name', value)}
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Contact Number *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Mobile number or email"
                                    placeholderTextColor="#999"
                                    value={formData.contact_info}
                                    onChangeText={(value) => updateField('contact_info', value)}
                                    keyboardType="phone-pad"
                                />
                            </View>

                            <View style={styles.formGroup}>
                                <Text style={styles.label}>Biodata / Resume Details *</Text>
                                <TextInput
                                    style={[styles.input, styles.textArea]}
                                    placeholder="Brief bio or link to resume..."
                                    placeholderTextColor="#999"
                                    value={formData.biodata}
                                    onChangeText={(value) => updateField('biodata', value)}
                                    multiline
                                    numberOfLines={4}
                                    textAlignVertical="top"
                                />
                            </View>
                        </View>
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
                                <Text style={styles.submitButtonText}>Submit Application</Text>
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
        paddingTop: 8,
        height: 'auto',
        maxHeight: '80%',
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
    headerSubtitle: {
        fontSize: 14,
        color: '#666',
        marginTop: 2,
    },
    closeButton: {
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        maxHeight: 400,
    },
    section: {
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    formGroup: {
        marginBottom: 16,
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
        minHeight: 100,
        paddingTop: 12,
    },
    footer: {
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
        backgroundColor: '#fff',
        paddingBottom: Platform.OS === 'ios' ? 32 : 16,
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
