// screens/PedidosAjudaScreen.js

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { COLORS } from '../constants/colors';
import AppHeader from '../components/AppHeader';
import AppButton from '../components/AppButton';

const PedidoCard = ({ item, onPress }) => {
    const isFinanceiro = item.ehFinanceiro;
    const isResolvido = item.resolvido || new Date() > item.data_expiracao.toDate();

    return (
        <TouchableOpacity 
            style={[
                styles.card, 
                isFinanceiro ? styles.cardFinanceiro : styles.cardNormal,
                isResolvido && styles.cardResolvido
            ]}
            onPress={onPress}
        >
            <Text style={styles.cardTitle}>{item.titulo}</Text>
            <Text style={styles.cardDescription} numberOfLines={2}>{item.descricao}</Text>
            {isFinanceiro && (
                <Text style={styles.cardMeta}>Meta: R$ {item.meta?.toFixed(2) || '0.00'}</Text>
            )}
            {isResolvido && <Text style={styles.cardResolvidoText}>Pedido Resolvido</Text>}
        </TouchableOpacity>
    );
};

const PedidosAjudaScreen = ({ navigation }) => {
    const [pedidos, setPedidos] = useState([]);
    const [loading, setLoading] = useState(true);
    // Adicionar estados para filtros de data e cão aqui

    useEffect(() => {
        const q = query(collection(db, "pedidos_ajuda"), orderBy("data_criacao", "desc"));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const pedidosData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setPedidos(pedidosData);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);
    
    return (
        <View style={styles.container}>
            <AppHeader title="Pedidos de Ajuda" />
            {/* Adicionar botões de filtro aqui */}
            {loading ? (
                <ActivityIndicator size="large" color={COLORS.primary} style={{flex: 1}} />
            ) : (
                <FlatList
                    data={pedidos}
                    renderItem={({ item }) => (
                        <PedidoCard 
                            item={item} 
                            onPress={() => navigation.navigate('PedidoAjudaDetalhe', { pedidoId: item.id })}
                        />
                    )}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.lista}
                    ListEmptyComponent={<Text style={styles.listaVazia}>Nenhum pedido de ajuda encontrado.</Text>}
                />
            )}
            <View style={styles.footer}>
                <AppButton title="Criar Pedido de Ajuda" onPress={() => navigation.navigate('CadastroPedidoAjuda')} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    lista: { padding: 15 },
    listaVazia: { textAlign: 'center', marginTop: 50, fontSize: 16, color: COLORS.grey },
    card: { padding: 15, borderRadius: 15, marginBottom: 15 },
    cardNormal: { backgroundColor: '#FBC02D' }, // Amarelo
    cardFinanceiro: { backgroundColor: '#8FBC8F' }, // Verde
    cardResolvido: { opacity: 0.6 },
    cardTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.textSecondary },
    cardDescription: { fontSize: 14, color: COLORS.textSecondary, marginVertical: 5 },
    cardMeta: { fontSize: 14, fontWeight: '500', color: COLORS.textSecondary },
    cardResolvidoText: { position: 'absolute', bottom: 10, right: 15, fontWeight: 'bold', color: COLORS.alert },
    footer: { padding: 15, borderTopWidth: 1, borderTopColor: COLORS.grey },
});

export default PedidosAjudaScreen;