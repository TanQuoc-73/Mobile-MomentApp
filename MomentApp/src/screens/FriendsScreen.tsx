import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, Image, Alert } from 'react-native';
import { supabase } from '../services/supabase';
import { useAuthStore } from '../store/authStore';

const FriendsScreen = () => {
    const { user } = useAuthStore();
    const [search, setSearch] = useState('');
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [friends, setFriends] = useState<any[]>([]);
    const [requests, setRequests] = useState<any[]>([]);

    const fetchFriendsData = async () => {
        try {
            // Get friends
            const { data: friendsData, error: friendsError } = await supabase
                .from('friends')
                .select(`
                    *,
                    profiles:friend_id (id, username, avatar_url)
                `)
                .eq('user_id', user?.id)
                .eq('status', 'accepted');

            if (friendsError) throw friendsError;
            setFriends(friendsData || []);

            // Get pending requests
            const { data: requestsData, error: requestsError } = await supabase
                .from('friends')
                .select(`
                    *,
                    profiles:user_id (id, username, avatar_url)
                `)
                .eq('friend_id', user?.id)
                .eq('status', 'pending');

            if (requestsError) throw requestsError;
            setRequests(requestsData || []);
        } catch (error: any) {
            console.error('Error fetching friends:', error.message);
        }
    };

    useEffect(() => {
        fetchFriendsData();
    }, [user?.id]);

    const handleSearch = async () => {
        if (search.length < 3) return;
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .ilike('username', `%${search}%`)
                .neq('id', user?.id);

            if (error) throw error;
            setSearchResults(data || []);
        } catch (error: any) {
            Alert.alert('Error', error.message);
        }
    };

    const sendFriendRequest = async (targetId: string) => {
        try {
            const { error } = await supabase
                .from('friends')
                .insert([{
                    user_id: user?.id,
                    friend_id: targetId,
                    status: 'pending'
                }]);

            if (error) throw error;
            Alert.alert('Success', 'Friend request sent!');
            setSearchResults([]);
            setSearch('');
        } catch (error: any) {
            Alert.alert('Error', error.message);
        }
    };

    const acceptRequest = async (requestId: string) => {
        try {
            const { error } = await supabase
                .from('friends')
                .update({ status: 'accepted' })
                .eq('id', requestId);

            if (error) throw error;
            fetchFriendsData();
        } catch (error: any) {
            Alert.alert('Error', error.message);
        }
    }

    return (
        <View style={styles.container}>
            <View style={styles.searchContainer}>
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search users..."
                    value={search}
                    onChangeText={setSearch}
                    onSubmitEditing={handleSearch}
                />
            </View>

            {searchResults.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Search Results</Text>
                    {searchResults.map(profile => (
                        <View key={profile.id} style={styles.userRow}>
                            <Image 
                                source={{ uri: profile.avatar_url || 'https://via.placeholder.com/40' }} 
                                style={styles.avatar} 
                            />
                            <Text style={styles.username}>{profile.username}</Text>
                            <TouchableOpacity 
                                style={styles.actionButton}
                                onPress={() => sendFriendRequest(profile.id)}
                            >
                                <Text style={styles.buttonText}>Add</Text>
                            </TouchableOpacity>
                        </View>
                    ))}
                </View>
            )}

            {requests.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Friend Requests</Text>
                    <FlatList
                        data={requests}
                        keyExtractor={item => item.id}
                        renderItem={({ item }) => (
                            <View style={styles.userRow}>
                                <Image source={{ uri: item.profiles.avatar_url }} style={styles.avatar} />
                                <Text style={styles.username}>{item.profiles.username}</Text>
                                <TouchableOpacity 
                                    style={styles.actionButton}
                                    onPress={() => acceptRequest(item.id)}
                                >
                                    <Text style={styles.buttonText}>Accept</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    />
                </View>
            )}

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Friends</Text>
                <FlatList
                    data={friends}
                    keyExtractor={item => item.id}
                    renderItem={({ item }) => (
                        <View style={styles.userRow}>
                            <Image source={{ uri: item.profiles.avatar_url }} style={styles.avatar} />
                            <Text style={styles.username}>{item.profiles.username}</Text>
                        </View>
                    )}
                    ListEmptyComponent={<Text style={styles.emptyText}>No friends yet.</Text>}
                />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
        padding: 20,
    },
    searchContainer: {
        marginTop: 40,
        marginBottom: 20,
    },
    searchInput: {
        backgroundColor: '#f5f5f5',
        padding: 15,
        borderRadius: 15,
        fontSize: 16,
    },
    section: {
        marginBottom: 30,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 15,
    },
    userRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 0.5,
        borderBottomColor: '#eee',
    },
    avatar: {
        width: 45,
        height: 45,
        borderRadius: 22.5,
        marginRight: 15,
        backgroundColor: '#eee',
    },
    username: {
        flex: 1,
        fontSize: 16,
        fontWeight: '500',
    },
    actionButton: {
        backgroundColor: '#000',
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 20,
    },
    buttonText: {
        color: '#fff',
        fontWeight: '600',
    },
    emptyText: {
        color: '#999',
        fontStyle: 'italic',
    },
});

export default FriendsScreen;
