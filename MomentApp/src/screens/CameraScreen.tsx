import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, Image, Alert, ActivityIndicator } from 'react-native';
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import { supabase } from '../services/supabase';
import { useAuthStore } from '../store/authStore';

const CameraScreen = () => {
    const { user } = useAuthStore();
    const device = useCameraDevice('back');
    const { hasPermission, requestPermission } = useCameraPermission();
    const camera = useRef<Camera>(null);
    const [photo, setPhoto] = useState<any>(null);
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        if (!hasPermission) requestPermission();
    }, [hasPermission]);

    if (!hasPermission) return <View style={styles.container}><Text>No camera permission</Text></View>;
    if (!device) return <View style={styles.container}><Text>No camera device found</Text></View>;

    const takePhoto = async () => {
        try {
            const file = await camera.current?.takePhoto();
            if (file) setPhoto(file);
        } catch (error) {
            console.error('Error taking photo:', error);
        }
    };

    const uploadPhoto = async () => {
        if (!photo || !user) return;
        setUploading(true);

        try {
            const fileName = `${user.id}/${Date.now()}.jpg`;
            const filePath = `posts/${fileName}`;
            
            // Read file as base64 (simplified for this context, usually use rn-fetch-blob or similar)
            // In RN Vision Camera, the file is at photo.path
            const formData = new FormData();
            formData.append('file', {
                uri: `file://${photo.path}`,
                name: 'photo.jpg',
                type: 'image/jpeg',
            } as any);

            // Upload to Supabase Storage
            const { data, error: uploadError } = await supabase.storage
                .from('posts_bucket')
                .upload(filePath, formData);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('posts_bucket')
                .getPublicUrl(filePath);

            // Create Post record
            const { error: dbError } = await supabase
                .from('posts')
                .insert([{
                    user_id: user.id,
                    image_url: publicUrl,
                    caption: '', // Optional: add caption input
                }]);

            if (dbError) throw dbError;

            Alert.alert('Success', 'Moment shared!');
            setPhoto(null);
        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setUploading(false);
        }
    };

    if (photo) {
        return (
            <View style={styles.container}>
                <Image source={{ uri: `file://${photo.path}` }} style={styles.preview} />
                <View style={styles.buttonContainer}>
                    <TouchableOpacity style={styles.cancelButton} onPress={() => setPhoto(null)}>
                        <Text style={styles.buttonText}>Retake</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                        style={styles.uploadButton} 
                        onPress={uploadPhoto}
                        disabled={uploading}
                    >
                        {uploading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.buttonText}>Share moment</Text>
                        )}
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Camera
                ref={camera}
                style={StyleSheet.absoluteFill}
                device={device}
                isActive={true}
                photo={true}
            />
            <View style={styles.controls}>
                <TouchableOpacity style={styles.shutter} onPress={takePhoto} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    preview: {
        flex: 1,
        resizeMode: 'cover',
    },
    controls: {
        position: 'absolute',
        bottom: 50,
        width: '100%',
        alignItems: 'center',
    },
    shutter: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#fff',
        borderWidth: 5,
        borderColor: '#ccc',
    },
    buttonContainer: {
        flexDirection: 'row',
        position: 'absolute',
        bottom: 50,
        width: '100%',
        justifyContent: 'space-around',
        paddingHorizontal: 20,
    },
    cancelButton: {
        backgroundColor: '#444',
        padding: 15,
        borderRadius: 30,
        flex: 1,
        marginRight: 10,
        alignItems: 'center',
    },
    uploadButton: {
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 30,
        flex: 2,
        alignItems: 'center',
    },
    buttonText: {
        color: '#000',
        fontWeight: 'bold',
        fontSize: 16,
    },
});

export default CameraScreen;
