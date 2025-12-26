import React from 'react';
import { View, Text, StyleSheet, Dimensions, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SplashScreen() {
    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                <View style={styles.logoContainer}>
                    <Image
                        source={require('../assets/images/logo.jpg')}
                        style={styles.logo}
                    />
                </View>
                <Text style={styles.title}>NUSRATHUL ISLAM SABHA</Text>
            </View>
            <View style={styles.footer}>
                <Text style={styles.footerText}>Powered by Mahall Connect</Text>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    logoContainer: {
        width: 200,
        height: 200,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 7,
    },
    logo: {
        width: '100%',
        height: '100%',
        resizeMode: 'contain',
        borderRadius: 24,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#0A3289', // Theme color
        marginTop: 20,
        textAlign: 'center',
        letterSpacing: 1,
    },
    footer: {
        paddingBottom: 40,
        alignItems: 'center',
    },
    footerText: {
        fontSize: 12,
        color: 'gray',
        textAlign: 'center',
    },
});
