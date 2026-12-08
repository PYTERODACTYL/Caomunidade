import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, ActivityIndicator, Alert, TouchableOpacity, Modal } from 'react-native';
import { doc, onSnapshot, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '../firebaseConfig';
import { COLORS } from '../constants/colors';
import AppHeader from '../components/AppHeader';
import AppButton from '../components/AppButton';
import { FontAwesome5 } from '@expo/vector-icons';

const GaleriaFotosModal = ({ visible, fotos, onClose }) => {
    const [fotoIndex, setFotoIndex] = useState(0);

    useEffect(() => {
        setFotoIndex(0);
    }, [visible]);

    if (!fotos || fotos.length === 0) return null;

    const proximaFoto = () => setFotoIndex((prev) => (prev + 1) % fotos.length);
    const fotoAnterior = () => setFotoIndex((prev) => (prev - 1 + fotos.length) % fotos.length);

    return (
        <Modal animationType="fade" transparent={true} visible={visible} onRequestClose={onClose}>
            <View style={styles.modalContainer}>
                <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                    <FontAwesome5 name="times" size={30} color={COLORS.white} />
                </TouchableOpacity>
                <View style={styles.galleryContent}>
                    <TouchableOpacity onPress={fotoAnterior} style={styles.navButton}>
                        <FontAwesome5 name="chevron-left" size={30} color={COLORS.white} />
                    </TouchableOpacity>
                    <Image source={{ uri: fotos[fotoIndex] }} style={styles.galleryImage} resizeMode="contain" />
                    <TouchableOpacity onPress={proximaFoto} style={styles.navButton}>
                        <FontAwesome5 name="chevron-right" size={30} color={COLORS.white} />
                    </TouchableOpacity>
                </View>
                <Text style={styles.galleryCounter}>{fotoIndex + 1} / {fotos.length}</Text>
            </View>
        </Modal>
    );
};


const PerfilCaoScreen = ({ route, navigation }) => {
    const { caoId } = route.params;
    const [caoData, setCaoData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isFollowing, setIsFollowing] = useState(false);
    const [followLoading, setFollowLoading] = useState(false);
    const [isGalleryVisible, setGalleryVisible] = useState(false);
    
    const auth = getAuth();
    const user = auth.currentUser;

    useEffect(() => {
        const docRef = doc(db, "caes", caoId);
        const unsubscribe = onSnapshot(docRef, (doc) => {
            if (doc.exists()) {
                setCaoData({ id: doc.id, ...doc.data() });
            } else {
                Alert.alert("Erro", "Cão não encontrado.");
                navigation.goBack();
            }
            setLoading(false);
        });
        return () => unsubscribe();
    }, [caoId]);

    useEffect(() => {
        if (user) {
            const userDocRef = doc(db, "users", user.uid); 
            const unsubscribe = onSnapshot(userDocRef, (doc) => {
                if (doc.exists()) {
                    const userData = doc.data();
                    setIsFollowing(userData.caes_seguindo_ids?.includes(caoId));
                }
            });
            return () => unsubscribe();
        }
    }, [user, caoId]);

    const handleFollowToggle = async () => {
        if (!user) return;
        setFollowLoading(true);
        const userDocRef = doc(db, "users", user.uid); 
        try {
            if (isFollowing) {
                await updateDoc(userDocRef, { caes_seguindo_ids: arrayRemove(caoId) });
            } else {
                await updateDoc(userDocRef, { caes_seguindo_ids: arrayUnion(caoId) });
            }
        } catch (error) {
            console.error("Erro ao seguir/deixar de seguir:", error);
            Alert.alert("Erro", "Não foi possível completar a ação.");
        } finally {
            setFollowLoading(false);
        }
    };

    if (loading || !caoData) {
        return <View style={styles.centered}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
    }

    return (
        <View style={styles.container}>
            <AppHeader title={caoData.nome} />
            <ScrollView contentContainerStyle={styles.content}>
                
                <View style={styles.fotoContainer}>
                    <TouchableOpacity onPress={() => setGalleryVisible(true)}>
                        <Image 
                            source={{ uri: caoData.foto_principal_url || 'https://placehold.co/200x200/F5F5DC/795548?text=Foto' }} 
                            style={styles.fotoPerfil} 
                        />
                    </TouchableOpacity>
                    {caoData.status === 'desaparecido' && (
                        <View style={styles.statusBadge}>
                            <Text style={styles.statusBadgeText}>DESAPARECIDO</Text>
                        </View>
                    )}
                </View>

                <AppButton 
                    title={isFollowing ? 'Deixar de Seguir' : 'Seguir'} 
                    onPress={handleFollowToggle} 
                    loading={followLoading}
                />
                
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Descrição</Text>
                    <Text style={styles.sectionContent}>{caoData.descricao || "Nenhuma descrição informada."}</Text>
                </View>
                
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Detalhes</Text>
                    <Text style={styles.sectionContent}> Porte: {caoData.porte || "Não informado"}</Text>
                    <Text style={styles.sectionContent}> Gênero: {caoData.genero || "Não informado"}</Text>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Saúde</Text>
                    <Text style={styles.sectionContent}>{caoData.historico_medico || "Nenhum histórico informado."}</Text>
                </View>
                
                {caoData.tags && caoData.tags.length > 0 && (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Tags</Text>
                        <View style={styles.tagsContainer}>
                            {caoData.tags.map((tag, index) => (
                                <View key={index} style={styles.tagPill}>
                                    <Text style={styles.tagText}>{tag}</Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                <View style={styles.footerButtons}>
                    <AppButton 
                        title="Eventos" 
                        onPress={() => navigation.navigate('EventosCao', { caoId: caoData.id, caoNome: caoData.nome })} 
                        style={{marginBottom: 10}} 
                    />
                    <AppButton 
                        title="Visualizar Avistamentos" 
                        onPress={() => navigation.navigate('Avistamentos', { caoIdFiltro: caoData.id })} 
                        style={{backgroundColor: COLORS.secondaryAccent}}
                    />
                </View>
            </ScrollView>

            <GaleriaFotosModal 
                visible={isGalleryVisible}
                fotos={caoData.fotos_urls}
                onClose={() => setGalleryVisible(false)}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
    content: { padding: 20, alignItems: 'center', paddingBottom: 40 },
    
    fotoContainer: {
        alignItems: 'center',
        marginBottom: 20,
    },
    fotoPerfil: { 
        width: 200, 
        height: 200, 
        borderRadius: 100, 
        borderWidth: 4, 
        borderColor: COLORS.white 
    },
    statusBadge: {
        backgroundColor: COLORS.alert,
        paddingVertical: 6,
        paddingHorizontal: 25,
        borderRadius: 15,
        marginTop: -20,
        zIndex: 1,
        elevation: 5,
    },
    statusBadgeText: {
        color: COLORS.white,
        fontWeight: 'bold',
        fontSize: 14,
        textTransform: 'uppercase',
    },

    section: { alignSelf: 'stretch', marginTop: 25 },
    sectionTitle: { fontSize: 22, fontWeight: 'bold', color: COLORS.textSecondary, marginBottom: 8 },
    sectionContent: { fontSize: 16, color: COLORS.textSecondary, lineHeight: 22, marginBottom: 4 },
    tagsContainer: { flexDirection: 'row', flexWrap: 'wrap' },
    tagPill: { backgroundColor: COLORS.secondaryAccent, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, margin: 4 },
    tagText: { color: COLORS.white, fontWeight: 'bold' },
    footerButtons: { alignSelf: 'stretch', marginTop: 30, width: '100%'},
    
    modalContainer: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.9)', justifyContent: 'center' },
    closeButton: { position: 'absolute', top: 50, right: 20, zIndex: 1 },
    galleryContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', height: '80%' },
    navButton: { padding: 15 },
    galleryImage: { flex: 1, height: '100%' },
    galleryCounter: { color: COLORS.white, fontSize: 16, position: 'absolute', bottom: 40, alignSelf: 'center' },
});

export default PerfilCaoScreen;