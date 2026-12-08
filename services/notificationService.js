import { useState, useEffect, useRef } from 'react';
import { Text, View, Button, Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { getAuth } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPushNotificationsAsync() {
  let token;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      alert('Falha ao obter o push token para notificações!');
      return;
    }
    token = (await Notifications.getExpoPushTokenAsync({
        projectId: 'fcc157fd-6177-4e02-8ebb-555e384aeebc',
    })).data;
    console.log("Seu Expo Push Token:", token);
  } else {
    alert('É necessário um dispositivo físico para testar as notificações Push.');
  }

  if (token) {
      const auth = getAuth();
      const user = auth.currentUser;
      if (user) {
          const userDocRef = doc(db, 'users', user.uid);
          await setDoc(userDocRef, { pushToken: token }, { merge: true });
      }
  }

  return token;
}