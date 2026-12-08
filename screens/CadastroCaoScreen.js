import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity, Image, KeyboardAvoidingView, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, writeBatch, doc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db, storage } from '../firebaseConfig';
import { COLORS } from '../constants/colors';
import AppHeader from '../components/AppHeader';
import AppInput from '../components/AppInput';
import AppButton from '../components/AppButton';
import TagInput from '../components/TagInput';

const RadioButton = ({ label, selected, onSelect }) => (
    <TouchableOpacity style={styles.radioContainer} onPress={onSelect}>
        <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
            {selected && <View style={styles.radioInner} />}
        </View>
        <Text style={styles.radioLabel}>{label}</Text>
    </TouchableOpacity>
);

const CadastroCaoScreen = ({ navigation }) => {
    const [nome, setNome] = useState('');
    const [descricao, setDescricao] = useState('');
    const [historico, setHistorico] = useState('');
    const [porte, setPorte] = useState('');

    const [genero, setGenero] = useState('');
    const [tags, setTags] = useState([]);

    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(false);

    const pickImage = async () => {
        if (images.length >= 4) {
            Alert.alert("Limite atingido", "Você só pode adicionar até 4 fotos.");
            return;
        }
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.7,
        });

        if (!result.canceled) {
            setImages([...images, result.assets[0].uri]);
        }
    };
    
    const uploadImage = async (uri) => {
        const response = await fetch(uri);
        const blob = await response.blob();
        const fileName = `caes/${Date.now()}-${Math.random().toString(36)}`;
        const imageRef = ref(storage, fileName);
        
        await uploadBytes(imageRef, blob);
        return await getDownloadURL(imageRef);
    };

    const handleCadastro = async () => {
        if (!nome || images.length === 0) {
            Alert.alert("Campos obrigatórios", "Por favor, preencha o nome e adicione pelo menos uma foto.");
            return;
        }
        setLoading(true);
        try {
            const auth = getAuth();
            console.log(auth);
            
            const user = auth.currentUser;

            const fotosUrls = await Promise.all(images.map(uri => uploadImage(uri)));

            const batch = writeBatch(db);

            const caoDocRef = doc(collection(db, "caes")); 
            batch.set(caoDocRef, {
                nome: nome.trim(),
                descricao: descricao.trim(),
                genero,
                porte,
                historico_medico: historico.trim(),
                foto_principal_url: fotosUrls[0],
                fotos_urls: fotosUrls,
                tags,
                status: 'normal',
                id_usuario_criador: user.uid,
                data_cadastro: new Date(),
                keywords_nome: nome.toLowerCase().split(' '),
            });
            
            tags.forEach(tag => {
                const tagDocRef = doc(db, "tags", tag);
                batch.set(tagDocRef, { tagName: tag }, { merge: true }); 
            });

            await batch.commit();

            Alert.alert("Sucesso!", "Cão cadastrado com sucesso.");
            navigation.goBack();
        } catch (error) {
            console.error("Erro ao cadastrar cão:", error);
            Alert.alert("Erro", "Não foi possível cadastrar o cão.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.container}
        >
            <View style={styles.container}>
                <AppHeader title="Cadastro Cão" />
                <ScrollView contentContainerStyle={styles.content}>
                    <AppInput label="Nome:" value={nome} onChangeText={setNome} />

                    <Text style={styles.label}>Fotos:</Text>
                    <View style={styles.imageListContainer}>
                        {images.map((uri, index) => (
                            <Image key={index} source={{ uri }} style={styles.imagePreview} />
                        ))}
                        {images.length < 4 && (
                            <TouchableOpacity style={styles.imagePickerBox} onPress={pickImage}>
                                <Text style={styles.plusSign}>+</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    <AppInput label="Descrição:" value={descricao} onChangeText={setDescricao} multiline numberOfLines={4} />

                    <Text style={styles.label}>Gênero:</Text>
                    <View style={styles.radioGroup}>
                        <RadioButton label="Macho" selected={genero === 'Macho'} onSelect={() => setGenero('Macho')} />
                        <RadioButton label="Fêmea" selected={genero === 'Fêmea'} onSelect={() => setGenero('Fêmea')} />
                    </View>

                    <Text style={styles.label}>Porte:</Text>
                    <View style={styles.radioGroup}>
                        <RadioButton label="Pequeno" selected={porte === 'Pequeno'} onSelect={() => setPorte('Pequeno')} />
                        <RadioButton label="Médio" selected={porte === 'Médio'} onSelect={() => setPorte('Médio')} />
                        <RadioButton label="Grande" selected={porte === 'Grande'} onSelect={() => setPorte('Grande')} />
                    </View>

                    <AppInput label="Histórico médico:" value={historico} onChangeText={setHistorico} multiline numberOfLines={3} />
                    
                    <TagInput onTagsChange={setTags} />

                    <AppButton title="Registrar" onPress={handleCadastro} loading={loading} />
                </ScrollView>
            </View>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    content: { padding: 20, paddingBottom: 40 },
    label: { fontSize: 20, fontWeight: 'bold', color: COLORS.textSecondary, marginBottom: 8, marginTop: 15 },
    imageListContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    imagePreview: { width: 60, height: 60, borderRadius: 8, marginHorizontal: 4 },
    imagePickerBox: { width: 60, height: 60, borderRadius: 8, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: COLORS.grey },
    plusSign: { fontSize: 30, color: COLORS.grey },
    radioGroup: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 10 },
    radioContainer: { flexDirection: 'row', alignItems: 'center', marginRight: 20, marginBottom: 10 },
    radioOuter: { height: 24, width: 24, borderRadius: 12, borderWidth: 2, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
    radioOuterSelected: { borderColor: COLORS.accent },
    radioInner: { height: 12, width: 12, borderRadius: 6, backgroundColor: COLORS.accent },
    radioLabel: { marginLeft: 8, fontSize: 16, color: COLORS.textSecondary },
});

export default CadastroCaoScreen;