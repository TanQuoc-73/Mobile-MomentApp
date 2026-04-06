import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { supabase } from '../services/supabase';
import { useAuthStore } from '../store/authStore';

const ProfileScreen = () => {
    const { user, signOut } = useAuthStore();
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const fetchProfile = async () => {
        if (!user) return;
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();

            if (error) throw error;
            setProfile(data);
        } catch (error: any) {
            console.error('Error fetching profile:', error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
    }, [user?.id]);

    const handleSignOut = async () => {
        const { error } = await supabase.auth.signOut();
        if (error) {
            Alert.alert('Error', error.message);
        } else {
            signOut();
        }
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#000" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.profileHeader}>
                <Image 
                    source={{ uri: profile?.avatar_url || 'https://via.placeholder.com/100' }} 
                    style={styles.avatar} 
                />
                <Text style={styles.username}>@{profile?.username || 'user'}</Text>
                <Text style={styles.bio}>{profile?.bio || 'No bio yet.'}</Text>
            </View>

            <View style={styles.statsContainer}>
                <View style={styles.statBox}>
                    <Text style={styles.statValue}>0</Text>
                    <Text style={styles.statLabel}>Moments</Text>
                </View>
                <View style={styles.statBox}>
                    <Text style={styles.statValue}>0</Text>
                    <Text style={styles.statLabel}>Friends</Text>
                </View>
            </View>

            <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
                <Text style={styles.signOutText}>Sign Out</Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
        padding: 20,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    profileHeader: {
        alignItems: 'center',
        marginTop: 60,
    },
    avatar: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#f0f0f0',
        marginBottom: 15,
    },
    username: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 5,
    },
    bio: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        paddingHorizontal: 30,
        marginBottom: 30,
    },
    statsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '100%',
        paddingVertical: 20,
        borderTopWidth: 0.5,
        borderBottomWidth: 0.5,
        borderColor: '#eee',
        marginBottom: 40,
    },
    statBox: {
        alignItems: 'center',
    },
    statValue: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    statLabel: {
        fontSize: 14,
        color: '#999',
    },
    signOutButton: {
        backgroundColor: '#f5f5f5',
        paddingVertical: 15,
        borderRadius: 15,
        alignItems: 'center',
        marginTop: 'auto',
        marginBottom: 20,
    },
    signOutText: {
        color: '#ff3b30',
        fontSize: 16,
        fontWeight: 'bold',
    },
});

export default ProfileScreen;
