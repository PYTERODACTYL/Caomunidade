import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Image, Dimensions } from 'react-native';
import { collection, query, where, onSnapshot, documentId} from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { COLORS } from '../constants/colors';
import AppHeader from '../components/AppHeader';
import FiltroCaes from '../components/FiltroCaes';
import AppButton from '../components/AppButton';

const CaesScreen = ({ navigation }) => {
    const [caes, setCaes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filtroVisivel, setFiltroVisivel] = useState(false);
    const [filtros, setFiltros] = useState({});

    useEffect(() => {
        let q = query(collection(db, "caes"), where(documentId(), "!=", '_DESCONHECIDO_'));

        if (filtros.nome) {
            q = query(q, where("keywords_nome", "array-contains", filtros.nome.toLowerCase()));
        }
        if (filtros.sexo) {
            q = query(q, where("genero", "==", filtros.sexo));
        }
        if (filtros.status) {
            q = query(q, where("status", "==", filtros.status));
        }
        if (filtros.tags && filtros.tags.length > 0) {
            q = query(q, where("tags", "array-contains-any", filtros.tags));
        }

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const caesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setCaes(caesData);
            setLoading(false);
        }, (error) => {
            console.error("Erro ao buscar cães: ", error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [filtros]);

    const aplicarFiltro = (novosFiltros) => {
        setLoading(true);
        setFiltros(novosFiltros);
        setFiltroVisivel(false);
    };

    const renderCaoItem = ({ item }) => (
        <TouchableOpacity 
            style={styles.gridItem}
            onPress={() => navigation.navigate('PerfilCao', { caoId: item.id })}
        >
            <Image 
                source={{ uri: item.foto_principal_url || 'https://placehold.co/100x100/F5F5DC/795548?text=Foto' }} 
                style={styles.fotoCao} 
            />
            <Text style={styles.nomeCao}>{item.nome}</Text>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <AppHeader title="Cães" />
            <TouchableOpacity style={styles.filtroContainer} onPress={() => setFiltroVisivel(true)}>
                <Text style={styles.filtroTexto}>Filtros</Text>
                <View style={styles.filtroPonto} />
            </TouchableOpacity>

            {loading ? (
                <ActivityIndicator size="large" color={COLORS.primary} style={{ flex: 1 }}/>
            ) : (
                <FlatList
                    data={caes}
                    renderItem={renderCaoItem}
                    keyExtractor={item => item.id}
                    numColumns={3}
                    contentContainerStyle={styles.lista}
                    ListEmptyComponent={<Text style={styles.listaVazia}>Nenhum cão encontrado.</Text>}
                />
            )}
            
            <View style={styles.footer}>
                <AppButton title="Cadastrar novo cão" onPress={() => navigation.navigate('CadastroCao')} />
            </View>

            <FiltroCaes
                visible={filtroVisivel}
                onClose={() => setFiltroVisivel(false)}
                onApply={aplicarFiltro}
            />
        </View>
    );
};
const screenWidth = Dimensions.get('window').width;
const fotoSize = (screenWidth / 3) - 20;

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    filtroContainer: { flexDirection: 'row', alignItems: 'center', padding: 15 },
    filtroTexto: { fontSize: 18, fontWeight: 'bold', color: COLORS.textSecondary },
    filtroPonto: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary, marginLeft: 8 },
    lista: { paddingHorizontal: 10 },
    listaVazia: { marginTop: 50, fontSize: 16, color: COLORS.grey, alignSelf: 'center' },
    gridItem: { 
        width: '33.33%',
        alignItems: 'center',
        padding: 10,
    },
    fotoCao: { 
        width: fotoSize,      
        height: fotoSize,     
        borderRadius: fotoSize / 2,
        backgroundColor: COLORS.grey, 
        borderWidth: 2, 
        borderColor: COLORS.white 
    },
    nomeCao: { marginTop: 8, fontSize: 16, fontWeight: 'bold', color: COLORS.textSecondary, textAlign: 'center' },
    footer: { padding: 15, borderTopWidth: 1, borderTopColor: COLORS.grey },
});

export default CaesScreen;