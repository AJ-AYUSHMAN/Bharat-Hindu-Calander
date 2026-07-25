import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Text } from 'react-native-paper';
import { useTheme } from '../hooks/useTheme';

interface LoadingIndicatorProps {
  message?: string;
}

export default function LoadingIndicator({ message = 'Fetching Calendar Data...' }: LoadingIndicatorProps) {
  const { theme } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ActivityIndicator size="large" color={theme.colors.primary} style={styles.spinner} />
      <Text style={[styles.text, { color: theme.colors.onSurfaceVariant }]} variant="bodyLarge">
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  spinner: {
    marginBottom: 16,
  },
  text: {
    fontWeight: '500',
    letterSpacing: 0.5,
  },
});
