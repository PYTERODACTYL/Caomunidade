import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, ActivityIndicator, Alert, TextInput, TouchableOpacity, Image } from 'react-native';
import { COLORS } from '../constants/colors';
import AppButton from './AppButton';
import { createPixCharge, simulatePayment } from '../services/abacatePayService';

const DoacaoModal = ({ visible, onClose, pedido, onDonationSuccess, onPixGenerated }) => {
    const [step, setStep] = useState(1);
    const [valor, setValor] = useState('');
    const [loading, setLoading] = useState(false);
    const [charge, setCharge] = useState(null);

    const handleGeneratePix = async () => {
        const valorEmReais  = parseFloat(valor.replace(',', '.'));
        if (isNaN(valorEmReais ) || valorEmReais  <= 0) {
            Alert.alert("Valor inválido", "Por favor, insira um valor de doação válido.");
            return;
        }
        const valorEmCentavos = Math.round(valorEmReais * 100);
        setLoading(true);
        try {
            const chargeData = await createPixCharge(valorEmCentavos);
            if (chargeData?.id) {
                setCharge(chargeData);
                await onPixGenerated(valorEmReais, chargeData.id);
                setStep(2);
            } else {
                throw new Error("Resposta da API inválida ao criar cobrança.");
            }
        } catch (error) {
            Alert.alert("Erro", error.message || "Não foi possível gerar a cobrança PIX. Tente novamente.");
        } finally {
            setLoading(false);
        }
    };

    const handleSimulatePayment = async () => {
        if (!charge) return;
        setLoading(true);
        try {
            await simulatePayment(charge.id);
            onDonationSuccess(parseFloat(valor.replace(',', '.')));
            resetAndClose();
        } catch (error) {
            Alert.alert("Erro", error.message || "Não foi possível simular o pagamento.");
        } finally {
            setLoading(false);
        }
    };

    const resetAndClose = () => {
        setStep(1);
        setValor('');
        setCharge(null);
        onClose();
    };

    return (
        <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={resetAndClose}>
            <View style={styles.modalContainer}>
                <View style={styles.modalContent}>
                    {loading && <ActivityIndicator size="large" color={COLORS.primary} />}

                    {!loading && step === 1 && (
                        <>
                            <Text style={styles.title}>Doar para {pedido?.caoInfo.nome}</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Valor da doação (R$)"
                                keyboardType="numeric"
                                value={valor}
                                onChangeText={setValor}
                            />
                            <AppButton title="Gerar PIX para Doação" onPress={handleGeneratePix} />
                            <TouchableOpacity onPress={resetAndClose} style={{marginTop: 15}}>
                                <Text style={{color: COLORS.grey}}>Cancelar</Text>
                            </TouchableOpacity>
                        </>
                    )}

                    {!loading && step === 2 && (
                        <>
                            <Text style={styles.title}>PIX Gerado!</Text>
                            <Text style={styles.label}>Pague usando o QRCode ou copie a chave:</Text>
                            
                            {charge?.brCodeBase64 && (
                                <Image 
                                    style={styles.qrCode}
                                    source={{ uri: charge.brCodeBase64 }}
                                />
                            )}
                            
                            <TextInput style={styles.pixKey} value={charge?.brCode} selectTextOnFocus={true} editable={true} />
                            
                            <AppButton title="Simular Pagamento (Teste)" onPress={handleSimulatePayment} style={{backgroundColor: COLORS.secondaryAccent, marginVertical: 10}} />
                            <TouchableOpacity onPress={() => setStep(1)}>
                                <Text style={{color: COLORS.grey}}>Voltar</Text>
                            </TouchableOpacity>
                        </>
                    )}
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
    modalContent: { width: '90%', backgroundColor: COLORS.white, borderRadius: 20, padding: 25, alignItems: 'center' },
    title: { fontSize: 22, fontWeight: 'bold', color: COLORS.primary, marginBottom: 20, textAlign: 'center' },
    input: { width: '100%', borderWidth: 1, borderColor: COLORS.grey, padding: 12, borderRadius: 8, fontSize: 18, textAlign: 'center', marginBottom: 15 },
    label: { fontSize: 16, color: COLORS.textSecondary, marginBottom: 10, textAlign: 'center' },
    pixKey: { width: '100%', borderWidth: 1, borderColor: COLORS.grey, padding: 10, borderRadius: 8, backgroundColor: COLORS.background, color: COLORS.primary, textAlign: 'center', minHeight: 80, fontSize: 12 },
});

export default DoacaoModal;
