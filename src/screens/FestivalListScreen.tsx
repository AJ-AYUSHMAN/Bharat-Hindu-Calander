import React, { useState, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View, FlatList, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { Text, Card, IconButton, Searchbar, Chip } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { useTheme } from '../hooks/useTheme';
import { useCalendarData, FlatEvent } from '../hooks/useCalendarData';
import { parseHinduDate } from '../utils/dateParser';
import { getReminders, Reminder } from '../services/storage';
import ReminderBottomSheet from '../components/ReminderBottomSheet';
import LoadingIndicator from '../components/LoadingIndicator';
import ErrorState from '../components/ErrorState';

export default function FestivalListScreen({ navigation, route }: any) {
  const { theme } = useTheme();
  const isFocused = useIsFocused();
  const {
    currentYear,
    loading,
    error,
    festivals,
    refreshData,
  } = useCalendarData();

  // Search and Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [activeReminders, setActiveReminders] = useState<Reminder[]>([]);
  const [selectedMonthFilter, setSelectedMonthFilter] = useState<string | null>(null);

  // Bottom Sheet States
  const [bottomSheetVisible, setBottomSheetVisible] = useState(false);
  const [selectedFestival, setSelectedFestival] = useState<{
    name: string;
    dateStr: string;
    isoDate: string;
  } | null>(null);

  // Search input ref
  const searchInputRef = useRef<any>(null);

  // Load reminders when screen becomes active
  useEffect(() => {
    if (isFocused) {
      loadReminders();
    }
  }, [isFocused]);

  // Handle auto-focus from parameter
  useEffect(() => {
    if (isFocused && route.params?.focusSearch) {
      // Small timeout to ensure component is fully mounted
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
      // Clear parameter to avoid focusing repeatedly
      navigation.setParams({ focusSearch: undefined });
    }
  }, [isFocused, route.params]);

  const loadReminders = async () => {
    try {
      const list = await getReminders();
      // Keep only enabled ones
      setActiveReminders(list.filter(r => r.isEnabled));
    } catch (e) {
      console.error('Failed to load active reminders:', e);
    }
  };

  const months = useMemo(() => {
    return [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
  }, []);

  const handleReminderPress = (item: FlatEvent) => {
    setSelectedFestival({
      name: item.event,
      dateStr: item.dateKey,
      isoDate: item.isoDate,
    });
    setBottomSheetVisible(true);
  };

  // Filtered festivals list
  const filteredFestivals = useMemo(() => {
    return festivals.filter(item => {
      // 1. Text Search Filter (name, dateKey, type, extras)
      const query = searchQuery.toLowerCase().trim();
      const matchesQuery = !query || 
        item.event.toLowerCase().includes(query) ||
        item.dateKey.toLowerCase().includes(query) ||
        item.type.toLowerCase().includes(query) ||
        item.extras.toLowerCase().includes(query);

      // 2. Month Chip Filter
      let matchesMonth = true;
      if (selectedMonthFilter) {
        matchesMonth = item.dateKey.toLowerCase().includes(selectedMonthFilter.toLowerCase());
      }

      return matchesQuery && matchesMonth;
    });
  }, [festivals, searchQuery, selectedMonthFilter]);

  const renderFestivalItem = ({ item }: { item: FlatEvent }) => {
    const isReminderSet = activeReminders.some(r => r.festivalName === item.event && r.isoDate === item.isoDate);
    const hinduInfo = parseHinduDate(item.extras, item.event);
    
    // Extract short month & day for badge display
    const date = new Date(item.isoDate);
    const day = date.getDate();
    const monthName = months[date.getMonth()].substring(0, 3);

    return (
      <Card
        style={[styles.itemCard, { backgroundColor: theme.colors.surface }]}
        onPress={() => navigation.navigate('DateDetails', { dateKey: item.dateKey })}
      >
        <Card.Content style={styles.cardContent}>
          {/* Saffron Date Badge */}
          <View style={[styles.dateBadge, { backgroundColor: theme.colors.primaryContainer }]}>
            <Text variant="titleMedium" style={{ color: theme.colors.primary, fontWeight: 'bold' }}>
              {day}
            </Text>
            <Text variant="labelSmall" style={{ color: theme.colors.primary, fontSize: 10, textTransform: 'uppercase' }}>
              {monthName}
            </Text>
          </View>

          {/* Festival Details */}
          <View style={styles.textContainer}>
            <Text variant="titleMedium" style={styles.festivalName}>
              {item.event}
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {hinduInfo.isHinduDate 
                ? `${hinduInfo.masa} Masa • ${hinduInfo.paksha} ${hinduInfo.tithi || ''}`
                : item.weekday}
            </Text>
          </View>

          {/* Alarm Bell Trigger */}
          <IconButton
            icon={isReminderSet ? 'bell-ring' : 'bell-outline'}
            iconColor={isReminderSet ? theme.colors.primary : theme.colors.outline}
            size={24}
            onPress={() => handleReminderPress(item)}
            style={styles.bellButton}
          />
        </Card.Content>
      </Card>
    );
  };

  if (loading) {
    return <LoadingIndicator message="Loading Festival Directory..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={refreshData} />;
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Search Input Bar */}
      <View style={[styles.searchContainer, { backgroundColor: theme.colors.surface }]}>
        <Searchbar
          ref={searchInputRef}
          placeholder="Search by festival, month, holiday..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchBar}
          iconColor={theme.colors.primary}
          placeholderTextColor={theme.colors.outline}
        />
      </View>

      {/* Month Filter Slider */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
          <Chip
            selected={selectedMonthFilter === null}
            onPress={() => setSelectedMonthFilter(null)}
            style={[styles.chip, selectedMonthFilter === null && { backgroundColor: theme.colors.primary }]}
            selectedColor={theme.colors.onPrimary}
            showSelectedOverlay
          >
            All Months
          </Chip>
          {months.map(m => (
            <Chip
              key={m}
              selected={selectedMonthFilter === m}
              onPress={() => setSelectedMonthFilter(m)}
              style={[styles.chip, selectedMonthFilter === m && { backgroundColor: theme.colors.primary }]}
              selectedColor={selectedMonthFilter === m ? theme.colors.onPrimary : undefined}
              showSelectedOverlay
            >
              {m}
            </Chip>
          ))}
        </ScrollView>
      </View>

      {/* Festivals List */}
      <FlatList
        data={filteredFestivals}
        renderItem={renderFestivalItem}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="magnify-close" size={48} color={theme.colors.outline} style={{ opacity: 0.5 }} />
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant, marginTop: 12, fontWeight: '600' }}>
              No festivals matched your search
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.outline, marginTop: 4, textAlign: 'center' }}>
              Try adjusting your query or switching month filters.
            </Text>
          </View>
        }
      />

      {/* Active Bottom Sheet */}
      {selectedFestival && (
        <ReminderBottomSheet
          visible={bottomSheetVisible}
          onDismiss={() => {
            setBottomSheetVisible(false);
            setSelectedFestival(null);
          }}
          festivalName={selectedFestival.name}
          dateStr={selectedFestival.dateStr}
          isoDate={selectedFestival.isoDate}
          onSaved={loadReminders}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    padding: 12,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  searchBar: {
    elevation: 0,
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderRadius: 12,
  },
  filterContainer: {
    paddingVertical: 8,
  },
  chipScroll: {
    paddingHorizontal: 12,
    gap: 8,
    alignItems: 'center',
    height: 40,
  },
  chip: {
    borderRadius: 20,
    height: 36,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  itemCard: {
    marginBottom: 8,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  dateBadge: {
    width: 46,
    height: 46,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
    marginLeft: 16,
  },
  festivalName: {
    fontWeight: '700',
    fontSize: 15,
  },
  bellButton: {
    margin: 0,
  },
  emptyState: {
    padding: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
