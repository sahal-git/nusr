import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Modal, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useCallback } from 'react';
import { useFocusEffect, router, Stack } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/contexts/UserContext';
import { FileText, Plus, ChevronRight, X, ArrowLeft } from 'lucide-react-native';
import CertificateRequestModal from '@/components/CertificateRequestModal';

interface CertificateRequest {
    id: string;
    residence_id: string;
    type: string;
    status: 'pending' | 'approved' | 'rejected';
    details: any;
    created_at: string;
}

export default function MyCertificatesScreen() {
    const { session, profile } = useUser();
    const [requests, setRequests] = useState<CertificateRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [residenceId, setResidenceId] = useState<string | null>(null);
    const [showCertModal, setShowCertModal] = useState(false);
    const [viewingCertificate, setViewingCertificate] = useState<CertificateRequest | null>(null);

    useFocusEffect(
        useCallback(() => {
            fetchData();
        }, [session])
    );

    const fetchData = async () => {
        if (!session?.user) return;
        try {
            setLoading(true);
            // 1. Get Residence ID linked to this Account
            const { data: residenceData, error: residenceError } = await supabase
                .from('residences')
                .select('id')
                .eq('user_id', session.user.id)
                .maybeSingle();

            if (residenceError) throw residenceError;

            if (residenceData) {
                setResidenceId(residenceData.id);
                // 2. Fetch Requests
                const { data: requestData, error: requestError } = await supabase
                    .from('certificate_requests')
                    .select('*')
                    .eq('residence_id', residenceData.id)
                    .order('created_at', { ascending: false });

                if (requestError) throw requestError;
                setRequests(requestData || []);
            }
        } catch (error) {
            console.error('Error fetching certificates:', error);
            Alert.alert('Error', 'Failed to load certificates');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateSuccess = () => {
        fetchData();
    };

    if (loading && !requests.length) {
        return (
            <View style={[styles.container, styles.centerContent]}>
                <ActivityIndicator size="large" color="#0A3289" />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Stack.Screen options={{ headerShown: false }} />

            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}>
                    <ArrowLeft size={24} color="#000" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>My Certificates</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {residenceId ? (
                    <>
                        <TouchableOpacity
                            style={styles.createButton}
                            onPress={() => setShowCertModal(true)}
                        >
                            <Plus size={20} color="#fff" />
                            <Text style={styles.createButtonText}>Request New Certificate</Text>
                        </TouchableOpacity>

                        {requests.length === 0 ? (
                            <View style={styles.emptyState}>
                                <View style={styles.iconContainer}>
                                    <FileText size={48} color="#999" strokeWidth={2} />
                                </View>
                                <Text style={styles.emptyTitle}>No Request History</Text>
                                <Text style={styles.emptyText}>You haven't requested any certificates yet.</Text>
                            </View>
                        ) : (
                            <View style={styles.listContainer}>
                                {requests.map((req) => (
                                    <TouchableOpacity
                                        key={req.id}
                                        style={styles.card}
                                        onPress={() => {
                                            if (req.status === 'approved') {
                                                setViewingCertificate(req);
                                            } else {
                                                Alert.alert('Request Status', `This request is currently ${req.status}.`);
                                            }
                                        }}
                                    >
                                        <View style={styles.cardIcon}>
                                            <FileText size={24} color={req.status === 'approved' ? '#0A3289' : '#999'} />
                                        </View>
                                        <View style={styles.cardInfo}>
                                            <Text style={styles.cardTitle}>{req.type.toUpperCase()} Certificate</Text>
                                            <Text style={styles.cardDate}>Requested on {new Date(req.created_at).toLocaleDateString()}</Text>
                                        </View>
                                        <View style={[
                                            styles.statusBadge,
                                            req.status === 'approved' ? styles.badgeApproved :
                                                req.status === 'rejected' ? styles.badgeRejected : styles.badgePending
                                        ]}>
                                            <Text style={[
                                                styles.statusText,
                                                req.status === 'approved' ? styles.textApproved :
                                                    req.status === 'rejected' ? styles.textRejected : styles.textPending
                                            ]}>{req.status}</Text>
                                        </View>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                    </>
                ) : (
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyText}>You are not linked to any residence.</Text>
                    </View>
                )}
            </ScrollView>

            {residenceId && (
                <CertificateRequestModal
                    visible={showCertModal}
                    onClose={() => setShowCertModal(false)}
                    residenceId={residenceId}
                    onSuccess={handleCreateSuccess}
                />
            )}

            {/* Viewing Modal */}
            <Modal
                visible={!!viewingCertificate}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setViewingCertificate(null)}
            >
                <View style={styles.certViewContainer}>
                    <View style={styles.certViewHeader}>
                        <Text style={styles.certViewTitle}>Certificate Details</Text>
                        <TouchableOpacity onPress={() => setViewingCertificate(null)}>
                            <X size={24} color="#000" />
                        </TouchableOpacity>
                    </View>
                    {viewingCertificate && (
                        <ScrollView style={styles.certContent}>
                            <View style={styles.certPaper}>
                                <View style={{ alignItems: 'center', marginBottom: 20 }}>
                                    <Text style={{ fontSize: 24, fontWeight: 'bold', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', color: '#0A3289' }}>
                                        {viewingCertificate.type === 'nikah' ? 'NIKAH CERTIFICATE' : 'CERTIFICATE'}
                                    </Text>
                                    <Text style={{ marginTop: 8, color: '#666' }}>Official Record</Text>
                                </View>

                                {viewingCertificate.type === 'nikah' && (
                                    <>
                                        <View style={styles.certRow}>
                                            <Text style={styles.certLabel}>Groom:</Text>
                                            <Text style={styles.certValue}>{viewingCertificate.details.groom_name}</Text>
                                        </View>
                                        <View style={styles.certRow}>
                                            <Text style={styles.certLabel}>Bride:</Text>
                                            <Text style={styles.certValue}>{viewingCertificate.details.bride_name}</Text>
                                        </View>
                                        <View style={styles.certRow}>
                                            <Text style={styles.certLabel}>Date:</Text>
                                            <Text style={styles.certValue}>{viewingCertificate.details.date_of_nikah}</Text>
                                        </View>
                                        <View style={styles.certRow}>
                                            <Text style={styles.certLabel}>Place:</Text>
                                            <Text style={styles.certValue}>{viewingCertificate.details.place_of_nikah}</Text>
                                        </View>
                                        <View style={styles.certRow}>
                                            <Text style={styles.certLabel}>Led By:</Text>
                                            <Text style={styles.certValue}>{viewingCertificate.details.led_by}</Text>
                                        </View>
                                    </>
                                )}

                                <View style={{ marginTop: 40, alignItems: 'center' }}>
                                    <View style={{ borderTopWidth: 1, width: 200, borderColor: '#000', paddingTop: 8 }}>
                                        <Text style={{ textAlign: 'center' }}>Authorized Signature</Text>
                                    </View>
                                </View>
                            </View>
                        </ScrollView>
                    )}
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
    centerContent: {
        justifyContent: 'center',
        alignItems: 'center',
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
        fontSize: 18,
        fontWeight: '600',
        color: '#000',
    },
    content: {
        padding: 20,
    },
    createButton: {
        flexDirection: 'row',
        backgroundColor: '#0A3289',
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginBottom: 24,
    },
    createButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 40,
    },
    iconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#f5f5f5',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#000',
        marginBottom: 8,
    },
    emptyText: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
    },
    listContainer: {
        gap: 12,
    },
    card: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
    },
    cardIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#f5f5f5',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
    },
    cardInfo: {
        flex: 1,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000',
        marginBottom: 4,
    },
    cardDate: {
        fontSize: 12,
        color: '#666',
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
        textTransform: 'capitalize',
    },
    badgePending: { backgroundColor: '#fff7ed' },
    badgeApproved: { backgroundColor: '#eff6ff' },
    badgeRejected: { backgroundColor: '#fef2f2' },
    textPending: { color: '#c2410c' },
    textApproved: { color: '#1d4ed8' },
    textRejected: { color: '#b91c1c' },

    // View Modal Styles
    certViewContainer: {
        flex: 1,
        backgroundColor: '#f5f5f5',
        paddingTop: 60,
    },
    certViewHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    certViewTitle: {
        fontSize: 20,
        fontWeight: '700',
    },
    certContent: {
        flex: 1,
        padding: 20,
    },
    certPaper: {
        backgroundColor: '#fff',
        padding: 40,
        borderRadius: 8,
        borderWidth: 10,
        borderColor: '#f0f0f0',
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
        minHeight: 500,
    },
    certRow: {
        flexDirection: 'row',
        marginBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        paddingBottom: 8,
    },
    certLabel: {
        width: 100,
        fontWeight: '600',
        color: '#666',
    },
    certValue: {
        flex: 1,
        fontWeight: '500',
        color: '#000',
    },
});
