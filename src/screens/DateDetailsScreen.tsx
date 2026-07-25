import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView } from 'react-native';
import { Card, Text, Button, Divider, Avatar } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { useTheme } from '../hooks/useTheme';
import { useCalendarData, FlatEvent } from '../hooks/useCalendarData';
import { parseHinduDate, getWeekdayName, formatGregorianDate, parseJsonDateKey } from '../utils/dateParser';
import { getReminders, Reminder } from '../services/storage';
import ReminderBottomSheet from '../components/ReminderBottomSheet';

export default function DateDetailsScreen({ route, navigation }: any) {
  const { theme } = useTheme();
  const isFocused = useIsFocused();
  const { dateKey } = route.params; // Date key string (e.g. "January 14, 2026, Wednesday")
  const { flatEvents } = useCalendarData();

  // Find the event for this date
  const dayEvents = flatEvents.filter(e => e.dateKey === dateKey);
  const weekday = getWeekdayName(dateKey);
  const displayGregorian = formatGregorianDate(dateKey);

  // States
  const [reminderSheetVisible, setReminderSheetVisible] = useState(false);
  const [activeReminders, setActiveReminders] = useState<Reminder[]>([]);
  const [customReminderMode, setCustomReminderMode] = useState(false);

  const isoDate = parseJsonDateKey(dateKey);
  const customReminder = activeReminders.find(
    r => r.festivalName === 'Custom Reminder' && r.isoDate === isoDate
  );
  const isCustomReminderSet = !!customReminder;

  useEffect(() => {
    if (isFocused) {
      loadReminders();
    }
  }, [isFocused]);

  const loadReminders = async () => {
    try {
      const list = await getReminders();
      setActiveReminders(list.filter(r => r.isEnabled));
    } catch (e) {
      console.error(e);
    }
  };

  // Determine if it's a festival or a holiday
  const primaryEvent = dayEvents.length > 0 ? dayEvents[0] : null;
  const isHoliday = primaryEvent?.type.toLowerCase().includes('holiday');
  const isFestival = primaryEvent && !isHoliday;

  const hinduInfo = primaryEvent 
    ? parseHinduDate(primaryEvent.extras, primaryEvent.event)
    : { isHinduDate: false };

  const isReminderSet = primaryEvent && activeReminders.some(
    r => r.festivalName === primaryEvent.event && r.isoDate === primaryEvent.isoDate
  );

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Date Header Card */}
      <Card style={[styles.headerCard, { backgroundColor: theme.colors.primaryContainer }]}>
        <Card.Content style={styles.headerContent}>
          <Avatar.Icon 
            size={56} 
            icon="calendar" 
            style={{ backgroundColor: theme.colors.primary }}
            color={theme.colors.onPrimary} 
          />
          <View style={styles.headerText}>
            <Text variant="headlineSmall" style={[styles.gregorianTitle, { color: theme.colors.onPrimaryContainer }]}>
              {displayGregorian.split(',')[0]}
            </Text>
            <Text variant="bodyLarge" style={{ color: theme.colors.onPrimaryContainer, opacity: 0.8 }}>
              {weekday}, {displayGregorian.split(',')[1]?.trim() || ''}
            </Text>
          </View>
        </Card.Content>
      </Card>

      {/* Hindu Calendar Panchang details */}
      <Card style={[styles.detailsCard, { backgroundColor: theme.colors.surface }]}>
        <Card.Content>
          <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.primary }]}>
            Hindu Panchang Details
          </Text>
          
          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="moon-waxing-crescent" size={24} color={theme.colors.primary} />
            <View style={styles.rowText}>
              <Text variant="labelSmall" style={{ color: theme.colors.outline }}>Masa (Hindu Month)</Text>
              <Text variant="bodyLarge" style={styles.valueText}>
                {hinduInfo.isHinduDate && hinduInfo.masa ? hinduInfo.masa : 'N/A (Standard Day)'}
              </Text>
            </View>
          </View>

          <Divider style={styles.divider} />

          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="brightness-5" size={24} color={theme.colors.primary} />
            <View style={styles.rowText}>
              <Text variant="labelSmall" style={{ color: theme.colors.outline }}>Paksha (Fortnight)</Text>
              <Text variant="bodyLarge" style={styles.valueText}>
                {hinduInfo.isHinduDate && hinduInfo.paksha ? `${hinduInfo.paksha} Paksha` : 'N/A (Standard Day)'}
              </Text>
            </View>
          </View>

          <Divider style={styles.divider} />

          <View style={styles.detailRow}>
            <MaterialCommunityIcons name="ray-vertex" size={24} color={theme.colors.primary} />
            <View style={styles.rowText}>
              <Text variant="labelSmall" style={{ color: theme.colors.outline }}>Tithi (Lunar Day)</Text>
              <Text variant="bodyLarge" style={styles.valueText}>
                {hinduInfo.isHinduDate && hinduInfo.tithi ? hinduInfo.tithi : 'N/A (Standard Day)'}
              </Text>
            </View>
          </View>

          {hinduInfo.isHinduDate && hinduInfo.samvat && (
            <>
              <Divider style={styles.divider} />
              <View style={styles.detailRow}>
                <MaterialCommunityIcons name="calendar-text" size={24} color={theme.colors.primary} />
                <View style={styles.rowText}>
                  <Text variant="labelSmall" style={{ color: theme.colors.outline }}>Samvat Era</Text>
                  <Text variant="bodyLarge" style={styles.valueText}>
                    {hinduInfo.samvat}
                  </Text>
                </View>
              </View>
            </>
          )}
        </Card.Content>
      </Card>

      {/* Events / Festivals / Holiday Card */}
      <Card style={[styles.detailsCard, { backgroundColor: theme.colors.surface }]}>
        <Card.Content>
          <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.primary }]}>
            Events & Holidays
          </Text>

          {dayEvents.length > 0 ? (
            dayEvents.map((evt, index) => (
              <View key={evt.id}>
                {index > 0 && <Divider style={styles.divider} />}
                <View style={styles.eventItem}>
                  <View style={styles.eventHeader}>
                    <MaterialCommunityIcons
                      name={evt.type.toLowerCase().includes('holiday') ? 'alert-decagram' : 'party-popper'}
                      size={28}
                      color={evt.type.toLowerCase().includes('holiday') ? theme.colors.error : theme.colors.secondary}
                    />
                    <View style={styles.eventMeta}>
                      <Text variant="titleLarge" style={styles.eventNameText}>{evt.event}</Text>
                      <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>{evt.type}</Text>
                    </View>
                  </View>

                  <View style={[styles.notesContainer, { backgroundColor: theme.colors.background }]}>
                    <Text variant="labelSmall" style={{ color: theme.colors.outline }}>Notes / Significance</Text>
                    <Text variant="bodyMedium" style={styles.notesText}>
                      {evt.extras || 'No additional details listed.'}
                    </Text>
                  </View>

                  {/* Reminder action */}
                  {!evt.type.toLowerCase().includes('holiday') && (
                    <Button
                      mode={isReminderSet ? 'contained-tonal' : 'contained'}
                      onPress={() => {
                        setCustomReminderMode(false);
                        setReminderSheetVisible(true);
                      }}
                      style={styles.reminderBtn}
                      icon={isReminderSet ? 'bell-ring' : 'bell'}
                      buttonColor={isReminderSet ? undefined : theme.colors.primary}
                      textColor={isReminderSet ? theme.colors.primary : theme.colors.onPrimary}
                    >
                      {isReminderSet ? 'Manage Reminder' : 'Notify Me'}
                    </Button>
                  )}
                </View>
              </View>
            ))
          ) : (
            <View style={styles.noEventsContainer}>
              <MaterialCommunityIcons name="calendar-blank-outline" size={48} color={theme.colors.outline} style={{ opacity: 0.5 }} />
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 12, textAlign: 'center' }}>
                There are no major festivals or government holidays listed for this date.
              </Text>
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Custom Personal Reminder Card */}
      <Card style={[styles.detailsCard, { backgroundColor: theme.colors.surface }]}>
        <Card.Content>
          <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.primary }]}>
            Personal Reminder
          </Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
            Schedule a personal alarm or custom text notification for this date.
          </Text>
          <Button
            mode={isCustomReminderSet ? 'contained-tonal' : 'contained'}
            onPress={() => {
              setCustomReminderMode(true);
              setReminderSheetVisible(true);
            }}
            icon={isCustomReminderSet ? 'bell-ring' : 'bell-plus'}
            buttonColor={isCustomReminderSet ? undefined : theme.colors.primary}
            textColor={isCustomReminderSet ? theme.colors.primary : theme.colors.onPrimary}
            style={styles.reminderBtn}
          >
            {isCustomReminderSet ? 'Manage Custom Alarm' : 'Set Custom Alarm'}
          </Button>
        </Card.Content>
      </Card>

      {/* Reminder Bottom Sheet */}
      {reminderSheetVisible && (
        <ReminderBottomSheet
          visible={reminderSheetVisible}
          onDismiss={() => {
            setReminderSheetVisible(false);
            setCustomReminderMode(false);
          }}
          festivalName={customReminderMode ? 'Custom Reminder' : (primaryEvent?.event || 'Custom Reminder')}
          dateStr={dateKey}
          isoDate={isoDate}
          onSaved={loadReminders}
        />
      )}
      
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerCard: {
    margin: 16,
    borderRadius: 24,
    elevation: 3,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  headerText: {
    marginLeft: 16,
    flex: 1,
  },
  gregorianTitle: {
    fontWeight: '800',
  },
  detailsCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 20,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  sectionTitle: {
    fontWeight: '800',
    marginBottom: 16,
    letterSpacing: 0.5,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  rowText: {
    marginLeft: 16,
    flex: 1,
  },
  valueText: {
    fontWeight: '700',
    marginTop: 2,
  },
  divider: {
    marginVertical: 12,
    opacity: 0.3,
  },
  eventItem: {
    paddingVertical: 8,
  },
  eventHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  eventMeta: {
    marginLeft: 16,
    flex: 1,
  },
  eventNameText: {
    fontWeight: '800',
  },
  notesContainer: {
    marginTop: 16,
    padding: 12,
    borderRadius: 12,
  },
  notesText: {
    marginTop: 4,
    lineHeight: 20,
  },
  reminderBtn: {
    marginTop: 20,
    borderRadius: 20,
  },
  noEventsContainer: {
    paddingVertical: 24,
    alignItems: 'center',
  },
});
