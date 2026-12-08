

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, Image } from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import { collection, collectionGroup, query, where, onSnapshot, Timestamp, getDocs , orderBy} from 'firebase/firestore';
import * as Location from 'expo-location';
import { db } from '../firebaseConfig';
import { COLORS } from '../constants/colors';
import AppHeader from '../components/AppHeader';
import AppButton from '../components/AppButton';
import FiltroCaes from '../components/FiltroCaes'; 
import { FontAwesome5 } from '@expo/vector-icons';

const CustomCallout = ({ avistamento }) => (
    <View style={styles.calloutContainer}>
        <Image 
            source={{ uri: avistamento.foto_url || 'https://placehold.co/130x100' }} 
            style={styles.calloutImage} 
        />
        <Text style={styles.calloutTitle}>{avistamento.caoNome || "Cão Desconhecido"}</Text>
        <Text style={styles.calloutDate}>{new Date(avistamento.data_hora.seconds * 1000).toLocaleDateString()}</Text>
    </View>
);

const AvistamentosScreen = ({ navigation, route }) => {
    const caoIdFiltro = route.params?.caoIdFiltro;
    const [avistamentos, setAvistamentos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [initialRegion, setInitialRegion] = useState(null);
    const [filtroVisivel, setFiltroVisivel] = useState(false);
    const [filtrosAplicados, setFiltrosAplicados] = useState({});
    const [caesStatusMap, setCaesStatusMap] = useState({});

    useEffect(() => {
        (async () => {
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                setInitialRegion({ latitude: -23.55052, longitude: -46.633308, latitudeDelta: 0.15, longitudeDelta: 0.06 });
                return;
            }
            let location = await Location.getCurrentPositionAsync({});
            setInitialRegion({
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
                latitudeDelta: 0.005,
                longitudeDelta: 0.006,
            });
        })();
    }, []);

    useEffect(() => {
        const caesRef = collection(db, "caes");
        const unsubscribe = onSnapshot(caesRef, (snapshot) => {
            const statusMap = {};
            snapshot.docs.forEach(doc => {
                statusMap[doc.id] = doc.data().status;
            });
            setCaesStatusMap(statusMap);
        });
        return () => unsubscribe();
    }, []);

    const buscarAvistamentos = useCallback(async () => {
        setLoading(true);

        let idsCaesFiltrados = null;
        if (Object.keys(filtrosAplicados).length > 0 && (filtrosAplicados.nome || filtrosAplicados.sexo || filtrosAplicados.status || filtrosAplicados.tags?.length > 0)) {
            let caesQuery = query(collection(db, "caes"));
            if (filtrosAplicados.nome) caesQuery = query(caesQuery, where("keywords_nome", "array-contains", filtrosAplicados.nome.toLowerCase()));
            if (filtrosAplicados.sexo) caesQuery = query(caesQuery, where("genero", "==", filtrosAplicados.sexo));
            if (filtrosAplicados.status) caesQuery = query(caesQuery, where("status", "==", filtrosAplicados.status));
            if (filtrosAplicados.tags?.length > 0) caesQuery = query(caesQuery, where("tags", "array-contains-any", filtrosAplicados.tags));
            
            const caesSnapshot = await getDocs(caesQuery);
            idsCaesFiltrados = caesSnapshot.docs.map(doc => doc.id);

            if (idsCaesFiltrados.length === 0) {
                setAvistamentos([]);
                setLoading(false);
                return;
            }
        }

        const doisMesesAtras = Timestamp.fromDate(new Date(new Date().setMonth(new Date().getMonth() - 2)));
        let avistamentosQuery = query(
            collectionGroup(db, 'avistamentos'), 
            where('data_hora', '>=', doisMesesAtras)
        );

        if (idsCaesFiltrados && idsCaesFiltrados.length > 0) {
            avistamentosQuery = query(avistamentosQuery, where('caoId', 'in', idsCaesFiltrados));
        }

        const unsubscribe = onSnapshot(avistamentosQuery, (snapshot) => {
            const avistamentosData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setAvistamentos(avistamentosData);
            setLoading(false);
        }, error => {
            console.error(error);
            setLoading(false);
        });

        return unsubscribe;
    }, [filtrosAplicados]);

    useEffect(() => {
        let unsubscribe;
        buscarAvistamentos().then(unsub => unsubscribe = unsub);
        
        return () => {
            if (unsubscribe) {
                unsubscribe();
            }
        };
    }, [buscarAvistamentos]);

    useEffect(() => {
        let unsubscribe;
        const buscarAvistamentos = () => {
            setLoading(true);
            let q;

            if (caoIdFiltro) {
                q = query(collection(db, `caes/${caoIdFiltro}/avistamentos`), orderBy('data_hora', 'desc'));
            } else {
                const doisMesesAtras = Timestamp.fromDate(new Date(new Date().setMonth(new Date().getMonth() - 2)));
                q = query(collectionGroup(db, 'avistamentos'), where('data_hora', '>=', doisMesesAtras));
            }

            unsubscribe = onSnapshot(q, (snapshot) => {
                const avistamentosData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setAvistamentos(avistamentosData);
                setLoading(false);
            });
        };

        buscarAvistamentos();
        return () => { if (unsubscribe) unsubscribe(); };
    }, [caoIdFiltro]);
    
    const aplicarFiltro = (novosFiltros) => {
        setFiltrosAplicados(novosFiltros);
        setFiltroVisivel(false);
    };
    
    const marcadoresDoMapa = useMemo(() => {
        return avistamentos.map(avistamento => {
            const statusAtual = caesStatusMap[avistamento.caoId] || 'normal';
            return {
                ...avistamento,
                statusAtualDoCao: statusAtual,
            };
        });
    }, [avistamentos, caesStatusMap]);

    if (!initialRegion) {
        return <View style={styles.centered}><ActivityIndicator size="large" color={COLORS.primary} /></View>
    }

    return (
        <View style={styles.container}>
            <AppHeader title="Avistamentos" />

            <View style={styles.filtroContainer}>
                <TouchableOpacity style={styles.botaoFiltro} onPress={() => setFiltroVisivel(true)}>
                    <FontAwesome5 name="filter" size={16} color={COLORS.primary} />
                    <Text style={styles.botaoFiltroTexto}>Filtrar por Cão</Text>
                </TouchableOpacity>
            </View>
            
            <View style={styles.mapWrapper}>
                {loading ? <ActivityIndicator size="large" color={COLORS.primary} /> : (
                    <MapView style={StyleSheet.absoluteFillObject} initialRegion={initialRegion}>
                        {marcadoresDoMapa.map(marcador => {
                        const isDesaparecido = marcador.statusAtualDoCao === 'desaparecido';
                        
                        return (
                            <Marker
                                key={marcador.id}
                                coordinate={{
                                    latitude: marcador.localizacao.latitude,
                                    longitude: marcador.localizacao.longitude,
                                }}
                            >
                                <FontAwesome5 
                                    name="map-marker-alt" 
                                    size={35} 
                                    color={isDesaparecido ? COLORS.alert : COLORS.primary} 
                                />
                                <Callout tooltip><CustomCallout avistamento={marcador} /></Callout>
                            </Marker>
                        );
                    })}
                    </MapView>
                )}
            </View>

            <View style={styles.footer}>
                <AppButton title="Reportar Avistamento" onPress={() => navigation.navigate('Camera')} />
            </View>
            
            <FiltroCaes
                visible={filtroVisivel}
                onClose={() => setFiltroVisivel(false)}
                onApply={aplicarFiltro}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    filtroContainer: { paddingHorizontal: 15, paddingTop: 10, paddingBottom: 15, alignItems: 'center' },
    botaoFiltro: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, paddingVertical: 8, paddingHorizontal: 15, borderRadius: 20, borderWidth: 1, borderColor: COLORS.grey },
    botaoFiltroTexto: { marginLeft: 8, fontSize: 16, fontWeight: 'bold', color: COLORS.primary },
    mapWrapper: {
        height: 400,
        marginHorizontal: 15,
        borderRadius: 15,
        overflow: 'hidden', 
        borderWidth: 1,
        borderColor: COLORS.grey,
        justifyContent: 'center',
        alignItems: 'center'
    },
    footer: { flex: 1, justifyContent: 'center', padding: 15 },
    calloutContainer: { width: 150, padding: 10, backgroundColor: COLORS.white, borderRadius: 10, borderWidth: 1, borderColor: COLORS.grey, alignItems: 'center' },
    calloutImage: { width: 130, height: 100, borderRadius: 8, marginBottom: 5 },
    calloutTitle: { fontWeight: 'bold', color: COLORS.textSecondary },
    calloutDate: { fontSize: 12, color: COLORS.grey },
});

export default AvistamentosScreen;