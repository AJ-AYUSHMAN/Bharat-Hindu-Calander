import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Animated, Text, Dimensions } from 'react-native';
import { useTheme } from '../hooks/useTheme';

const { width } = Dimensions.get('window');

interface SplashProps {
  onAnimationEnd: () => void;
}

export default function Splash({ onAnimationEnd }: SplashProps) {
  const { theme } = useTheme();
  
  // Animated values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const logoSpin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Run animations in parallel
    Animated.parallel([
      // Fade in
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      // Scale up slightly
      Animated.timing(scaleAnim, {
        toValue: 1.0,
        duration: 1200,
        useNativeDriver: true,
      }),
      // Subtle spin
      Animated.timing(logoSpin, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Hold for 1 second, then fade out
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1.1,
            duration: 800,
            useNativeDriver: true,
          }),
        ]).start(onAnimationEnd);
      }, 1000);
    });
  }, []);

  const spin = logoSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '30deg'],
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Geometric Saffron Mandala Logo */}
        <Animated.View style={[styles.logoContainer, { transform: [{ rotate: spin }] }]}>
          <View style={[styles.mandalaOuter, { borderColor: theme.colors.primary }]}>
            <View style={[styles.mandalaInner, { backgroundColor: theme.colors.primary }]}>
              {/* Center Diya icon representation */}
              <View style={styles.diyaBase} />
              <View style={styles.diyaFlame} />
            </View>
          </View>
        </Animated.View>

        {/* Title */}
        <Text style={[styles.title, { color: theme.colors.primary }]}>
          Bharat Calendar
        </Text>
        
        {/* Subtitle */}
        <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
          Hindu Panchang & Reminders
        </Text>
      </Animated.View>

      {/* Decorative footer elements */}
      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: theme.colors.outline }]}>
          Made with ❤️ in Bharat
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    marginBottom: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mandalaOuter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 6,
  },
  mandalaInner: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#FF9933',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  diyaBase: {
    width: 44,
    height: 22,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    backgroundColor: '#FFE082', // Gold base
    position: 'absolute',
    bottom: 25,
  },
  diyaFlame: {
    width: 16,
    height: 28,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    backgroundColor: '#FF3D00', // Saffron flame
    transform: [{ rotate: '-45deg' }],
    position: 'absolute',
    top: 18,
    shadowColor: '#FF3D00',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 10,
    elevation: 8,
  },
  title: {
    fontSize: 32,
    fontFamily: 'System', // Bold clean font
    fontWeight: '800',
    letterSpacing: 1.5,
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: 'System',
    fontWeight: '500',
    marginTop: 8,
    letterSpacing: 0.5,
  },
  footer: {
    position: 'absolute',
    bottom: 40,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 1,
  },
});
