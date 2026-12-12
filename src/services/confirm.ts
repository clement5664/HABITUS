import { Alert, Platform } from 'react-native';

/** Confirmation native (iOS/Android) ou navigateur (web). */
export function confirmDialog(title: string, message: string, onOk: () => void, okLabel = 'Confirmer') {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) onOk();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Annuler', style: 'cancel' },
    { text: okLabel, style: 'destructive', onPress: onOk },
  ]);
}
