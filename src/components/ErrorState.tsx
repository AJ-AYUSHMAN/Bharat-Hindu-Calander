import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';

interface ErrorStateProps {
  message?: string;
  onRetry: () => void;
  onGoBack?: () => void;
  goBackText?: string;
}

export default function ErrorState({ message, onRetry, onGoBack, goBackText }: ErrorStateProps) {
  const { theme } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <MaterialCommunityIcons 
        name="wifi-off" 
        size={80} 
        color={theme.colors.error} 
        style={styles.icon} 
      />
      <Text style={styles.title} variant="headlineSmall">
        Connection Failed or Year Data Unavailable
      </Text>
      <Text style={[styles.message, { color: theme.colors.onSurfaceVariant }]} variant="bodyMedium">
        {message || "Unable to download calendar data. Please check your internet connection and try again."}
      </Text>
      
      <Button 
        mode="contained" 
        onPress={onRetry} 
        style={styles.button}
        labelStyle={styles.buttonLabel}
        icon="refresh"
      >
        Retry Fetch
      </Button>

      {onGoBack && (
        <Button 
          mode="outlined" 
          onPress={onGoBack} 
          style={[styles.button, { marginTop: 16 }]}
          labelStyle={styles.buttonLabel}
          icon="arrow-left"
        >
          {goBackText || "Go Back"}
        </Button>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  icon: {
    marginBottom: 24,
    opacity: 0.8,
  },
  title: {
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  message: {
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 22,
    maxWidth: 280,
  },
  button: {
    borderRadius: 24,
    paddingHorizontal: 16,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
});
