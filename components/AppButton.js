import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { COLORS } from '../constants/colors';

const AppButton = ({ onPress, title, loading }) => (
  <TouchableOpacity
    style={styles.button}
    onPress={onPress}
    disabled={loading}
  >
    {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{title}</Text>}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  button: {
    backgroundColor: COLORS.accent,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: 'bold',
  },
});

export default AppButton;