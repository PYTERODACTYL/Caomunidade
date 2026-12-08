import React, { useState } from 'react';
import { View, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import AppHeader from '../components/AppHeader';
import AppInput from '../components/AppInput';
import AppButton from '../components/AppButton';
import { COLORS } from '../constants/colors';

const SignUpScreen = () => {
    const [nome, setNome] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSignUp = async () => {
        if (!nome || !email || !password || !confirmPassword) {
            Alert.alert("Erro", "Por favor, preencha todos os campos.");
            return;
        }
        if (password !== confirmPassword) {
            Alert.alert("Erro", "As senhas não coincidem.");
            return;
        }
        setLoading(true);
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            await setDoc(doc(db, "users", userCredential.user.uid), {
                nome: nome.trim(),
                email: email,
                eh_admin: false,
            });
        } catch (error) {
            if (error.code === 'auth/email-already-in-use') {
                Alert.alert("Erro", "Este e-mail já está em uso.");
            } else {
                Alert.alert("Erro no Cadastro", "Ocorreu um erro ao criar a conta.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.container}
        >
            <AppHeader title="Cãomunidade" />
            <View style={styles.content}>
                <AppInput label="Nome" value={nome} onChangeText={setNome} />
                <AppInput label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
                <AppInput label="Senha" value={password} onChangeText={setPassword} secureTextEntry />
                <AppInput label="Confirmar senha" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
                <AppButton title="Enviar" onPress={handleSignUp} loading={loading} />
            </View>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        padding: 20,
    },
});

export default SignUpScreen;