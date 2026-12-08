import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { signOut } from 'firebase/auth';
import { auth } from '../firebaseConfig';
import AppHeader from '../components/AppHeader';
import {MaterialIcons, FontAwesome5} from '@expo/vector-icons';
import { COLORS } from '../constants/colors';

const HomeScreen = ({navigation}) => {
  const handleLogout = () => signOut(auth);
  const handleFeaturePress = (feature) => {
    if (feature === 'Caes') {
      navigation.navigate('Caes');
    } else if (feature === 'Avistamentos') {
      navigation.navigate('Avistamentos');
    } else if (feature === 'Pedidos de ajuda') {
      navigation.navigate('PedidosAjuda');
    } else if (feature === 'Conversas') {
      navigation.navigate('ChatList');
    }
  }

  return (
    <View style={styles.container}>
      <AppHeader title="Início" ></AppHeader>
      <View style={styles.content}>
        <View style={styles.grid}>
          <TouchableOpacity style={styles.gridButton} onPress={() => handleFeaturePress('Avistamentos')}>
            <FontAwesome5 name="search-location" size={48} color="#4A2C2A" />
            <Text style={styles.gridButtonText}>Avistamentos</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.gridButton} onPress={() => handleFeaturePress('Caes')}>
            <MaterialIcons name="pets" size={48} color="#4A2C2A" />
            <Text style={styles.gridButtonText}>Cães</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.gridButton} onPress={() => handleFeaturePress('Pedidos de ajuda')}>
            <FontAwesome5 name="hands-helping" size={48} color="#4A2C2A" />
            <Text style={styles.gridButtonText}>Pedidos de ajuda</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.gridButton} onPress={() => handleFeaturePress('Conversas')}>
            <MaterialIcons name="forum" size={48} color={COLORS.textSecondary} />
            <Text style={styles.gridButtonText}>Conversas</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <MaterialIcons name="logout" size={48} color="white" />
          <Text style={styles.logoutButtonText}>Sair</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { flex: 1, justifyContent: 'space-between', padding: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around' },
  gridButton: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.grey,
    width: '45%',
    aspectRatio: 1,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    padding: 10,
  },
  gridButtonText: { fontSize: 18, fontWeight: 'bold', color: COLORS.textSecondary, textAlign: 'center' },
  logoutButton: {
    backgroundColor: COLORS.alert,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    alignSelf: 'center',
    width: '80%',
  },
  logoutButtonText: { color: COLORS.textPrimary, fontSize: 20, fontWeight: 'bold' },
});

export default HomeScreen;