import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { addDoc, collection, Timestamp } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '../firebaseConfig';
import { COLORS } from '../constants/colors';
import AppHeader from '../components/AppHeader';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import SelecionarCaoModal from '../components/SelecionarCaoModal';

const RadioButton = ({ label, selected, onSelect }) => (
    <TouchableOpacity style={styles.radioContainer} onPress={onSelect}>
        <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
            {selected && <View style={styles.radioInner} />}
        </View>
        <Text style={styles.radioLabel}>{label}</Text>
    </TouchableOpacity>
);

const CadastroPedidoAjudaScreen = ({ navigation, route }) => {
    const [titulo, setTitulo] = useState('');
    const [descricao, setDescricao] = useState('');
    const [caoSelecionado, setCaoSelecionado] = useState(null);
    const [meta, setMeta] = useState('');
    const [tipoPix, setTipoPix] = useState('');
    const [chavePix, setChavePix] = useState('');
    const [loading, setLoading] = useState(false);
    const [isModalVisible, setIsModalVisible] = useState(false);

    const handleCaoSelecionado = (cao) => {
        setCaoSelecionado({
            id: cao.id,
            nome: cao.nome,
            foto_principal_url: cao.foto_principal_url,
        });
    };

    const handleCreate = async () => {
        if (!titulo || !descricao || !caoSelecionado) {
            Alert.alert("Campos obrigatórios", "Título, descrição e o cão são necessários.");
            return;
        }
        setLoading(true);

        const ehFinanceiro = !!(meta && chavePix);
        const dataCriacao = new Date();
        const dataExpiracao = new Date(new Date().setDate(dataCriacao.getDate() + 30));

        try {
            const auth = getAuth();
            await addDoc(collection(db, "pedidos_ajuda"), {
                titulo,
                descricao,
                id_usuario_criador: auth.currentUser.uid,
                caoInfo: {
                    id: caoSelecionado.id,
                    nome: caoSelecionado.nome,
                    foto_url: caoSelecionado.foto_principal_url,
                },
                data_criacao: Timestamp.now(),
                data_expiracao: Timestamp.fromDate(dataExpiracao),
                resolvido: false,
                ehFinanceiro,
                valor_arrecadado: 0,
                valor_sacado: 0,
                meta: ehFinanceiro ? parseFloat(meta.replace(',', '.')) : 0,
                pix: ehFinanceiro ? { tipo: tipoPix || 'Outro', chave: chavePix } : null,
                ajudantes_ids: [],
            });
            Alert.alert("Sucesso", "Pedido de ajuda criado!");
            navigation.goBack();
        } catch (error) {
            console.error(error);
            Alert.alert("Erro", "Não foi possível criar o pedido.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <AppHeader title="Criar Pedido de Ajuda" />
            <ScrollView contentContainerStyle={styles.content}>
                <AppInput label="Título do pedido:" value={titulo} onChangeText={setTitulo} />
                <AppInput label="Descrição detalhada:" value={descricao} onChangeText={setDescricao} multiline numberOfLines={4} />
                
                <TouchableOpacity 
                    style={styles.selectCaoButton}
                    onPress={() => setIsModalVisible(true)}
                >
                    <Text style={styles.selectCaoText}>
                        {caoSelecionado ? `Cão Selecionado: ${caoSelecionado.nome}` : "Selecionar o Cão"}
                    </Text>
                </TouchableOpacity>

                <Text style={styles.sectionTitle}>Ajuda Financeira (Opcional)</Text>
                <AppInput label="Meta de Arrecadação (R$):" value={meta} onChangeText={setMeta} keyboardType="numeric" />
                <Text style={styles.label}>Tipo da Chave PIX:</Text>
                <View style={styles.radioGroup}>
                    <RadioButton label="CPF" selected={tipoPix === 'CPF'} onSelect={() => setTipoPix('CPF')} />
                    <RadioButton label="CNPJ" selected={tipoPix === 'CNPJ'} onSelect={() => setTipoPix('CNPJ')} />
                    <RadioButton label="Celular" selected={tipoPix === 'Celular'} onSelect={() => setTipoPix('Celular')} />
                    <RadioButton label="E-mail" selected={tipoPix === 'E-mail'} onSelect={() => setTipoPix('E-mail')} />
                </View>

                <AppInput label="Chave PIX (para saque):" value={chavePix} onChangeText={setChavePix} />
            </ScrollView>

            <View style={styles.footer}><AppButton title="Criar Pedido" onPress={handleCreate} loading={loading} /></View>

            <SelecionarCaoModal
                visible={isModalVisible}
                onClose={() => setIsModalVisible(false)}
                onCaoSelecionado={handleCaoSelecionado}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    content: { padding: 20 },
    selectCaoButton: { backgroundColor: COLORS.white, padding: 15, borderRadius: 8, borderWidth: 1, borderColor: COLORS.grey, marginVertical: 20, alignItems: 'center' },
    selectCaoText: { fontSize: 16, color: COLORS.primary, fontWeight: '500' },
    sectionTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.textSecondary, marginTop: 10, marginBottom: 15, borderTopWidth: 1, borderTopColor: COLORS.grey, paddingTop: 15 },
    footer: { padding: 15, borderTopWidth: 1, borderTopColor: COLORS.grey, backgroundColor: COLORS.background },
    label: { fontSize: 18, fontWeight: 'bold', color: COLORS.textSecondary, marginTop: 15, marginBottom: 10 },
    radioGroup: { flexDirection: 'row', flexWrap: 'wrap' },
    radioContainer: { flexDirection: 'row', alignItems: 'center', marginRight: 20, marginBottom: 10 },
    radioOuter: { height: 24, width: 24, borderRadius: 12, borderWidth: 2, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
    radioOuterSelected: { borderColor: COLORS.accent },
    radioInner: { height: 12, width: 12, borderRadius: 6, backgroundColor: COLORS.accent },
    radioLabel: { marginLeft: 8, fontSize: 16, color: COLORS.textSecondary },
});

export default CadastroPedidoAjudaScreen;
