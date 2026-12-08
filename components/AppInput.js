import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { COLORS } from '../constants/colors';

const AppInput = ({ label, ...props }) => (
  <View style={styles.inputContainer}>
    <Text style={styles.inputLabel}>{label}</Text>
    <TextInput
      style={styles.input}
      placeholderTextColor="#A9A9A9"
      {...props}
    />
  </View>
);

const styles = StyleSheet.create({
  inputContainer: { marginBottom: 20, width: '100%' },
  inputLabel: { fontSize: 20, fontWeight: 'bold', color:COLORS.textSecondary, marginBottom: 8 },
  input: {
    backgroundColor: 'white',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 18,
    borderWidth: 1,
    borderColor: COLORS.grey,
  },
});

export default AppInput;