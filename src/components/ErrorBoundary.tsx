import React from 'react';
import { View } from 'react-native';
import type { ErrorBoundaryProps } from 'expo-router';
import { Text } from './ui/Text';
import { Button } from './ui/Button';

/** Écran d'erreur de secours : les données locales ne sont jamais effacées. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: '#F7F5EF', gap: 12 }}>
      <Text variant="title" center>Un imprévu est survenu</Text>
      <Text tone="secondary" center>Tes données sont en sécurité sur cet appareil. Tu peux réessayer.</Text>
      <Text variant="caption" tone="tertiary" center>{error.message}</Text>
      <Button label="Réessayer" onPress={retry} style={{ marginTop: 12 }} />
    </View>
  );
}
