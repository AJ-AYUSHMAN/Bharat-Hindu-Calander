import React, { useRef, useEffect } from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, Dimensions, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { IconButton } from 'react-native-paper';

interface VerticalYearPickerProps {
  currentYear: number;
  changeYear: (year: number) => void;
  theme: any;
}

const ITEM_HEIGHT = 36;
const YEARS = Array.from({ length: 51 }, (_, i) => 2010 + i); // years 2010 to 2060

export default function VerticalYearPicker({
  currentYear,
  changeYear,
  theme,
}: VerticalYearPickerProps) {
  const scrollViewRef = useRef<ScrollView>(null);
  const selectedIndex = YEARS.indexOf(currentYear);

  useEffect(() => {
    if (selectedIndex !== -1) {
      // Scroll to the active year index
      // Using a short timeout to ensure the scroll container has laid out
      const timer = setTimeout(() => {
        scrollViewRef.current?.scrollTo({
          y: selectedIndex * ITEM_HEIGHT,
          animated: true,
        });
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [currentYear, selectedIndex]);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const yOffset = e.nativeEvent.contentOffset.y;
    const index = Math.round(yOffset / ITEM_HEIGHT);
    if (index >= 0 && index < YEARS.length) {
      const selectedYear = YEARS[index];
      if (selectedYear !== currentYear) {
        changeYear(selectedYear);
      }
    }
  };

  const handleArrowPress = (direction: 'prev' | 'next') => {
    const newIndex = direction === 'prev' ? selectedIndex - 1 : selectedIndex + 1;
    if (newIndex >= 0 && newIndex < YEARS.length) {
      const selectedYear = YEARS[newIndex];
      changeYear(selectedYear);
    }
  };

  return (
    <View style={styles.container}>
      <IconButton
        icon="chevron-left"
        size={20}
        style={styles.arrow}
        iconColor={theme.colors.primary}
        onPress={() => handleArrowPress('prev')}
      />

      <View style={[styles.window, { backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outlineVariant }]}>
        <ScrollView
          ref={scrollViewRef}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_HEIGHT}
          decelerationRate="fast"
          onMomentumScrollEnd={handleScrollEnd}
          contentContainerStyle={styles.scrollContent}
        >
          {YEARS.map((y) => {
            const isSelected = y === currentYear;
            return (
              <View
                key={y}
                style={[
                  styles.item,
                  isSelected && { backgroundColor: theme.colors.primaryContainer },
                ]}
              >
                <Text
                  style={[
                    styles.itemText,
                    {
                      color: isSelected ? theme.colors.primary : theme.colors.onSurfaceVariant,
                      fontWeight: isSelected ? '800' : '600',
                    },
                  ]}
                >
                  {y}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      </View>

      <IconButton
        icon="chevron-right"
        size={20}
        style={styles.arrow}
        iconColor={theme.colors.primary}
        onPress={() => handleArrowPress('next')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  window: {
    width: 80,
    height: ITEM_HEIGHT,
    overflow: 'hidden',
    borderRadius: ITEM_HEIGHT / 2,
    borderWidth: 1,
  },
  scrollContent: {
    paddingVertical: 0,
  },
  item: {
    width: 80,
    height: ITEM_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemText: {
    fontSize: 15,
  },
  arrow: {
    margin: 0,
  },
});
