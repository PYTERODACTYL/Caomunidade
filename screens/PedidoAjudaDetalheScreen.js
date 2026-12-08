import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import { doc, onSnapshot, collection, addDoc, setDoc, getDoc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '../firebaseConfig';
import { COLORS } from '../constants/colors';
import AppHeader from '../components/AppHeader';
import AppButton from '../components/AppButton';
import DoacaoModal from '../components/DoacaoModal'; 
import { simulatePayout } from '../services/abacatePayService';

const PedidoAjudaDetalheScreen = ({ route, navigation }) => {
    const { pedidoId } = route.params;
    const [pedido, setPedido] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [solicitacoes, setSolicitacoes] = useState([]);

    const auth = getAuth();
    const isCriador = pedido?.id_usuario_criador === auth.currentUser?.uid;

    useEffect(() => {
        const docRef = doc(db, "pedidos_ajuda", pedidoId);
        const unsubscribe = onSnapshot(docRef, (doc) => {
            if (doc.exists()) {
                setPedido({ id: doc.id, ...doc.data() });
            }
            setLoading(false);
        });
        return () => unsubscribe();
    }, [pedidoId]);

    useEffect(() => {
        if (isCriador) {
            const requestsRef = collection(db, `pedidos_ajuda/${pedidoId}/ajuda_requests`);
            const unsubscribe = onSnapshot(requestsRef, (snapshot) => {
                const requestsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setSolicitacoes(requestsData);
            });
            return () => unsubscribe();
        }
    }, [isCriador, pedidoId]);

    const handlePixGenerated = async (valor, chargeId) => {
        if (!auth.currentUser) return;
        
        const doacaoRef = collection(db, `pedidos_ajuda/${pedido.id}/doacoes`);
        
        try {
            await addDoc(doacaoRef, {
                id_usuario_doador: auth.currentUser.uid,
                valor: valor,
                status: "PENDENTE",
                data_criacao: new Date(),
                id_transacao_gateway: chargeId,
            });
        } catch (error) {
            console.error("Erro ao registrar doação PENDENTE:", error);
            Alert.alert("Aviso", "Não foi possível pré-registrar sua doação, mas o PIX foi gerado. Guarde o comprovante.");
        }
    };

    // Quem confirma o pagamento e soma o valor ao total é só o backend
    // (webhook do AbacatePay). Como o pedido é observado com onSnapshot,
    // o novo total aparece na tela sozinho quando a confirmação chega.
    const handleDonationSuccess = (valorDoado) => {
        Alert.alert(
            "Pagamento enviado!",
            `Obrigado por doar R$ ${valorDoado.toFixed(2)}. O total arrecadado é atualizado assim que o pagamento for confirmado.`
        );
    };

    const handleRequestHelp = async () => {
        setLoading(true); 
        try {
            const userDocRef = doc(db, "users", auth.currentUser.uid);
            const userDoc = await getDoc(userDocRef);
            const nomeUsuario = userDoc.exists() ? userDoc.data().nome : "Ajudante Anônimo";

            const requestRef = doc(db, `pedidos_ajuda/${pedidoId}/ajuda_requests`, auth.currentUser.uid);
            await setDoc(requestRef, {
                ajudanteNome: nomeUsuario,
                status: 'pendente',
                requestedAt: new Date(),
            });
            Alert.alert("Solicitação enviada!", "O criador do pedido foi notificado.");
        } catch (error) {
            console.error(error);
            Alert.alert("Erro", "Não foi possível enviar a solicitação.");
        } finally {
            setLoading(false);
        }
    };

    const handleAcceptHelp = async (ajudanteId, ajudanteNome) => {
        const chatId = [auth.currentUser.uid, ajudanteId].sort().join('_');
        const chatRef = doc(db, "chats", chatId);

        await setDoc(chatRef, {
            pedidoId: pedido.id,
            pedidoTitulo: pedido.titulo,
            participants: [auth.currentUser.uid, ajudanteId],
            participantInfo: {
                [auth.currentUser.uid]: auth.currentUser.displayName,
                [ajudanteId]: ajudanteNome,
            },
            createdAt: new Date(),
        });
        navigation.navigate('ChatRoom', { chatId });
    };

    if (loading) {
        return <View style={styles.centered}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
    }
    if (!pedido) {
        return <View style={styles.centered}><Text>Pedido não encontrado.</Text></View>;
    }

    return (
        <View style={styles.container}>
            <AppHeader title={pedido.titulo} />
            <ScrollView contentContainerStyle={styles.content}>
                <Image source={{ uri: pedido.caoInfo.foto_url }} style={styles.fotoCao} />
                <Text style={styles.descricao}>{pedido.descricao}</Text>

                {pedido.ehFinanceiro && (
                    <View style={styles.financeiroInfo}>
                        <Text style={styles.meta}>Meta: R$ {pedido.meta.toFixed(2)}</Text>
                        <Text>Arrecadado: R$ {(pedido.valor_arrecadado || 0).toFixed(2)}</Text>
                    </View>
                )}

                {isCriador && (
                    <>
                        <View style={styles.botoesContainer}>
                            {pedido.ehFinanceiro && <AppButton title="Sacar" onPress={() => {}} style={{marginBottom: 10}} />}
                            {pedido.ehFinanceiro &&  
                        <AppButton 
                            title="Prestar Contas" 
                            onPress={() => navigation.navigate('PrestacaoContas', { pedidoId: pedido.id, isCriador: true })} 
                            style={{marginBottom: 10, backgroundColor: COLORS.secondaryAccent}} 
                        />}
                            <AppButton title="Marcar como Resolvido" onPress={() => {}} style={{backgroundColor: COLORS.grey}} />
                        </View>

                        {solicitacoes.length > 0 && (
                            <View style={styles.section}>
                                <Text style={styles.sectionTitle}>Solicitações de Ajuda Pendentes:</Text>
                                {solicitacoes.map(req => (
                                    <TouchableOpacity 
                                        key={req.id} 
                                        style={styles.solicitacaoItem}
                                        onPress={() => handleAcceptHelp(req.id, req.ajudanteNome)}
                                    >
                                        <Text style={styles.solicitacaoText}>Conversar com {req.ajudanteNome}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                    </>
                )}

                {!isCriador && !pedido.ehFinanceiro && (
                    <View style={styles.botoesContainer}>
                         <TouchableOpacity style={styles.ajudarButton} onPress={handleRequestHelp}>
                            <Text style={styles.ajudarButtonText}>AJUDAR</Text>
                        </TouchableOpacity>
                    </View>
                )}
                {!isCriador && pedido.ehFinanceiro && (
                    <View style={styles.botoesContainer}>
                        <AppButton title="Doar" onPress={() => setIsModalVisible(true)} />
                        <AppButton 
                            title="Ver Prestação de Contas"
                            onPress={() => navigation.navigate('PrestacaoContas', { pedidoId: pedido.id, isCriador: false })}
                            style={{ backgroundColor: COLORS.secondaryAccent, marginTop: 10 }}
                        />
                    </View>
                )}
            </ScrollView>

            <DoacaoModal 
                visible={isModalVisible}
                onClose={() => setIsModalVisible(false)}
                pedido={pedido}
                onPixGenerated={handlePixGenerated}
                onDonationSuccess={handleDonationSuccess}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    content: { padding: 20, alignItems: 'center' },
    fotoCao: { width: 150, height: 150, borderRadius: 75, marginBottom: 20 },
    descricao: { fontSize: 16, textAlign: 'center', marginBottom: 20 },
    financeiroInfo: { alignItems: 'center', marginBottom: 20 },
    meta: { fontSize: 18, fontWeight: 'bold' },
    botoesContainer: { width: '100%', marginTop: 20 },
    ajudarButton: { backgroundColor: '#FFEB3B', padding: 20, borderRadius: 10 },
    ajudarButtonText: { color: COLORS.textSecondary, fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
    section: {
        width: '100%',
        marginTop: 30,
        paddingTop: 20,
        borderTopWidth: 1,
        borderTopColor: COLORS.grey,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: COLORS.primary,
        marginBottom: 15,
    },
    solicitacaoItem: {
        backgroundColor: COLORS.white,
        padding: 15,
        borderRadius: 8,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: COLORS.accent,
    },
    solicitacaoText: {
        fontSize: 16,
        color: COLORS.accent,
        fontWeight: 'bold',
    },
});

export default PedidoAjudaDetalheScreen;