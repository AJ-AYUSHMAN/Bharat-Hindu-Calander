import React, { useState } from 'react';
import { StyleSheet, View, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { Text, Card, Button, Avatar, IconButton, Portal, Dialog, Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import { useCalendarData, FlatEvent } from '../hooks/useCalendarData';
import { parseHinduDate } from '../utils/dateParser';
import LoadingIndicator from '../components/LoadingIndicator';
import ErrorState from '../components/ErrorState';

const { width } = Dimensions.get('window');

export default function HomeScreen({ navigation }: any) {
  const { theme } = useTheme();
  const {
    currentYear,
    lastValidYear,
    loading,
    error,
    festivals,
    eventsByDate,
    changeYear,
    refreshData,
  } = useCalendarData();

  // Dialog state
  const [refreshing, setRefreshing] = useState(false);

  // Helper to format Date into key "July 25, 2026, Saturday"
  const getActiveDateAndKey = () => {
    const today = new Date();
    // Use selected year instead of system year for testing other years
    const activeDate = new Date(currentYear, today.getMonth(), today.getDate());
    
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const weekdays = [
      'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
    ];
    
    const month = months[activeDate.getMonth()];
    const dateNum = activeDate.getDate();
    const weekday = weekdays[activeDate.getDay()];
    
    const dateKey = `${month} ${dateNum}, ${currentYear}, ${weekday}`;
    const isoString = `${currentYear}-${String(activeDate.getMonth() + 1).padStart(2, '0')}-${String(dateNum).padStart(2, '0')}`;
    
    return {
      dateKey,
      isoString,
      displayDate: `${weekday}, ${month} ${dateNum}, ${currentYear}`,
      monthName: month,
      dayNum: dateNum,
    };
  };

  const activeDateInfo = getActiveDateAndKey();
  const todayEvents = eventsByDate[activeDateInfo.isoString] || [];
  
  // Find upcoming 5 festivals
  const upcomingFestivals = festivals
    .filter(f => f.isoDate >= activeDateInfo.isoString)
    .slice(0, 5);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  };

  if (loading && !refreshing) {
    return <LoadingIndicator message="Syncing calendar data..." />;
  }

  if (error) {
    return (
      <ErrorState 
        message={error} 
        onRetry={refreshData} 
        onGoBack={() => changeYear(lastValidYear)}
        goBackText={`Back to Year ${lastValidYear}`}
      />
    );
  }

  // Parse Hindu date details if there is an event today
  const hinduDetails = todayEvents.length > 0
    ? parseHinduDate(todayEvents[0].extras, todayEvents[0].event)
    : null;

  const getSpiritualGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return 'Shubh Prabhat ☀️';
    if (hours < 17) return 'Hari Om 🙏';
    return 'Shubh Sandhya 🪔';
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]} showsVerticalScrollIndicator={false}>
      {/* Header Banner */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.brandName, { color: theme.colors.outline }]}>
          BHARAT HINDU CALENDAR
        </Text>
        <Text variant="headlineSmall" style={[styles.greetingText, { color: theme.colors.primary }]}>
          {getSpiritualGreeting()}
        </Text>
      </View>

      {/* Today's Card */}
      <Card style={[styles.todayCard, { backgroundColor: theme.colors.surface }]} mode="contained">
        <Card.Content style={styles.todayContent}>
          {/* Main Date Display */}
          <View style={styles.todayMainRow}>
            <View style={[styles.dayDisplayBadge, { backgroundColor: theme.colors.primaryContainer }]}>
              <Text style={[styles.dayBadgeNum, { color: theme.colors.primary }]}>
                {activeDateInfo.dayNum}
              </Text>
              <Text style={[styles.dayBadgeMonth, { color: theme.colors.primary }]}>
                {activeDateInfo.monthName.substring(0, 3).toUpperCase()}
              </Text>
            </View>

            <View style={styles.todayDateTextCol}>
              <Text variant="labelSmall" style={[styles.todayLabel, { color: theme.colors.primary }]}>
                TODAY
              </Text>
              <Text variant="titleLarge" style={[styles.todayWeekdayText, { color: theme.colors.onSurface }]}>
                {activeDateInfo.displayDate.split(',')[0]}
              </Text>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                {activeDateInfo.displayDate.split(',').slice(1).join(',').trim()}
              </Text>
            </View>
          </View>

          {/* Panchang Info Block */}
          <View style={[styles.panchangBlock, { backgroundColor: theme.colors.background }]}>
            <View style={styles.panchangRow}>
              <MaterialCommunityIcons name="moon-waxing-crescent" size={20} color={theme.colors.primary} />
              <View style={styles.panchangInfo}>
                <Text variant="labelSmall" style={{ color: theme.colors.outline }}>Tithi & Masa</Text>
                <Text variant="bodyLarge" style={[styles.panchangValue, { color: theme.colors.onSurface }]}>
                  {hinduDetails?.isHinduDate 
                    ? `${hinduDetails.masa} Masa • ${hinduDetails.paksha} ${hinduDetails.tithi}`
                    : 'Panchang details unavailable'}
                </Text>
              </View>
            </View>

            {hinduDetails?.samvat && (
              <View style={[styles.panchangRow, { marginTop: 12 }]}>
                <MaterialCommunityIcons name="calendar-star" size={20} color={theme.colors.primary} />
                <View style={styles.panchangInfo}>
                  <Text variant="labelSmall" style={{ color: theme.colors.outline }}>Samvat Era</Text>
                  <Text variant="bodyMedium" style={[styles.panchangValue, { color: theme.colors.onSurface }]}>
                    {hinduDetails.samvat}
                  </Text>
                </View>
              </View>
            )}
          </View>

          {/* Today's Special Events */}
          {todayEvents.length > 0 ? (
            <View style={styles.eventsBlock}>
              {todayEvents.map((evt, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[styles.todayEventItem, { backgroundColor: theme.colors.primaryContainer }]}
                  onPress={() => navigation.navigate('DateDetails', { dateKey: evt.dateKey })}
                >
                  <MaterialCommunityIcons
                    name={evt.type.toLowerCase().includes('holiday') ? 'alert-decagram' : 'party-popper'}
                    size={22}
                    color={evt.type.toLowerCase().includes('holiday') ? theme.colors.error : theme.colors.primary}
                  />
                  <View style={styles.eventTextCol}>
                    <Text variant="titleMedium" style={[styles.eventNameText, { color: theme.colors.onPrimaryContainer }]}>
                      {evt.event}
                    </Text>
                    <Text variant="bodySmall" style={{ color: theme.colors.primary }}>
                      {evt.type}
                    </Text>
                  </View>
                  <IconButton icon="chevron-right" iconColor={theme.colors.primary} size={20} />
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={styles.noEventsBlock}>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, fontStyle: 'italic', fontSize: 13 }}>
                No major festivals or government holidays today.
              </Text>
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Quick Navigation Buttons (Clean Pills) */}
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: theme.colors.surface }]}
          onPress={() => navigation.navigate('CalendarTab')}
        >
          <View style={[styles.actionIconBg, { backgroundColor: 'rgba(255,153,51,0.08)' }]}>
            <MaterialCommunityIcons name="calendar-month" size={24} color={theme.colors.primary} />
          </View>
          <Text variant="labelMedium" style={styles.actionLabel}>Calendar</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: theme.colors.surface }]}
          onPress={() => navigation.navigate('FestivalsTab')}
        >
          <View style={[styles.actionIconBg, { backgroundColor: 'rgba(255,153,51,0.08)' }]}>
            <MaterialCommunityIcons name="calendar-star" size={24} color={theme.colors.primary} />
          </View>
          <Text variant="labelMedium" style={styles.actionLabel}>Festivals</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: theme.colors.surface }]}
          onPress={() => navigation.navigate('FestivalsTab', { focusSearch: true })}
        >
          <View style={[styles.actionIconBg, { backgroundColor: 'rgba(255,153,51,0.08)' }]}>
            <MaterialCommunityIcons name="magnify" size={24} color={theme.colors.primary} />
          </View>
          <Text variant="labelMedium" style={styles.actionLabel}>Search</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: theme.colors.surface }]}
          onPress={handleRefresh}
        >
          <View style={[styles.actionIconBg, { backgroundColor: 'rgba(255,153,51,0.08)' }]}>
            <MaterialCommunityIcons name="sync" size={24} color={theme.colors.primary} />
          </View>
          <Text variant="labelMedium" style={styles.actionLabel}>Sync</Text>
        </TouchableOpacity>
      </View>

      {/* Upcoming Festivals Section */}
      <View style={styles.upcomingSection}>
        <View style={styles.sectionHeader}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Upcoming Festivals
          </Text>
          <Button 
            mode="text" 
            onPress={() => navigation.navigate('FestivalsTab')}
            labelStyle={{ color: theme.colors.primary, fontWeight: 'bold' }}
          >
            View All
          </Button>
        </View>

        <Card style={[styles.listContainerCard, { backgroundColor: theme.colors.surface }]} mode="contained">
          <Card.Content style={{ paddingVertical: 8, paddingHorizontal: 12 }}>
            {upcomingFestivals.map((fest, idx) => {
              const date = new Date(fest.isoDate);
              const day = date.getDate();
              const monthShort = date.toLocaleDateString('en-US', { month: 'short' });
              const eventHindu = parseHinduDate(fest.extras, fest.event);

              return (
                <View key={fest.id}>
                  {idx > 0 && <Divider style={styles.listDivider} />}
                  <TouchableOpacity
                    style={styles.listItemRow}
                    onPress={() => navigation.navigate('DateDetails', { dateKey: fest.dateKey })}
                  >
                    <View style={[styles.listDateBadge, { borderColor: theme.colors.primary }]}>
                      <Text style={[styles.listDateDay, { color: theme.colors.primary }]}>
                        {day}
                      </Text>
                      <Text style={[styles.listDateMonth, { color: theme.colors.primary }]}>
                        {monthShort}
                      </Text>
                    </View>

                    <View style={styles.listInfoCol}>
                      <Text variant="titleMedium" style={styles.listTitleText}>
                        {fest.event}
                      </Text>
                      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        {eventHindu.isHinduDate 
                          ? `${eventHindu.masa} Masa • ${eventHindu.paksha} ${eventHindu.tithi || ''}`
                          : fest.weekday}
                      </Text>
                    </View>

                    <MaterialCommunityIcons name="chevron-right" size={20} color={theme.colors.outline} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </Card.Content>
        </Card>
      </View>
      
      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.03)',
  },
  brandName: {
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginBottom: 4,
    opacity: 0.6,
  },
  greetingText: {
    fontWeight: '800',
  },
  todayCard: {
    margin: 16,
    borderRadius: 24,
    elevation: 0,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.04)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.02,
    shadowRadius: 12,
  },
  todayContent: {
    padding: 16,
  },
  todayMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  dayDisplayBadge: {
    width: 64,
    height: 64,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayBadgeNum: {
    fontSize: 24,
    fontWeight: '900',
    lineHeight: 28,
  },
  dayBadgeMonth: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: -2,
  },
  todayDateTextCol: {
    marginLeft: 16,
    flex: 1,
  },
  todayLabel: {
    fontWeight: '800',
    letterSpacing: 1.5,
    fontSize: 10,
    marginBottom: 2,
  },
  todayWeekdayText: {
    fontWeight: '800',
  },
  panchangBlock: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  panchangRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  panchangInfo: {
    marginLeft: 12,
    flex: 1,
  },
  panchangValue: {
    fontWeight: '700',
    marginTop: 1,
  },
  eventsBlock: {
    marginTop: 8,
  },
  todayEventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    marginTop: 4,
  },
  eventNameText: {
    fontWeight: '800',
  },
  eventTextCol: {
    flex: 1,
    marginLeft: 12,
  },
  noEventsBlock: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 12,
    marginVertical: 16,
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: (width - 64) / 4,
  },
  actionIconBg: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,153,51,0.05)',
  },
  actionLabel: {
    fontWeight: '700',
    fontSize: 12,
    opacity: 0.8,
  },
  upcomingSection: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontWeight: '800',
    fontSize: 17,
    letterSpacing: 0.2,
  },
  listContainerCard: {
    borderRadius: 20,
    elevation: 0,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  listItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  listDateBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listDateDay: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 18,
  },
  listDateMonth: {
    fontSize: 8,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginTop: -2,
  },
  listInfoCol: {
    flex: 1,
    marginLeft: 16,
  },
  listTitleText: {
    fontWeight: '700',
    fontSize: 15,
  },
  listDivider: {
    opacity: 0.15,
  },
});
