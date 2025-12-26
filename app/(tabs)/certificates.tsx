import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { FileText, Check, X, Calendar, MapPin, User, ChevronRight } from 'lucide-react-native';

interface CertificateRequest {
    id: string;
    residence_id: string;
    type: string;
    status: 'pending' | 'approved' | 'rejected';
    details: {
        groom_name: string;
        groom_father: string;
        groom_mother: string;
        bride_name: string;
        bride_father: string;
        bride_mother: string;
        place_of_nikah: string;
        led_by: string;
        date_of_nikah: string;
    };
    created_at: string;
    residence?: {
        name: string;
        house_no: string;
    };
}

export default function CertificatesScreen() {
    const [requests, setRequests] = useState<CertificateRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedRequest, setSelectedRequest] = useState<CertificateRequest | null>(null);

    useFocusEffect(
        useCallback(() => {
            fetchRequests();
        }, [])
    );

    const fetchRequests = async () => {
        try {
            setLoading(true);

            // 1. Fetch pending requests
            const { data: requestsData, error: requestsError } = await supabase
                .from('certificate_requests')
                .select('*')
                .eq('status', 'pending')
                .order('created_at', { ascending: false });

            if (requestsError) throw requestsError;

            if (!requestsData || requestsData.length === 0) {
                setRequests([]);
                return;
            }

            // 2. Fetch related residences
            const residenceIds = [...new Set(requestsData.map(r => r.residence_id))];
            const { data: residencesData, error: residencesError } = await supabase
                .from('residences')
                .select('id, name, house_no')
                .in('id', residenceIds);

            if (residencesError) throw residencesError;

            // 3. Merge data
            const residencesMap = (residencesData || []).reduce((acc: any, r: any) => {
                acc[r.id] = r;
                return acc;
            }, {});

            const mergedData = requestsData.map(r => ({
                ...r,
                residence: residencesMap[r.residence_id]
            }));

            setRequests(mergedData);
        } catch (error) {
            console.error('Error fetching requests:', error);
            Alert.alert('Error', 'Failed to fetch certificate requests');
        } finally {
            setLoading(false);
        }
    };

    const handleAction = async (id: string, action: 'approve' | 'reject') => {
        try {
            const status = action === 'approve' ? 'approved' : 'rejected';
            const { error } = await supabase
                .from('certificate_requests')
                .update({ status, updated_at: new Date().toISOString() })
                .eq('id', id);

            if (error) throw error;

            Alert.alert('Success', `Request ${status}`);
            setSelectedRequest(null);
            fetchRequests();
        } catch (error) {
            console.error('Error updating request:', error);
            Alert.alert('Error', 'Failed to update request');
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
        });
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
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Certificate Requests</Text>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {requests.length === 0 ? (
                    <View style={styles.emptyState}>
                        <View style={styles.iconContainer}>
                            <FileText size={48} color="#999" strokeWidth={2} />
                        </View>
                        <Text style={styles.emptyTitle}>No Pending Requests</Text>
                        <Text style={styles.emptyText}>All certificate requests have been reviewed.</Text>
                    </View>
                ) : (
                    requests.map((request) => (
                        <View key={request.id} style={styles.card}>
                            <View style={styles.cardHeader}>
                                <View style={styles.badgeContainer}>
                                    <View style={styles.typeBadge}>
                                        <Text style={styles.typeText}>{request.type.toUpperCase()}</Text>
                                    </View>
                                    <Text style={styles.dateText}>{formatDate(request.created_at)}</Text>
                                </View>
                                <Text style={styles.residenceName}>
                                    {request.residence?.name} (House #{request.residence?.house_no})
                                </Text>
                            </View>

                            <View style={styles.detailsContainer}>
                                <View style={styles.detailRow}>
                                    <User size={16} color="#666" />
                                    <Text style={styles.detailText}>
                                        <Text style={styles.label}>Groom: </Text>
                                        {request.details.groom_name}
                                    </Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <User size={16} color="#666" />
                                    <Text style={styles.detailText}>
                                        <Text style={styles.label}>Bride: </Text>
                                        {request.details.bride_name}
                                    </Text>
                                </View>
                                <View style={styles.detailRow}>
                                    <Calendar size={16} color="#666" />
                                    <Text style={styles.detailText}>
                                        <Text style={styles.label}>Nikah Date: </Text>
                                        {request.details.date_of_nikah ? formatDate(request.details.date_of_nikah) : 'Not specified'}
                                    </Text>
                                </View>
                            </View>

                            {selectedRequest?.id === request.id ? (
                                <View style={styles.expandedContent}>
                                    <View style={styles.divider} />
                                    <View style={styles.fullDetails}>
                                        <Text style={styles.sectionHeader}>Full Details</Text>
                                        <Text style={styles.detailLine}>Groom Father: {request.details.groom_father}</Text>
                                        <Text style={styles.detailLine}>Groom Mother: {request.details.groom_mother}</Text>
                                        <Text style={styles.detailLine}>Bride Father: {request.details.bride_father}</Text>
                                        <Text style={styles.detailLine}>Bride Mother: {request.details.bride_mother}</Text>
                                        <Text style={styles.detailLine}>Place: {request.details.place_of_nikah}</Text>
                                        <Text style={styles.detailLine}>Led By: {request.details.led_by}</Text>
                                    </View>

                                    <View style={styles.actions}>
                                        <TouchableOpacity
                                            style={[styles.button, styles.rejectButton]}
                                            onPress={() => handleAction(request.id, 'reject')}>
                                            <X size={20} color="#ef4444" />
                                            <Text style={styles.rejectText}>Reject</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[styles.button, styles.approveButton]}
                                            onPress={() => handleAction(request.id, 'approve')}>
                                            <Check size={20} color="#fff" />
                                            <Text style={styles.approveText}>Approve</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ) : (
                                <TouchableOpacity
                                    style={styles.viewDetailsButton}
                                    onPress={() => setSelectedRequest(request)}
                                >
                                    <Text style={styles.viewDetailsText}>Review Request</Text>
                                    <ChevronRight size={16} color="#0A3289" />
                                </TouchableOpacity>
                            )}
                        </View>
                    ))
                )}
            </ScrollView>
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
        padding: 20,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#000',
    },
    content: {
        padding: 20,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 60,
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
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    cardHeader: {
        marginBottom: 12,
    },
    badgeContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    typeBadge: {
        backgroundColor: '#e0e7ff',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
    },
    typeText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#0A3289',
    },
    dateText: {
        fontSize: 12,
        color: '#999',
    },
    residenceName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000',
    },
    detailsContainer: {
        gap: 8,
    },
    detailRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    detailText: {
        fontSize: 14,
        color: '#333',
        flex: 1,
    },
    label: {
        fontWeight: '600',
        color: '#666',
    },
    viewDetailsButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 16,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
        gap: 4,
    },
    viewDetailsText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#0A3289',
    },
    expandedContent: {
        marginTop: 16,
    },
    divider: {
        height: 1,
        backgroundColor: '#f0f0f0',
        marginBottom: 16,
    },
    fullDetails: {
        marginBottom: 20,
        gap: 8,
    },
    sectionHeader: {
        fontSize: 14,
        fontWeight: '700',
        color: '#000',
        marginBottom: 4,
    },
    detailLine: {
        fontSize: 14,
        color: '#444',
    },
    actions: {
        flexDirection: 'row',
        gap: 12,
    },
    button: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        borderRadius: 12,
        gap: 8,
    },
    rejectButton: {
        backgroundColor: '#fee2e2',
    },
    approveButton: {
        backgroundColor: '#0A3289',
    },
    rejectText: {
        color: '#ef4444',
        fontWeight: '600',
        fontSize: 14,
    },
    approveText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 14,
    },
});
