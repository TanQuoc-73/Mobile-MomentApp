import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Image, Dimensions, RefreshControl } from 'react-native';
import { supabase } from '../services/supabase';
import { useAuthStore } from '../store/authStore';

const { width } = Dimensions.get('window');

const HomeScreen = () => {
    const { user } = useAuthStore();
    const [posts, setPosts] = useState<any[]>([]);
    const [refreshing, setRefreshing] = useState(false);

    const fetchPosts = async () => {
        try {
            const { data, error } = await supabase
                .from('posts')
                .select(`
                    *,
                    profiles (username, avatar_url)
                `)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setPosts(data || []);
        } catch (error: any) {
            console.error('Error fetching posts:', error.message);
        } finally {
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchPosts();

        // Realtime Subscription
        const subscription = supabase
            .channel('public:posts')
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, payload => {
                setPosts(current => [payload.new, ...current]);
                fetchPosts(); // Refetch to get profile details
            })
            .subscribe();

        return () => {
            supabase.removeChannel(subscription);
        };
    }, []);

    const onRefresh = () => {
        setRefreshing(true);
        fetchPosts();
    };

    const renderItem = ({ item }: { item: any }) => (
        <View style={styles.postCard}>
            <View style={styles.postHeader}>
                <Image 
                    source={{ uri: item.profiles?.avatar_url || 'https://via.placeholder.com/40' }} 
                    style={styles.avatar} 
                />
                <Text style={styles.username}>{item.profiles?.username || 'user'}</Text>
            </View>
            <Image source={{ uri: item.image_url }} style={styles.postImage} />
            <Text style={styles.caption}>{item.caption}</Text>
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>M O M E N T</Text>
            </View>
            <FlatList
                data={posts}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                ListEmptyComponent={<Text style={styles.emptyText}>No posts yet. Be the first to share a moment!</Text>}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        paddingTop: 60,
        paddingBottom: 15,
        backgroundColor: '#fff',
        alignItems: 'center',
        borderBottomWidth: 0.5,
        borderBottomColor: '#eee',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        letterSpacing: 4,
    },
    postCard: {
        marginBottom: 20,
    },
    postHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
    },
    avatar: {
        width: 35,
        height: 35,
        borderRadius: 17.5,
        marginRight: 10,
        backgroundColor: '#eee',
    },
    username: {
        fontWeight: '600',
        fontSize: 14,
    },
    postImage: {
        width: width,
        height: width,
        backgroundColor: '#000',
    },
    caption: {
        padding: 10,
        fontSize: 14,
        color: '#333',
    },
    emptyText: {
        textAlign: 'center',
        marginTop: 50,
        color: '#999',
    },
});

export default HomeScreen;
