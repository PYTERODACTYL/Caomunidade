import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity, Image } from 'react-native';
import * as Location from 'expo-location';
import { addDoc, collection, doc, GeoPoint, Timestamp, updateDoc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db, storage } from '../firebaseConfig';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { COLORS } from '../constants/colors';
import AppHeader from '../components/AppHeader';
import AppButton from '../components/AppButton';
import SelecionarCaoModal from '../components/SelecionarCaoModal';

const RadioButton = ({ label, selected, onSelect }) => (
    <TouchableOpacity style={styles.radioContainer} onPress={onSelect}>
        <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
            {selected && <View style={styles.radioInner} />}
        </View>
        <Text style={styles.radioLabel}>{label}</Text>
    </TouchableOpacity>
);

const RegistrarAvistamentoScreen = ({ navigation, route }) => {
    const [fotoUri, setFotoUri] = useState(null); 
    const [caoSelecionado, setCaoSelecionado] = useState(null);
    const [desconhecido, setDesconhecido] = useState(false);
    const [loading, setLoading] = useState(false);
    const [isModalVisible, setIsModalVisible] = useState(false);

    const handleCaoSelecionado = (cao) => {
        setCaoSelecionado({ id: cao.id, nome: cao.nome });
        setDesconhecido(false);
    };
    
    useEffect(() => {
        
        if (route.params?.fotoUri) {
            setFotoUri(route.params.fotoUri);
        }

        if (route.params?.caoSelecionado) {
            setCaoSelecionado(route.params.caoSelecionado);
            setDesconhecido(false);
        }
    }, [route.params]);

    const uploadImage = async (uri) => {
        const response = await fetch(uri);
        const blob = await response.blob();
        const fileName = `avistamentos/${Date.now()}`;
        const imageRef = ref(storage, fileName);
        await uploadBytes(imageRef, blob);
        return await getDownloadURL(imageRef);
    };
    
    const handleRegister = async () => {
        if (!fotoUri) {
            Alert.alert("Foto necessária", "Ocorreu um erro ao carregar a foto, por favor, tente novamente.");
            return;
        }
        if (!caoSelecionado && !desconhecido) {
            Alert.alert("Seleção necessária", "Por favor, selecione quem é o cão ou marque como desconhecido.");
            return;
        }
        setLoading(true);

        try {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') throw new Error('Permissão de localização negada');
            
            const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
            const { latitude, longitude } = location.coords;

            const foto_url = await uploadImage(fotoUri);
            const auth = getAuth();

            const avistamentoData = {
                id_usuario: auth.currentUser.uid,
                data_hora: Timestamp.now(),
                localizacao: new GeoPoint(latitude, longitude),
                foto_url: foto_url,
                caoNome: caoSelecionado ? caoSelecionado.nome : "Desconhecido",
                caoId: caoSelecionado ? caoSelecionado.id : null,
            };

            let avistamentoRef;
            if (desconhecido) {
                avistamentoRef = collection(db, 'caes', '_DESCONHECIDO_', 'avistamentos');
            } else {
                avistamentoRef = collection(db, 'caes', caoSelecionado.id, 'avistamentos');
            }
            
            await addDoc(avistamentoRef, avistamentoData);

            if (caoSelecionado) {
                const caoDocRef = doc(db, "caes", caoSelecionado.id);
                await updateDoc(caoDocRef, { 
                    localizacao_atual: new GeoPoint(latitude, longitude),
                    status: "normal"
                });
            }

            Alert.alert("Sucesso", "Avistamento registrado com sucesso!");
            
            navigation.reset({
                index: 1,
                routes: [
                    { name: 'Home' },
                    { name: 'Avistamentos' },
                ],
            });

        } catch (error) {
            console.error("Erro ao registrar avistamento:", error);
            Alert.alert("Erro", "Não foi possível registrar o avistamento.");
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <View style={styles.container}>
            <AppHeader title="Registrar Avistamento" />
            <ScrollView contentContainerStyle={styles.content}>
                <Image source={{ uri: fotoUri }} style={styles.fotoPreview} />
                
                <View style={styles.infoBox}>
                    <Text style={styles.infoText}>Data: {new Date().toLocaleDateString()}</Text>
                    <Text style={styles.infoText}>Horário: {new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</Text>
                </View>

               <TouchableOpacity 
                    style={styles.quemEButton}
                    onPress={() => setIsModalVisible(true)}
                >
                    <Text style={styles.quemEButtonText}>
                        {caoSelecionado ? `Cão: ${caoSelecionado.nome}` : 'Quem é?'}
                    </Text>
                </TouchableOpacity>
                
                <View style={{alignSelf: 'flex-start', marginLeft: 10}}>
                    <RadioButton 
                        label="Desconhecido" 
                        selected={desconhecido} 
                        onSelect={() => { setDesconhecido(!desconhecido); setCaoSelecionado(null); }} 
                    />
                </View>
                
            </ScrollView>
            <SelecionarCaoModal
                visible={isModalVisible}
                onClose={() => setIsModalVisible(false)}
                onCaoSelecionado={handleCaoSelecionado}
            />
            <View style={styles.footer}><AppButton title="Registrar" onPress={handleRegister} loading={loading} /></View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    content: { flex: 1, padding: 20, alignItems: 'center' },
    fotoPreview: { width: '100%', height: 250, borderRadius: 10, marginBottom: 20, backgroundColor: COLORS.grey },
    infoBox: { width: '100%', backgroundColor: COLORS.primary, padding: 15, borderRadius: 10, marginBottom: 20 },
    infoText: { color: COLORS.white, fontSize: 16 },
    quemEButton: { width: '100%', backgroundColor: COLORS.accent, padding: 20, borderRadius: 25, alignItems: 'center', marginBottom: 20 },
    quemEButtonText: { color: COLORS.white, fontSize: 22, fontWeight: 'bold' },
    footer: { padding: 15, backgroundColor: COLORS.background },
    radioContainer: { flexDirection: 'row', alignItems: 'center' },
    radioOuter: { height: 24, width: 24, borderRadius: 12, borderWidth: 2, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
    radioOuterSelected: { borderColor: COLORS.accent },
    radioInner: { height: 12, width: 12, borderRadius: 6, backgroundColor: COLORS.accent },
    radioLabel: { marginLeft: 8, fontSize: 16, color: COLORS.textSecondary },
});

export default RegistrarAvistamentoScreen;