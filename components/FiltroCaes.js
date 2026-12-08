import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { COLORS } from '../constants/colors';
import AppInput from './AppInput';
import AppButton from './AppButton';
import AppHeader from './AppHeader';
import { FontAwesome5 } from '@expo/vector-icons';

const RadioButton = ({ label, selected, onSelect }) => (
    <TouchableOpacity style={styles.radioContainer} onPress={onSelect}>
        <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
            {selected && <View style={styles.radioInner} />}
        </View>
        <Text style={styles.radioLabel}>{label}</Text>
    </TouchableOpacity>
);

const FiltroCaes = ({ visible, onClose, onApply }) => {
    const [nome, setNome] = useState('');
    const [sexo, setSexo] = useState('');
    const [status, setStatus] = useState('');

    const [tagInput, setTagInput] = useState('');
    const [tags, setTags] = useState([]);

    const handleAddTag = () => {
        const novaTag = tagInput.trim().toLowerCase();
        if (novaTag && !tags.includes(novaTag)) {
            setTags([...tags, novaTag]);
            setTagInput('');
        }
    };

    const handleRemoveTag = (tagParaRemover) => {
        setTags(tags.filter(tag => tag !== tagParaRemover));
    };

    const handleApply = () => {
        onApply({ nome: nome.trim(), sexo, status, tags });
        onClose();
    };

    const handleClear = () => {
        setNome('');
        setSexo('');
        setStatus('');
        setTags([]);
        onApply({});
    };

    return (
        <Modal
            animationType="slide"
            transparent={false}
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={styles.container}>
                <AppHeader title="Cães" />
                <ScrollView contentContainerStyle={styles.content}>
                    <Text style={styles.sectionTitle}>Filtros</Text>

                    <AppInput 
                        label="Nome contém:" 
                        value={nome} 
                        onChangeText={setNome}
                        placeholder="Ex: Caramelo"
                    />
                    
                    <Text style={styles.label}>Sexo:</Text>
                    <View style={styles.radioGroup}>
                        <RadioButton label="Macho" selected={sexo === 'Macho'} onSelect={() => setSexo('Macho')} />
                        <RadioButton label="Fêmea" selected={sexo === 'Fêmea'} onSelect={() => setSexo('Fêmea')} />
                    </View>

                    <Text style={styles.label}>Status:</Text>
                    <View>
                        <RadioButton label="Desaparecido" selected={status === 'Desaparecido'} onSelect={() => setStatus('Desaparecido')} />
                        <RadioButton label="Em lar temporário" selected={status === 'Em lar temporário'} onSelect={() => setStatus('Em lar temporário')} />
                        <RadioButton label="Adotado" selected={status === 'Adotado'} onSelect={() => setStatus('Adotado')} />
                    </View>
                    
                    <Text style={styles.label}>Tags:</Text>
                    <View style={styles.tagInputContainer}>
                        <TextInput
                            style={styles.tagInput}
                            placeholder="Ex: dócil, pequeno porte..."
                            value={tagInput}
                            onChangeText={setTagInput}
                            onSubmitEditing={handleAddTag}
                        />
                        <TouchableOpacity style={styles.addTagButton} onPress={handleAddTag}>
                            <FontAwesome5 name="plus" size={20} color={COLORS.white} />
                        </TouchableOpacity>
                    </View>
                    
                    <View style={styles.tagsList}>
                        {tags.map((tag, index) => (
                            <View key={index} style={styles.tagPill}>
                                <Text style={styles.tagText}>{tag}</Text>
                                <TouchableOpacity onPress={() => handleRemoveTag(tag)}>
                                    <FontAwesome5 name="times" size={16} color={COLORS.white} />
                                </TouchableOpacity>
                            </View>
                        ))}
                    </View>

                </ScrollView>
                <View style={styles.footer}>
                    <TouchableOpacity onPress={handleClear} style={styles.clearButton}><Text style={styles.clearButtonText}>Limpar Filtros</Text></TouchableOpacity>
                    <AppButton title="Filtrar" onPress={handleApply} />
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    content: { padding: 20, paddingBottom: 40 },
    sectionTitle: { fontSize: 22, fontWeight: 'bold', color: COLORS.primary, marginBottom: 20 },
    label: { fontSize: 18, fontWeight: 'bold', color: COLORS.textSecondary, marginTop: 15, marginBottom: 10 },
    radioGroup: { flexDirection: 'row', flexWrap: 'wrap' },
    footer: { padding: 15, borderTopWidth: 1, borderTopColor: COLORS.grey, backgroundColor: COLORS.background },
    clearButton: { alignSelf: 'center', marginBottom: 10 },
    clearButtonText: { color: COLORS.primary, fontSize: 16, textDecorationLine: 'underline' },
    radioContainer: { flexDirection: 'row', alignItems: 'center', marginRight: 20, marginBottom: 10 },
    radioOuter: { height: 24, width: 24, borderRadius: 12, borderWidth: 2, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
    radioOuterSelected: { borderColor: COLORS.accent },
    radioInner: { height: 12, width: 12, borderRadius: 6, backgroundColor: COLORS.accent },
    radioLabel: { marginLeft: 8, fontSize: 16, color: COLORS.textSecondary },
    tagInputContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
    tagInput: {
        flex: 1,
        borderWidth: 1,
        borderColor: COLORS.grey,
        backgroundColor: COLORS.white,
        padding: 12,
        borderRadius: 8,
        fontSize: 16,
    },
    addTagButton: {
        backgroundColor: COLORS.primary,
        padding: 12,
        borderRadius: 8,
        marginLeft: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    tagsList: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    tagPill: {
        flexDirection: 'row',
        backgroundColor: COLORS.secondaryAccent,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        margin: 4,
        alignItems: 'center',
    },
    tagText: {
        color: COLORS.white,
        fontWeight: 'bold',
        marginRight: 8,
    },
});

export default FiltroCaes;