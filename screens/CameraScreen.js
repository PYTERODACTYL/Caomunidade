import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Button } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import Slider from '@react-native-community/slider';
import { FontAwesome5 } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';

const CameraScreen = ({ navigation }) => {
    const [permission, requestPermission] = useCameraPermissions();
    const cameraRef = useRef(null);
    const [zoom, setZoom] = useState(0);

    const takePicture = async () => {
        if (cameraRef.current) {
            const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
            navigation.navigate('RegistrarAvistamento', { fotoUri: photo.uri });
        }
    };

    if (!permission) {
        return <View />;
    }

    if (!permission.granted) {
        return (
            <View style={styles.permissionContainer}>
                <Text style={styles.permissionText}>Precisamos da sua permissão para usar a câmera</Text>
                <Button onPress={requestPermission} title="Conceder Permissão" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <CameraView
                style={styles.camera}
                ref={cameraRef}
                facing="back"
                mode="picture"
                zoom={zoom} 
            >
                <View style={styles.controlsContainer}>
                    <View style={styles.sliderContainer}>
                        <FontAwesome5 name="search-minus" size={20} color={COLORS.white} />
                        <Slider
                            style={{ flex: 1, height: 40, marginHorizontal: 10 }}
                            minimumValue={0}
                            maximumValue={0.5}
                            minimumTrackTintColor={COLORS.white}
                            maximumTrackTintColor={COLORS.grey}
                            thumbTintColor={COLORS.white}
                            value={zoom}
                            onValueChange={setZoom}
                        />
                        <FontAwesome5 name="search-plus" size={20} color={COLORS.white} />
                    </View>

                    <TouchableOpacity style={styles.button} onPress={takePicture}>
                        <FontAwesome5 name="camera" size={40} color={COLORS.primary} />
                    </TouchableOpacity>
                </View>
            </CameraView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    camera: { flex: 1 },
    permissionContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
        backgroundColor: COLORS.background,
    },
    permissionText: {
        textAlign: 'center',
        fontSize: 18,
        color: COLORS.textSecondary,
        marginBottom: 20,
    },
    controlsContainer: {
        flex: 1,
        width: '100%',
        backgroundColor: 'transparent',
        justifyContent: 'flex-end',
        alignItems: 'center',
        padding: 20,
        paddingBottom: 40,
    },
    sliderContainer: {
        width: '80%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderRadius: 20,
        padding: 5
    },
    button: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: COLORS.white,
        borderRadius: 50,
        width: 80,
        height: 80,
        borderWidth: 2,
        borderColor: COLORS.primary
    },
});

export default CameraScreen;