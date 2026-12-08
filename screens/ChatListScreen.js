import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '../firebaseConfig';
import { COLORS } from '../constants/colors';
import AppHeader from '../components/AppHeader';

const ChatListItem = ({ item, onPress, currentUserId }) => {
    const otherUserId = item.participants.find(id => id !== currentUserId);
    const otherUserName = item.participantInfo[otherUserId];

    return (
        <TouchableOpacity style={styles.chatItem} onPress={onPress}>
            <View style={styles.avatar} />
            <View style={styles.chatInfo}>
                <Text style={styles.chatTitle}>{item.pedidoTitulo}</Text>
                <Text style={styles.chatPartner}>Conversa com: {otherUserName}</Text>
                <Text style={styles.lastMessage} numberOfLines={1}>
                    {item.lastMessage?.text || "Inicie a conversa."}
                </Text>
            </View>
        </TouchableOpacity>
    );
};

const ChatListScreen = ({ navigation }) => {
    const [chats, setChats] = useState([]);
    const [loading, setLoading] = useState(true);
    const auth = getAuth();
    const user = auth.currentUser;

    useEffect(() => {
        if (!user) return;

        const q = query(
            collection(db, "chats"),
            where("participants", "array-contains", user.uid),
            orderBy("lastMessage.timestamp", "desc")
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const chatsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setChats(chatsData);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    if (loading) {
        return <View style={styles.centered}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
    }

    return (
        <View style={styles.container}>
            <AppHeader title="Conversas" />
            <FlatList
                data={chats}
                renderItem={({ item }) => (
                    <ChatListItem 
                        item={item} 
                        currentUserId={user.uid}
                        onPress={() => navigation.navigate('ChatRoom', { chatId: item.id })}
                    />
                )}
                keyExtractor={item => item.id}
                ListEmptyComponent={<Text style={styles.emptyText}>Você ainda não tem nenhuma conversa.</Text>}
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    chatItem: { flexDirection: 'row', padding: 15, borderBottomWidth: 1, borderBottomColor: COLORS.grey },
    avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: COLORS.grey, marginRight: 15 },
    chatInfo: { flex: 1 },
    chatTitle: { fontSize: 16, fontWeight: 'bold', color: COLORS.textSecondary },
    chatPartner: { fontSize: 12, color: COLORS.grey },
    lastMessage: { color: COLORS.textSecondary, marginTop: 4 },
    emptyText: { textAlign: 'center', marginTop: 50, color: COLORS.grey },
});

export default ChatListScreen;