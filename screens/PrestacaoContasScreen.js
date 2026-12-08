import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, Image, ActivityIndicator } from 'react-native';
import { collection, query, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { COLORS } from '../constants/colors';
import AppHeader from '../components/AppHeader';
import AppButton from '../components/AppButton';

const PrestacaoContasItem = ({ item }) => (
    <View style={styles.itemContainer}>
        <Image source={{ uri: item.foto_url || 'https://placehold.co/400x300' }} style={styles.itemImage} />
        <View style={styles.itemTextContainer}>
            <Text style={styles.itemDescricao}>{item.descricao}</Text>
            <Text style={styles.itemData}>
                {new Date(item.data_criacao.seconds * 1000).toLocaleDateString('pt-BR')}
            </Text>
        </View>
    </View>
);

const PrestacaoContasScreen = ({ route, navigation }) => {
    const { pedidoId, isCriador } = route.params;
    const [itens, setItens] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const itensRef = collection(db, `pedidos_ajuda/${pedidoId}/prestacao_contas`);
        const q = query(itensRef, orderBy("data_criacao", "desc"));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const itensData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setItens(itensData);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [pedidoId]);

    if (loading) {
        return <View style={styles.centered}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
    }

    return (
        <View style={styles.container}>
            <AppHeader title="Prestação de Contas" />
            <FlatList
                data={itens}
                renderItem={({ item }) => <PrestacaoContasItem item={item} />}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.lista}
                ListEmptyComponent={<Text style={styles.listaVazia}>Nenhum item de prestação de contas foi adicionado ainda.</Text>}
            />
            {isCriador && (
                <View style={styles.footer}>
                    <AppButton 
                        title="Cadastrar Item" 
                        onPress={() => navigation.navigate('CadastroPrestacaoContas', { pedidoId })} 
                    />
                </View>
            )}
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
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: COLORS.grey,
    },
    itemImage: {
        width: '100%',
        height: 200,
    },
    itemTextContainer: {
        padding: 15,
    },
    itemDescricao: {
        fontSize: 16,
        color: COLORS.textSecondary,
        marginBottom: 8,
    },
    itemData: {
        fontSize: 12,
        color: COLORS.grey,
        textAlign: 'right',
    },
    footer: {
        padding: 15,
        borderTopWidth: 1,
        borderTopColor: COLORS.grey,
    },
});

export default PrestacaoContasScreen;
