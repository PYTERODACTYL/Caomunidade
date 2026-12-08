import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, TextInput, Modal, SafeAreaView } from 'react-native';
import { collection, query, onSnapshot, where, documentId } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { COLORS } from '../constants/colors';
import AppHeader from './AppHeader';
import AppButton from './AppButton';

const SelecionarCaoModal = ({ visible, onClose, onCaoSelecionado }) => {
    const [caes, setCaes] = useState([]);
    const [filtro, setFiltro] = useState('');
    const [caesFiltrados, setCaesFiltrados] = useState([]);

    useEffect(() => {
        if (visible) { 
            const q = query(collection(db, "caes"), where(documentId(), "!=", '_DESCONHECIDO_'));
            const unsubscribe = onSnapshot(q, (snapshot) => {
                const caesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setCaes(caesData);
                setCaesFiltrados(caesData);
            });
            return () => unsubscribe();
        }
    }, [visible]);

    useEffect(() => {
        if (filtro) {
            const filtrados = caes.filter(cao =>
                cao.nome.toLowerCase().includes(filtro.toLowerCase())
            );
            setCaesFiltrados(filtrados);
        } else {
            setCaesFiltrados(caes);
        }
    }, [filtro, caes]);

    const handleSelectCao = (cao) => {
        onCaoSelecionado(cao);
        onClose();
    };

    const renderCaoItem = ({ item }) => (
        <TouchableOpacity style={styles.gridItem} onPress={() => handleSelectCao(item)}>
            <Image 
                source={{ uri: item.foto_principal_url || 'https://placehold.co/120x120' }} 
                style={styles.foto} 
            />
            <Text style={styles.nome}>{item.nome}</Text>
        </TouchableOpacity>
    );

    return (
        <Modal
            animationType="slide"
            visible={visible}
            onRequestClose={onClose}
        >
            <SafeAreaView style={styles.container}>
                <AppHeader title="Selecione o Cão" />
                <View style={styles.filtroContainer}>
                    <TextInput
                        style={styles.inputFiltro}
                        placeholder="Filtrar por nomes..."
                        value={filtro}
                        onChangeText={setFiltro}
                    />
                </View>
                <FlatList
                    data={caesFiltrados}
                    renderItem={renderCaoItem}
                    keyExtractor={item => item.id}
                    numColumns={2}
                    contentContainerStyle={styles.lista}
                />
                <View style={styles.footer}>
                    <AppButton title="Cancelar" onPress={onClose} />
                </View>
            </SafeAreaView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    filtroContainer: { padding: 15 },
    inputFiltro: { backgroundColor: COLORS.white, padding: 12, borderRadius: 8, fontSize: 16, borderWidth: 1, borderColor: COLORS.grey },
    lista: { paddingHorizontal: 10 },
    gridItem: { flex: 1, margin: 5, alignItems: 'center', backgroundColor: COLORS.white, padding: 10, borderRadius: 8, borderWidth: 1, borderColor: COLORS.grey },
    foto: { width: '100%', height: 120, borderRadius: 8, backgroundColor: COLORS.grey },
    nome: { marginTop: 8, fontSize: 16, fontWeight: 'bold', color: COLORS.textSecondary },
    footer: { padding: 15, borderTopWidth: 1, borderTopColor: COLORS.grey },
});

export default SelecionarCaoModal;