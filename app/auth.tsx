import { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mail, Lock, User, ArrowRight } from 'lucide-react-native';
import { supabase } from '../lib/supabase';
import { LinearGradient } from 'expo-linear-gradient';

export default function AuthScreen() {
    const [isSignUp, setIsSignUp] = useState(false);
    const [isAdminLogin, setIsAdminLogin] = useState(false);

    // Resident Fields
    const [houseNo, setHouseNo] = useState('');
    const [mobile, setMobile] = useState('');
    const [fullName, setFullName] = useState('');

    // Admin Fields
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const [loading, setLoading] = useState(false);

    async function handleAuth() {
        // Validation
        if (isAdminLogin) {
            if (!email || !password) {
                Alert.alert('Error', 'Please fill in all fields');
                return;
            }
        } else {
            if (!houseNo || !mobile || (isSignUp && !fullName)) {
                Alert.alert('Error', 'Please fill in all fields');
                return;
            }
            if (mobile.length < 6) {
                Alert.alert('Error', 'Mobile number must be at least 6 digits');
                return;
            }
        }

        try {
            setLoading(true);

            // Determine credentials based on mode
            let authEmail = '';
            let authPassword = '';

            if (isAdminLogin) {
                authEmail = email.trim();
                authPassword = password;
            } else {
                // Resident Mode: Construct valid email from house number
                authEmail = `${houseNo.trim().replace(/\s+/g, '')}@residence.ml`.toLowerCase();
                authPassword = mobile.trim();
            }

            if (isSignUp) {
                const { data, error } = await supabase.auth.signUp({
                    email: authEmail,
                    password: authPassword,
                });

                if (error) throw error;

                // Create profile entry
                if (data.user) {
                    await supabase.from('profiles').insert({
                        id: data.user.id,
                        full_name: isAdminLogin ? 'Admin' : fullName.trim(),
                        email: authEmail,
                        phone: isAdminLogin ? null : mobile.trim(),
                        user_role: isAdminLogin ? 'admin' : 'user',
                    });
                }

                Alert.alert('Success', 'Account created! Please check your email/messages to verify.');
            } else {
                const { data, error } = await supabase.auth.signInWithPassword({
                    email: authEmail,
                    password: authPassword,
                });

                if (error) throw error;

                // Verify that a profile exists for this user
                if (data.user) {
                    const { data: profileData, error: profileError } = await supabase
                        .from('profiles')
                        .select('id')
                        .eq('id', data.user.id)
                        .single();

                    if (profileError || !profileData) {
                        // Profile doesn't exist - sign out the user
                        await supabase.auth.signOut();
                        throw new Error('Account not properly configured. Please contact an administrator.');
                    }
                }
            }
        } catch (error) {
            if (error instanceof Error) {
                Alert.alert('Error', error.message);
            }
        } finally {
            setLoading(false);
        }
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <LinearGradient
                colors={isAdminLogin ? ['#1e1b4b', '#312e81'] : ['#0A3289', '#7c3aed']}
                style={styles.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={styles.keyboardView}
                >
                    <ScrollView
                        contentContainerStyle={styles.scrollContent}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                    >
                        <View style={styles.header}>
                            <View style={styles.headerLogoContainer}>
                                <Image
                                    source={require('../assets/images/logo.png')}
                                    style={styles.headerLogo}
                                />
                            </View>
                            <Text style={styles.title}>NUSRATHUL ISLAM SABHA</Text>
                            <Text style={styles.subtitle}>
                                {isAdminLogin
                                    ? 'Secure access for administrators'
                                    : (isSignUp
                                        ? 'Enter your details to register'
                                        : 'Sign in with your house details')}
                            </Text>
                        </View>

                        <View style={styles.form}>
                            {!isAdminLogin && isSignUp && (
                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Full Name</Text>
                                    <View style={styles.inputContainer}>
                                        <User size={20} color="#9ca3af" style={styles.inputIcon} />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="John Doe"
                                            placeholderTextColor="#9ca3af"
                                            value={fullName}
                                            onChangeText={setFullName}
                                            autoCapitalize="words"
                                        />
                                    </View>
                                </View>
                            )}

                            {isAdminLogin ? (
                                // Admin Form
                                <>
                                    <View style={styles.inputGroup}>
                                        <Text style={styles.label}>Email Address</Text>
                                        <View style={styles.inputContainer}>
                                            <Mail size={20} color="#9ca3af" style={styles.inputIcon} />
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Email Address"
                                                placeholderTextColor="#9ca3af"
                                                value={email}
                                                onChangeText={setEmail}
                                                autoCapitalize="none"
                                                keyboardType="email-address"
                                            />
                                        </View>
                                    </View>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.label}>Password</Text>
                                        <View style={styles.inputContainer}>
                                            <Lock size={20} color="#9ca3af" style={styles.inputIcon} />
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Enter your password"
                                                placeholderTextColor="#9ca3af"
                                                value={password}
                                                onChangeText={setPassword}
                                                secureTextEntry
                                            />
                                        </View>
                                    </View>
                                </>
                            ) : (
                                // Resident Form
                                <>
                                    <View style={styles.inputGroup}>
                                        <Text style={styles.label}>House Number</Text>
                                        <View style={styles.inputContainer}>
                                            <User size={20} color="#9ca3af" style={styles.inputIcon} />
                                            <TextInput
                                                style={styles.input}
                                                placeholder="e.g. A-101"
                                                placeholderTextColor="#9ca3af"
                                                value={houseNo}
                                                onChangeText={setHouseNo}
                                                autoCapitalize="characters"
                                            />
                                        </View>
                                    </View>

                                    <View style={styles.inputGroup}>
                                        <Text style={styles.label}>Mobile Number</Text>
                                        <View style={styles.inputContainer}>
                                            <Lock size={20} color="#9ca3af" style={styles.inputIcon} />
                                            <TextInput
                                                style={styles.input}
                                                placeholder="e.g. 9876543210"
                                                placeholderTextColor="#9ca3af"
                                                value={mobile}
                                                onChangeText={setMobile}
                                                keyboardType="phone-pad"
                                            />
                                        </View>
                                        <Text style={styles.helperText}>Used as your password for login</Text>
                                    </View>
                                </>
                            )}

                            <TouchableOpacity
                                style={[styles.authButton, loading && styles.authButtonDisabled]}
                                onPress={handleAuth}
                                disabled={loading}
                            >
                                {loading ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <>
                                        <Text style={styles.authButtonText}>
                                            {isSignUp ? 'Sign Up' : 'Sign In'}
                                        </Text>
                                        <ArrowRight size={20} color="#fff" strokeWidth={2.5} />
                                    </>
                                )}
                            </TouchableOpacity>

                            {/* Signup option hidden */}
                            {/* <View style={styles.divider}>
                                <View style={styles.dividerLine} />
                                <Text style={styles.dividerText}>or</Text>
                                <View style={styles.dividerLine} />
                            </View>

                            <TouchableOpacity
                                style={styles.switchButton}
                                onPress={() => setIsSignUp(!isSignUp)}
                            >
                                <Text style={styles.switchButtonText}>
                                    {isSignUp
                                        ? 'Already have an account? '
                                        : "Don't have an account? "}
                                    <Text style={styles.switchButtonTextBold}>
                                        {isSignUp ? 'Log In' : 'Sign Up'}
                                    </Text>
                                </Text>
                            </TouchableOpacity> */}

                            {/* Admin Toggle Link */}
                            <TouchableOpacity
                                style={styles.adminLink}
                                onPress={() => {
                                    setIsAdminLogin(!isAdminLogin);
                                    setIsSignUp(false); // Reset to login when switching
                                    // Clear fields
                                    setHouseNo('');
                                    setMobile('');
                                    setEmail('');
                                    setPassword('');
                                }}
                            >
                                <Text style={styles.adminLinkText}>
                                    {isAdminLogin ? 'Login as Resident' : 'Admin Login'}
                                </Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.footer}>
                            <Text style={styles.footerText}>Powered by Mahall Connect</Text>
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>
            </LinearGradient>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    gradient: {
        flex: 1,
    },
    keyboardView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        padding: 24,
    },
    header: {
        alignItems: 'center',
        marginBottom: 40,
    },
    headerLogoContainer: {
        width: 150,
        height: 150,
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 7,
        marginBottom: 20,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
    },
    headerLogo: {
        width: '100%',
        height: '100%',
        resizeMode: 'contain',
    },
    title: {
        fontSize: 24,
        fontWeight: '800',
        color: '#fff',
        textAlign: 'center',
        marginBottom: 8,
        letterSpacing: 1,
    },
    subtitle: {
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.9)',
        textAlign: 'center',
        lineHeight: 24,
    },
    form: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
        elevation: 8,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 8,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f9fafb',
        borderWidth: 2,
        borderColor: '#e5e7eb',
        borderRadius: 12,
        paddingHorizontal: 16,
    },
    inputIcon: {
        marginRight: 12,
    },
    input: {
        flex: 1,
        paddingVertical: 16,
        fontSize: 16,
        color: '#1f2937',
    },
    authButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0A3289',
        paddingVertical: 18,
        borderRadius: 12,
        marginTop: 8,
        gap: 8,
        shadowColor: '#0A3289',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
    },
    authButtonDisabled: {
        opacity: 0.6,
    },
    authButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 24,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#e5e7eb',
    },
    dividerText: {
        marginHorizontal: 16,
        fontSize: 14,
        color: '#9ca3af',
        fontWeight: '500',
    },
    switchButton: {
        alignItems: 'center',
    },
    switchButtonText: {
        fontSize: 14,
        color: '#6b7280',
    },
    switchButtonTextBold: {
        fontWeight: '700',
        color: '#0A3289',
    },
    helperText: {
        fontSize: 12,
        color: '#6b7280',
        marginTop: 4,
        marginLeft: 4,
    },
    adminLink: {
        marginTop: 40,
        alignItems: 'center',
        padding: 16,
    },
    adminLinkText: {
        color: '#fbbf24',
        fontSize: 14,
        fontWeight: '600',
        textDecorationLine: 'underline',
    },
    footer: {
        marginTop: 24,
        alignItems: 'center',
        paddingBottom: 24,
    },
    footerText: {
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.6)',
    },
});
