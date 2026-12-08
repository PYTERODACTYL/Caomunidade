import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { collection, query, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { COLORS } from '../constants/colors';
import AppHeader from '../components/AppHeader';
import AppButton from '../components/AppButton';

const EventoItem = ({ item }) => (
    <View style={[styles.itemContainer, { borderLeftColor: item.cor || COLORS.primary }]}>
        <Text style={styles.itemData}>{new Date(item.data.seconds * 1000).toLocaleDateString('pt-BR')}</Text>
        <Text style={styles.itemDescricao}>{item.descricao}</Text>
        {item.local && <Text style={styles.itemLocal}>Local: {item.local}</Text>}
    </View>
);

const EventosCaoScreen = ({ route, navigation }) => {
    const { caoId, caoNome } = route.params;
    const [eventos, setEventos] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const eventosRef = collection(db, `caes/${caoId}/eventos`);
        const q = query(eventosRef, orderBy('data', 'desc'));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const eventosData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setEventos(eventosData);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [caoId]);

    return (
        <View style={styles.container}>
            <AppHeader title={`Eventos de ${caoNome}`} />
            {loading ? <ActivityIndicator size="large" color={COLORS.primary} /> : (
                <FlatList
                    data={eventos}
                    renderItem={({ item }) => <EventoItem item={item} />}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.lista}
                    ListEmptyComponent={<Text style={styles.listaVazia}>Nenhum evento registrado para este cão.</Text>}
                />
            )}
            <View style={styles.footer}>
                <AppButton title="Registrar Novo Evento" onPress={() => navigation.navigate('CadastroEvento', { caoId })} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    lista: { padding: 15 },
    listaVazia: { textAlign: 'center', marginTop: 50, fontSize: 16, color: COLORS.grey },
    itemContainer: {
        backgroundColor: COLORS.white,
        borderRadius: 10,
        marginBottom: 15,
        padding: 15,
        borderLeftWidth: 5,
    },
    itemData: { fontSize: 12, color: COLORS.grey, marginBottom: 5 },
    itemDescricao: { fontSize: 16, fontWeight: 'bold', color: COLORS.textSecondary },
    itemLocal: { fontSize: 14, color: COLORS.textSecondary, marginTop: 5, fontStyle: 'italic' },
    footer: { padding: 15, borderTopWidth: 1, borderTopColor: COLORS.grey },
});

export default EventosCaoScreen;