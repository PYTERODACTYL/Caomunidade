import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { addDoc, collection, Timestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebaseConfig';
import { COLORS } from '../constants/colors';
import AppHeader from '../components/AppHeader';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';

const CadastroPrestacaoContasScreen = ({ route, navigation }) => {
    const { pedidoId } = route.params;
    const [fotoUri, setFotoUri] = useState(null);
    const [descricao, setDescricao] = useState('');
    const [loading, setLoading] = useState(false);

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.7,
        });

        if (!result.canceled) {
            setFotoUri(result.assets[0].uri);
        }
    };

    const uploadImage = async (uri) => {
        const response = await fetch(uri);
        const blob = await response.blob();
        const fileName = `prestacao_contas/${pedidoId}/${Date.now()}`;
        const imageRef = ref(storage, fileName);
        await uploadBytes(imageRef, blob);
        return await getDownloadURL(imageRef);
    };

    const handleSave = async () => {
        if (!fotoUri || !descricao) {
            Alert.alert("Campos obrigatórios", "Por favor, adicione uma foto e uma descrição.");
            return;
        }
        setLoading(true);
        try {
            const foto_url = await uploadImage(fotoUri);
            const itensRef = collection(db, `pedidos_ajuda/${pedidoId}/prestacao_contas`);
            
            await addDoc(itensRef, {
                foto_url,
                descricao: descricao.trim(),
                data_criacao: Timestamp.now(),
            });

            Alert.alert("Sucesso", "Item adicionado com sucesso!");
            navigation.goBack();
        } catch (error) {
            console.error(error);
            Alert.alert("Erro", "Não foi possível salvar o item.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <AppHeader title="Novo Item" />
            <ScrollView contentContainerStyle={styles.content}>
                <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
                    {fotoUri ? (
                        <Image source={{ uri: fotoUri }} style={styles.imagePreview} />
                    ) : (
                        <Text style={styles.imagePickerText}>Selecionar Foto</Text>
                    )}
                </TouchableOpacity>

                <AppInput 
                    label="Descrição da Despesa:"
                    value={descricao}
                    onChangeText={setDescricao}
                    multiline
                    numberOfLines={4}
                    placeholder="Ex: Nota fiscal da consulta veterinária."
                />
            </ScrollView>
            <View style={styles.footer}>
                <AppButton title="Salvar" onPress={handleSave} loading={loading} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    content: { padding: 20 },
    imagePicker: {
        width: '100%',
        height: 200,
        backgroundColor: COLORS.white,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: COLORS.grey,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
        overflow: 'hidden',
    },
    imagePreview: {
        width: '100%',
        height: '100%',
    },
    imagePickerText: {
        fontSize: 18,
        color: COLORS.grey,
        fontWeight: 'bold',
    },
    footer: {
        padding: 15,
        borderTopWidth: 1,
        borderTopColor: COLORS.grey,
    },
});

export default CadastroPrestacaoContasScreen;