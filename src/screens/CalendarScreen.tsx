import React, { useState, useMemo, useEffect } from 'react';
import { StyleSheet, View, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { Text, IconButton, Button, Card, Divider, Portal, Dialog } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import { useCalendarData, FlatEvent } from '../hooks/useCalendarData';
import { parseHinduDate } from '../utils/dateParser';
import LoadingIndicator from '../components/LoadingIndicator';
import ErrorState from '../components/ErrorState';
import VerticalYearPicker from '../components/VerticalYearPicker';

const { width } = Dimensions.get('window');

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default function CalendarScreen({ navigation }: any) {
  const { theme } = useTheme();
  const {
    currentYear,
    lastValidYear,
    loading,
    error,
    eventsByDate,
    changeYear,
    refreshData,
  } = useCalendarData();

  // Internal calendar navigation states
  const [currentMonth, setCurrentMonth] = useState(() => new Date().getMonth());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  });

  const [yearDialogVisible, setYearDialogVisible] = useState(false);
  const [tempYear, setTempYear] = useState(currentYear);

  // Sync internal selected year with global context year
  useEffect(() => {
    setTempYear(currentYear);
    // If context year changes, make sure our selected date reflects the same year
    const d = new Date(selectedDateStr);
    if (d.getFullYear() !== currentYear) {
      setSelectedDateStr(`${currentYear}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    }
  }, [currentYear]);

  // Navigate month
  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      changeYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      changeYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  // Generate calendar grid items
  const calendarCells = useMemo(() => {
    const cells = [];
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();

    // Fill preceding empty cells
    for (let i = 0; i < firstDayIndex; i++) {
      cells.push({ day: 0, key: `empty-${i}` });
    }

    // Fill month days
    for (let day = 1; day <= totalDays; day++) {
      const mm = String(currentMonth + 1).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      const isoDate = `${currentYear}-${mm}-${dd}`;
      const dayEvents = eventsByDate[isoDate] || [];
      
      const hasFestival = dayEvents.some(e => 
        e.type.toLowerCase().includes('festival') || 
        !e.type.toLowerCase().includes('holiday')
      );
      const hasHoliday = dayEvents.some(e => e.type.toLowerCase().includes('holiday'));

      cells.push({
        day,
        isoDate,
        hasFestival,
        hasHoliday,
        events: dayEvents,
        key: `day-${day}`
      });
    }

    return cells;
  }, [currentYear, currentMonth, eventsByDate]);

  if (loading) {
    return <LoadingIndicator message="Loading Calendar Grid..." />;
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

  // Selected Day Details
  const selectedDayEvents = eventsByDate[selectedDateStr] || [];
  
  // Format selected day for readable text
  const getReadableSelectedDate = () => {
    const d = new Date(selectedDateStr);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  };

  const todayIso = (() => {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  })();

  const handleDayPress = (cell: any) => {
    if (cell.day > 0) {
      setSelectedDateStr(cell.isoDate);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Calendar Header Control Row */}
      <View style={[styles.controlHeader, { backgroundColor: theme.colors.surface }]}>
        <IconButton icon="chevron-left" onPress={prevMonth} size={28} />
        
        <TouchableOpacity 
          onPress={() => {
            setTempYear(currentYear);
            setYearDialogVisible(true);
          }} 
          style={styles.monthYearHeaderButton}
        >
          <Text variant="titleLarge" style={styles.monthNameText}>
            {MONTHS[currentMonth]} {currentYear}
          </Text>
          <MaterialCommunityIcons name="chevron-down" size={20} color={theme.colors.primary} style={{ marginLeft: 4 }} />
        </TouchableOpacity>

        <IconButton icon="chevron-right" onPress={nextMonth} size={28} />
      </View>

      {/* Days Grid Card (Unified) */}
      <View style={[styles.gridContainer, { backgroundColor: theme.colors.surface }]}>
        {/* Weekday Names Header inside the card */}
        <View style={styles.weekdaysRow}>
          {WEEKDAYS.map((day, idx) => (
            <Text
              key={day}
              style={[
                styles.weekdayText,
                { color: idx === 0 ? theme.colors.error : theme.colors.onSurfaceVariant }
              ]}
              variant="labelMedium"
            >
              {day}
            </Text>
          ))}
        </View>

        {/* Days Grid */}
        <View style={styles.grid}>
          {calendarCells.map((cell) => {
            const isSelected = cell.isoDate === selectedDateStr;
            const isToday = cell.isoDate === todayIso;
            
            // Build dynamic cell background colors
            let dynamicCellBg = undefined;
            if (isSelected) {
              dynamicCellBg = theme.colors.primary; // Saffron active
            } else if (cell.hasFestival) {
              dynamicCellBg = 'rgba(230, 81, 0, 0.08)'; // Soft gold overlay
            } else if (cell.hasHoliday) {
              dynamicCellBg = 'rgba(198, 40, 40, 0.04)'; // Soft red overlay
            }

            return (
              <TouchableOpacity
                key={cell.key}
                disabled={cell.day === 0}
                style={[
                  styles.dayCell,
                  cell.day === 0 && styles.emptyCell,
                  dynamicCellBg ? { backgroundColor: dynamicCellBg } : undefined,
                  isToday && !isSelected && { borderWidth: 2, borderColor: theme.colors.primary },
                  isSelected && styles.selectedCell,
                ]}
                onPress={() => handleDayPress(cell)}
              >
                {cell.day > 0 && (
                  <View style={styles.dayCellContent}>
                    <Text
                      style={[
                        styles.dayNumber,
                        isSelected && { color: theme.colors.onPrimary, fontWeight: '800' },
                        !isSelected && isToday && { color: theme.colors.primary, fontWeight: 'bold' },
                        !isSelected && cell.hasFestival && { color: theme.colors.primary, fontWeight: '700' },
                        !isSelected && cell.hasHoliday && { color: theme.colors.error, fontWeight: '700' },
                      ]}
                      variant="bodyMedium"
                    >
                      {cell.day}
                    </Text>
                    
                    {/* Event Indicators */}
                    <View style={styles.dotsRow}>
                      {cell.hasFestival && (
                        <MaterialCommunityIcons 
                          name="star" 
                          size={10} 
                          color={isSelected ? theme.colors.onPrimary : theme.colors.secondary} 
                        />
                      )}
                      {cell.hasHoliday && !cell.hasFestival && (
                        <View style={[styles.dot, { backgroundColor: isSelected ? theme.colors.onPrimary : theme.colors.error }]} />
                      )}
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Bottom Events Preview List */}
      <View style={[styles.bottomPanel, { borderTopColor: theme.colors.outlineVariant }]}>
        <Text variant="titleSmall" style={styles.selectedDateText}>
          {getReadableSelectedDate()}
        </Text>

        <ScrollView contentContainerStyle={styles.eventsScroll}>
          {selectedDayEvents.length > 0 ? (
            selectedDayEvents.map((evt) => {
              const hinduDetails = parseHinduDate(evt.extras, evt.event);
              return (
                <Card
                  key={evt.id}
                  style={[styles.eventCard, { backgroundColor: theme.colors.surface }]}
                  onPress={() => navigation.navigate('DateDetails', { dateKey: evt.dateKey })}
                >
                  <Card.Content style={styles.eventCardContent}>
                    <MaterialCommunityIcons
                      name={evt.type.toLowerCase().includes('holiday') ? 'alert-decagram' : 'party-popper'}
                      size={24}
                      color={evt.type.toLowerCase().includes('holiday') ? theme.colors.error : theme.colors.secondary}
                    />
                    <View style={styles.eventInfo}>
                      <Text variant="titleMedium" style={{ fontWeight: 'bold' }}>{evt.event}</Text>
                      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                        {evt.type} • {hinduDetails.isHinduDate ? `${hinduDetails.masa} Masa` : 'Panchang N/A'}
                      </Text>
                    </View>
                    <IconButton icon="chevron-right" iconColor={theme.colors.outline} />
                  </Card.Content>
                </Card>
              );
            })
          ) : (
            <View style={styles.noEvents}>
              <MaterialCommunityIcons name="calendar-blank" size={48} color={theme.colors.outline} style={{ opacity: 0.5 }} />
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 8, fontStyle: 'italic' }}>
                No events or holidays listed for this date.
              </Text>
              <Button 
                mode="text" 
                onPress={() => navigation.navigate('DateDetails', { dateKey: `${MONTHS[currentMonth]} ${selectedDateStr.split('-')[2]}, ${currentYear}, ${new Date(selectedDateStr).toLocaleDateString('en-US', { weekday: 'long' })}` })}
                style={{ marginTop: 8 }}
                textColor={theme.colors.primary}
              >
                View General Day Info
              </Button>
            </View>
          )}
        </ScrollView>
      </View>

      {/* Year Selector Dialog Pop-up */}
      <Portal>
        <Dialog
          visible={yearDialogVisible}
          onDismiss={() => {
            setTempYear(currentYear);
            setYearDialogVisible(false);
          }}
          style={{ backgroundColor: theme.colors.elevation.level3, borderRadius: 28 }}
        >
          <Dialog.Title style={{ textAlign: 'center', fontWeight: 'bold' }}>
            Select Year
          </Dialog.Title>
          <Dialog.Content style={{ alignItems: 'center', paddingVertical: 16 }}>
            <VerticalYearPicker
              currentYear={tempYear}
              changeYear={setTempYear}
              theme={theme}
            />
          </Dialog.Content>
          <Dialog.Actions style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
            <Button 
              onPress={() => {
                setTempYear(currentYear);
                setYearDialogVisible(false);
              }}
            >
              Cancel
            </Button>
            <Button
              onPress={() => {
                changeYear(tempYear);
                setYearDialogVisible(false);
              }}
              textColor={theme.colors.primary}
              labelStyle={{ fontWeight: 'bold' }}
            >
              Select
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  controlHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  monthNameText: {
    fontWeight: '800',
    fontSize: 18,
  },
  monthYearHeaderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(255,153,51,0.05)',
  },
  weekdaysRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
    paddingHorizontal: 8,
  },
  weekdayText: {
    width: (width - 48) / 7,
    textAlign: 'center',
    fontWeight: '700',
  },
  gridContainer: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 24,
    paddingBottom: 12,
    paddingTop: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    paddingHorizontal: 8,
    marginTop: 4,
  },
  dayCell: {
    width: (width - 48) / 7,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 24, // perfectly circular background!
    marginVertical: 4,
  },
  emptyCell: {
    opacity: 0,
  },
  todayCell: {
    borderWidth: 2,
  },
  selectedCell: {
    elevation: 2,
    shadowColor: '#FF9933',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
  },
  dayCellContent: {
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
    width: '100%',
  },
  dayNumber: {
    fontWeight: '600',
  },
  dotsRow: {
    flexDirection: 'row',
    position: 'absolute',
    bottom: 4,
    gap: 3,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  bottomPanel: {
    flex: 1,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  selectedDateText: {
    fontWeight: '800',
    marginBottom: 12,
    fontSize: 15,
  },
  eventsScroll: {
    paddingBottom: 24,
  },
  eventCard: {
    marginBottom: 8,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  eventCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  eventInfo: {
    flex: 1,
    marginLeft: 12,
  },
  noEvents: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
