import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
    View, Text, StyleSheet, TextInput, TouchableOpacity, FlatList, 
    KeyboardAvoidingView, Platform, SafeAreaView
} from 'react-native';
import { collection, query, onSnapshot, orderBy, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '../firebaseConfig';
import { COLORS } from '../constants/colors';
import { FontAwesome5 } from '@expo/vector-icons';

const TypingIndicator = () => (
    <View style={styles.typingContainer}>
        <Text style={styles.typingText}>digitando...</Text>
    </View>
);

const MessageBubble = ({ message, isMyMessage }) => {
    const messageTime = message.createdAt?.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
    }) || '';

    return (
        <View style={[styles.messageRow, isMyMessage ? styles.myMessageRow : styles.theirMessageRow]}>
            <View style={[styles.messageBubble, isMyMessage ? styles.myMessageBubble : styles.theirMessageBubble]}>
                <Text style={isMyMessage ? styles.myMessageText : styles.theirMessageText}>
                    {message.text}
                </Text>
                <Text style={isMyMessage ? styles.timestampMy : styles.timestampTheir}>
                    {messageTime}
                </Text>
            </View>
        </View>
    );
}; 

const ChatRoomScreen = ({ route }) => {
    const { chatId } = route.params;
    const [messages, setMessages] = useState([]);
    const [inputText, setInputText] = useState('');
    const [otherUserIsTyping, setOtherUserIsTyping] = useState(false); 
    const auth = getAuth();
    const user = auth.currentUser;
    const flatListRef = useRef(null);
    const typingTimeoutRef = useRef(null);


    useEffect(() => {
        const messagesRef = collection(db, `chats/${chatId}/messages`);
        const q = query(messagesRef, orderBy("createdAt", "desc")); 

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const messagesData = snapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    text: data.text,
                    createdAt: data.createdAt?.toDate() || new Date(),
                    userId: data.userId,
                };
            });
            setMessages(messagesData);
        });

        return () => unsubscribe();
    }, [chatId]);

    useEffect(() => {
        const chatRef = doc(db, 'chats', chatId);
        const unsubscribe = onSnapshot(chatRef, (doc) => {
            const data = doc.data();
            if (data?.typing && data.typing.userId !== user.uid && data.typing.isTyping) {
                setOtherUserIsTyping(true);
            } else {
                setOtherUserIsTyping(false);
            }
        });
        return () => unsubscribe();
    }, [chatId, user.uid]);
    
    const handleTyping = (isTyping) => {
        const chatRef = doc(db, 'chats', chatId);
        updateDoc(chatRef, {
            typing: {
                isTyping: isTyping,
                userId: user.uid,
            }
        });
    }

    const onSend = useCallback(async () => {
        const text = inputText.trim();
        if (text.length === 0) {
            return;
        }

        setInputText(''); 
        handleTyping(false); 


        const messagesRef = collection(db, `chats/${chatId}/messages`);
        await addDoc(messagesRef, {
            text,
            createdAt: serverTimestamp(),
            userId: user.uid,
        });

        const chatRef = doc(db, 'chats', chatId);
        await updateDoc(chatRef, {
            lastMessage: {
                text,
                timestamp: serverTimestamp(),
                sentBy: user.uid,
            },
        });
    }, [chatId, inputText, user]);

     const handleInputChange = (text) => {
        setInputText(text);

        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        handleTyping(true);

        typingTimeoutRef.current = setTimeout(() => {
            handleTyping(false);
        }, 3000);
    };

    return (
        <SafeAreaView style={styles.container}>
            <KeyboardAvoidingView 
                style={styles.container} 
                behavior={Platform.OS === "ios" ? "padding" : "height"}
                keyboardVerticalOffset={Platform.OS === "ios" ? 60 : 0}
            >
                <FlatList
                    ref={flatListRef}
                    style={styles.messageList}
                    data={messages}
                    renderItem={({ item }) => <MessageBubble message={item} isMyMessage={item.userId === user.uid} />}
                    keyExtractor={item => item.id}
                    inverted
                />
                
                {otherUserIsTyping && <TypingIndicator />}

                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.textInput}
                        value={inputText}
                        onChangeText={handleInputChange}
                        placeholder="Digite sua mensagem..."
                        placeholderTextColor={COLORS.grey}
                    />
                    <TouchableOpacity style={styles.sendButton} onPress={onSend}>
                        <FontAwesome5 name="paper-plane" size={22} color={COLORS.white} solid />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.white },
    messageList: { flex: 1, paddingHorizontal: 10, backgroundColor: COLORS.background },
    inputContainer: {
        flexDirection: 'row',
        padding: 20,
        backgroundColor: COLORS.white,
        borderTopWidth: 1,
        borderTopColor: COLORS.grey,
        alignItems: 'center',
    },
    textInput: {
        flex: 1,
        minHeight: 40,
        backgroundColor: COLORS.background,
        borderRadius: 20,
        paddingHorizontal: 15,
        fontSize: 16,
    },
    sendButton: {
        backgroundColor: COLORS.accent,
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 10,
    },
    messageRow: {
        marginVertical: 5,
    },
    myMessageRow: {
        justifyContent: 'flex-end',
        flexDirection: 'row',
    },
    theirMessageRow: {
        justifyContent: 'flex-start',
        flexDirection: 'row',
    },
    messageBubble: {
        paddingVertical: 10,
        paddingHorizontal: 15,
        borderRadius: 20,
        maxWidth: '75%',
    },
    myMessageBubble: {
        backgroundColor: COLORS.accent,
    },
    theirMessageBubble: {
        backgroundColor: COLORS.white,
        borderWidth: 1,
        borderColor: COLORS.grey,
    },
    myMessageText: {
        color: COLORS.white,
        fontSize: 16,
    },
    theirMessageText: {
        color: COLORS.textSecondary,
        fontSize: 16,
    },
    timestampMy: { fontSize: 10, color: 'rgba(255, 255, 255, 0.7)', alignSelf: 'flex-end', marginTop: 4 },
    timestampTheir: { fontSize: 10, color: COLORS.grey, alignSelf: 'flex-end', marginTop: 4 },
    typingContainer: { paddingHorizontal: 15, paddingVertical: 5 },
    typingText: { fontStyle: 'italic', color: COLORS.grey },
});

export default ChatRoomScreen;