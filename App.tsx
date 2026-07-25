import React, { useState, useEffect } from 'react';
import { StatusBar } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { ThemeProvider, useTheme } from './src/hooks/useTheme';
import { CalendarDataProvider } from './src/hooks/useCalendarData';
import RootNavigation from './src/navigation/RootNavigation';
import Splash from './src/components/Splash';
import { setupNotificationChannels } from './src/services/notifications';

function AppContent() {
  const { theme, isDarkMode } = useTheme();
  const [splashFinished, setSplashFinished] = useState(false);

  useEffect(() => {
    // Set up Android high priority notification channels on launch
    setupNotificationChannels();
  }, []);

  if (!splashFinished) {
    return <Splash onAnimationEnd={() => setSplashFinished(true)} />;
  }

  // Align React Navigation theme with our custom Material 3 themes
  const navigationTheme = {
    ...DefaultTheme,
    dark: isDarkMode,
    colors: {
      ...DefaultTheme.colors,
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.onSurface,
      border: theme.colors.outlineVariant,
      notification: theme.colors.error,
    },
  };

  return (
    <PaperProvider theme={theme}>
      <NavigationContainer theme={navigationTheme}>
        <StatusBar 
          barStyle={isDarkMode ? 'light-content' : 'dark-content'} 
          backgroundColor={theme.colors.surface}
          translucent={false}
        />
        <RootNavigation />
      </NavigationContainer>
    </PaperProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <CalendarDataProvider>
        <AppContent />
      </CalendarDataProvider>
    </ThemeProvider>
  );
}

