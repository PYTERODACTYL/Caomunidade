import 'react-native-gesture-handler';
import React, { useState, useEffect } from 'react';
import { registerForPushNotificationsAsync } from './services/notificationService'; 
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebaseConfig';

import WelcomeScreen from './screens/WelcomeScreen';
import LoginScreen from './screens/LoginScreen';
import SignUpScreen from './screens/SignUpScreen';
import HomeScreen from './screens/HomeScreen';
import CaesScreen from './screens/CaesScreen';
import CadastroCaoScreen from './screens/CadastroCaoScreen';
import PerfilCaoScreen from './screens/PerfilCaoScreen';
import AvistamentosScreen from './screens/AvistamentosScreen';
import RegistrarAvistamentoScreen from './screens/RegistrarAvistamentoScreen';
import CameraScreen from './screens/CameraScreen';
import PedidosAjudaScreen from './screens/PedidosAjudaScreen';
import CadastroPedidoAjudaScreen from './screens/CadastroPedidoAjudaScreen';
import PedidoAjudaDetalheScreen from './screens/PedidoAjudaDetalheScreen';
import PrestacaoContasScreen from './screens/PrestacaoContasScreen';
import CadastroPrestacaoContasScreen from './screens/CadastroPrestacaoContasScreen';
import ChatListScreen from './screens/ChatListScreen';
import ChatRoomScreen from './screens/ChatRoomScreen';
import EventosCaoScreen from './screens/EventosCaoScreen';
import CadastroEventoScreen from './screens/CadastroEventoScreen';

const Stack = createStackNavigator();

const App = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (authenticatedUser) => {
      setUser(authenticatedUser);
      setLoading(false);
      
      if (authenticatedUser) {
        registerForPushNotificationsAsync();
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (authenticatedUser) => {
      setUser(authenticatedUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color="#4A2C2A" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <>
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Caes" component={CaesScreen} />
            <Stack.Screen name="CadastroCao" component={CadastroCaoScreen} />
            <Stack.Screen name="PerfilCao" component={PerfilCaoScreen} />
            <Stack.Screen name="Avistamentos" component={AvistamentosScreen} />
            <Stack.Screen name="RegistrarAvistamento" component={RegistrarAvistamentoScreen} />
            <Stack.Screen name="Camera" component={CameraScreen}/>
            <Stack.Screen name="PedidosAjuda" component={PedidosAjudaScreen} />
            <Stack.Screen name="CadastroPedidoAjuda" component={CadastroPedidoAjudaScreen} />
            <Stack.Screen name="PedidoAjudaDetalhe" component={PedidoAjudaDetalheScreen} />
            <Stack.Screen name="PrestacaoContas" component={PrestacaoContasScreen} />
            <Stack.Screen name="CadastroPrestacaoContas" component={CadastroPrestacaoContasScreen} />
            <Stack.Screen name="ChatList" component={ChatListScreen} />
            <Stack.Screen name="ChatRoom" component={ChatRoomScreen} />
            <Stack.Screen name="EventosCao" component={EventosCaoScreen} />
            <Stack.Screen name="CadastroEvento" component={CadastroEventoScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Welcome" component={WelcomeScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="SignUp" component={SignUpScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F0E68C',
  },
});

export default App;