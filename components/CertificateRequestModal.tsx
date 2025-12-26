import { View, Text, StyleSheet, Modal, ScrollView, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { X, Calendar } from 'lucide-react-native';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';

interface CertificateRequestModalProps {
    visible: boolean;
    onClose: () => void;
    residenceId: string;
    onSuccess: () => void;
}

export default function CertificateRequestModal({ visible, onClose, residenceId, onSuccess }: CertificateRequestModalProps) {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        groom_name: '',
        groom_father: '',
        groom_mother: '',
        bride_name: '',
        bride_father: '',
        bride_mother: '',
        place_of_nikah: '',
        led_by: '',
        date_of_nikah: new Date().toISOString().split('T')[0],
    });

    const handleChange = (key: string, value: string) => {
        setFormData(prev => ({ ...prev, [key]: value }));
    };

    const handleSubmit = async () => {
        if (!formData.groom_name || !formData.bride_name || !formData.place_of_nikah) {
            Alert.alert('Error', 'Please fill in required fields');
            return;
        }

        try {
            setLoading(true);
            const { error } = await supabase.from('certificate_requests').insert({
                residence_id: residenceId,
                type: 'nikah',
                status: 'pending',
                details: formData,
            });

            if (error) throw error;

            Alert.alert('Success', 'Request submitted successfully');
            setFormData({
                groom_name: '',
                groom_father: '',
                groom_mother: '',
                bride_name: '',
                bride_father: '',
                bride_mother: '',
                place_of_nikah: '',
                led_by: '',
                date_of_nikah: new Date().toISOString().split('T')[0],
            });
            onSuccess();
            onClose();
        } catch (error) {
            console.error('Error submitting request:', error);
            Alert.alert('Error', 'Failed to submit request');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Request Nikah Certificate</Text>
                        <TouchableOpacity onPress={onClose}>
                            <X size={24} color="#999" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
                        <Text style={styles.sectionTitle}>Groom Details</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Groom Name *"
                            value={formData.groom_name}
                            onChangeText={(t) => handleChange('groom_name', t)}
                        />
                        <TextInput
                            style={styles.input}
                            placeholder="Groom's Father Name"
                            value={formData.groom_father}
                            onChangeText={(t) => handleChange('groom_father', t)}
                        />
                        <TextInput
                            style={styles.input}
                            placeholder="Groom's Mother Name"
                            value={formData.groom_mother}
                            onChangeText={(t) => handleChange('groom_mother', t)}
                        />

                        <Text style={styles.sectionTitle}>Bride Details</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Bride Name *"
                            value={formData.bride_name}
                            onChangeText={(t) => handleChange('bride_name', t)}
                        />
                        <TextInput
                            style={styles.input}
                            placeholder="Bride's Father Name"
                            value={formData.bride_father}
                            onChangeText={(t) => handleChange('bride_father', t)}
                        />
                        <TextInput
                            style={styles.input}
                            placeholder="Bride's Mother Name"
                            value={formData.bride_mother}
                            onChangeText={(t) => handleChange('bride_mother', t)}
                        />

                        <Text style={styles.sectionTitle}>Nikah Details</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Place of Nikah *"
                            value={formData.place_of_nikah}
                            onChangeText={(t) => handleChange('place_of_nikah', t)}
                        />
                        <TextInput
                            style={styles.input}
                            placeholder="Led By (Imam/Person)"
                            value={formData.led_by}
                            onChangeText={(t) => handleChange('led_by', t)}
                        />
                        <View style={styles.dateInputContainer}>
                            <Text style={styles.dateLabel}>Date of Nikah (YYYY-MM-DD)</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="YYYY-MM-DD"
                                value={formData.date_of_nikah}
                                onChangeText={(t) => handleChange('date_of_nikah', t)}
                            />
                        </View>

                        <TouchableOpacity
                            style={[styles.submitButton, loading && styles.disabledButton]}
                            onPress={handleSubmit}
                            disabled={loading}>
                            <Text style={styles.submitButtonText}>{loading ? 'Submitting...' : 'Submit Request'}</Text>
                        </TouchableOpacity>
                        <View style={{ height: 40 }} />
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        height: '90%',
        padding: 20,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#000',
    },
    form: {
        flex: 1,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#0A3289',
        marginTop: 16,
        marginBottom: 12,
    },
    input: {
        backgroundColor: '#f5f5f5',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        fontSize: 14,
        color: '#000',
    },
    dateInputContainer: {
        marginBottom: 12
    },
    dateLabel: {
        fontSize: 12,
        color: '#666',
        marginBottom: 4,
        marginLeft: 4
    },
    submitButton: {
        backgroundColor: '#0A3289',
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 20,
    },
    disabledButton: {
        opacity: 0.7,
    },
    submitButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});
