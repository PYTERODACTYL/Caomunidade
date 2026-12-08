import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, TouchableOpacity } from 'react-native';
import { collection, getDocs, addDoc, Timestamp, writeBatch, doc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { COLORS } from '../constants/colors';
import AppHeader from '../components/AppHeader';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';

const CadastroEventoScreen = ({ route, navigation }) => {
    const { caoId } = route.params;
    const [tiposEvento, setTiposEvento] = useState([]);
    const [eventoSelecionadoId, setEventoSelecionadoId] = useState(null);
    const [local, setLocal] = useState('');
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState(new Date());
    const [showPicker, setShowPicker] = useState(false);

    const onChangeDate = (event, selectedDate) => {
        setShowPicker(false);
        if (event.type === 'set') {
            const currentDate = selectedDate || data;
            setData(currentDate);
        }
    };

    useEffect(() => {
        const fetchTipos = async () => {
            const snapshot = await getDocs(collection(db, "eventos"));
            const tipos = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setTiposEvento(tipos);
        };
        fetchTipos();
    }, []);

    const handleSave = async () => {
        if (!eventoSelecionado) {
            Alert.alert("Seleção necessária", "Por favor, selecione um tipo de evento.");
            return;
        }
        if (eventoSelecionado.local_obrigatorio && !local.trim()) {
            Alert.alert("Local obrigatório", "Este tipo de evento exige um local.");
            return;
        }
        setLoading(true);
        try {
            const batch = writeBatch(db);
            const eventosRef = collection(db, `caes/${caoId}/eventos`);
            const novoEventoRef = doc(eventosRef);
            batch.set(novoEventoRef, {
                descricao: eventoSelecionado.descricao,
                cor: eventoSelecionado.cor,
                data: Timestamp.fromDate(data),
                local: local.trim(),
            });

            if (eventoSelecionado.id === 'DESAPARECIDO') {
                const caoDocRef = doc(db, "caes", caoId);
                batch.update(caoDocRef, { status: "desaparecido" });
            }

            await batch.commit();

            Alert.alert("Sucesso!", "Evento registrado.");
            navigation.goBack();
        } catch (error) {
            console.error(error);
            Alert.alert("Erro", "Não foi possível registrar o evento.");
        } finally {
            setLoading(false);
        }
    };
    
    const eventoSelecionado = tiposEvento.find(e => e.id === eventoSelecionadoId);

    return (
        <View style={styles.container}>
            <AppHeader title="Registrar Evento" />
            <ScrollView style={styles.content}>
                <Text style={styles.label}>Tipo de Evento:</Text>
                <View style={styles.pickerContainer}>
                    <Picker
                        selectedValue={eventoSelecionadoId}
                        onValueChange={(itemValue) => setEventoSelecionadoId(itemValue)}
                    >
                        <Picker.Item label="Selecione um evento..." value={null} />
                        {tiposEvento.map(tipo => (
                            <Picker.Item key={tipo.id} label={tipo.descricao} value={tipo.id} />
                        ))}
                    </Picker>
                </View>
                
                <Text style={styles.label}>Data do Evento:</Text>
                <TouchableOpacity style={styles.datePickerButton} onPress={() => setShowPicker(true)}>
                    <Text style={styles.datePickerText}>{data.toLocaleDateString('pt-BR')}</Text>
                </TouchableOpacity>

                {showPicker && (
                    <DateTimePicker
                        testID="dateTimePicker"
                        value={data}
                        mode={'date'}
                        is24Hour={true}
                        display="default"
                        onChange={onChangeDate}
                    />
                )}
                
                {eventoSelecionado?.local_obrigatorio && (
                    <AppInput label="Local:" value={local} onChangeText={setLocal} />
                )}
            </ScrollView>
            <View style={styles.footer}><AppButton title="Salvar" onPress={handleSave} loading={loading} /></View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    content: { padding: 20 },
    label: { fontSize: 18, fontWeight: 'bold', color: COLORS.textSecondary, marginBottom: 10, marginTop: 15 },
    pickerContainer: {
        backgroundColor: COLORS.white,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: COLORS.grey,
        marginBottom: 20,
    },
    datePickerButton: {
        backgroundColor: COLORS.white,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: COLORS.grey,
        padding: 15,
        marginBottom: 20,
    },
    datePickerText: {
        fontSize: 16,
        color: COLORS.textSecondary,
    },
    footer: { padding: 15, borderTopWidth: 1, borderTopColor: COLORS.grey },
});

export default CadastroEventoScreen;