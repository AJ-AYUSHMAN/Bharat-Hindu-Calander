import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ScrollView, Alert } from 'react-native';
import { List, RadioButton, Switch, Card, Button, Text, IconButton, Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { useTheme } from '../hooks/useTheme';
import { useCalendarData } from '../hooks/useCalendarData';
import { getReminders, saveReminder, deleteReminder, clearAllCalendarCache, Reminder, AppTheme } from '../services/storage';
import { requestNotificationPermission, getNotificationPermissionStatus, cancelReminderNotification, scheduleReminderNotification } from '../services/notifications';
import ReminderBottomSheet from '../components/ReminderBottomSheet';

export default function SettingsScreen() {
  const { theme, themePreference, setTheme } = useTheme();
  const { refreshData } = useCalendarData();
  const isFocused = useIsFocused();

  // States
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [cacheClearedText, setCacheClearedText] = useState(false);
  
  // Sheet state
  const [bottomSheetVisible, setBottomSheetVisible] = useState(false);
  const [selectedFestivalForEdit, setSelectedFestivalForEdit] = useState<{
    name: string;
    dateStr: string;
    isoDate: string;
  } | null>(null);

  useEffect(() => {
    if (isFocused) {
      loadSettingsData();
    }
  }, [isFocused]);

  const loadSettingsData = async () => {
    try {
      const list = await getReminders();
      setReminders(list);
      
      const status = await getNotificationPermissionStatus();
      setPermissionGranted(status);
    } catch (e) {
      console.error(e);
    }
  };

  const handleRequestPermission = async () => {
    const granted = await requestNotificationPermission();
    setPermissionGranted(granted);
    if (granted) {
      Alert.alert('Permission Granted', 'You will now receive reminder notifications for saved festivals.');
    } else {
      Alert.alert('Permission Denied', 'Please enable notifications in Android system settings.');
    }
  };

  const handleToggleReminder = async (reminder: Reminder, newValue: boolean) => {
    try {
      let updatedNotificationId = reminder.notificationId;

      if (newValue) {
        // Schedule notification
        const finalScheduleDate = new Date(`${reminder.reminderDate}T${reminder.reminderTime}:00`);
        
        if (finalScheduleDate.getTime() > Date.now()) {
          updatedNotificationId = await scheduleReminderNotification(
            reminder.title,
            reminder.message,
            finalScheduleDate
          );
        } else {
          // Fallback if in the past
          updatedNotificationId = await scheduleReminderNotification(
            reminder.title,
            reminder.message,
            new Date(Date.now() + 5000)
          );
        }
      } else {
        // Cancel notification
        if (reminder.notificationId) {
          await cancelReminderNotification(reminder.notificationId);
          updatedNotificationId = undefined;
        }
      }

      const updatedReminder = {
        ...reminder,
        isEnabled: newValue,
        notificationId: updatedNotificationId,
      };

      const newList = await saveReminder(updatedReminder);
      setReminders(newList);
    } catch (error) {
      console.error('Error toggling reminder:', error);
      Alert.alert('Error', 'Failed to update reminder settings.');
    }
  };

  const handleDeleteReminder = async (reminder: Reminder) => {
    try {
      if (reminder.notificationId) {
        await cancelReminderNotification(reminder.notificationId);
      }
      const newList = await deleteReminder(reminder.id);
      setReminders(newList);
    } catch (e) {
      console.error(e);
    }
  };

  const handleEditReminder = (reminder: Reminder) => {
    setSelectedFestivalForEdit({
      name: reminder.festivalName,
      dateStr: reminder.dateStr,
      isoDate: reminder.isoDate,
    });
    setBottomSheetVisible(true);
  };

  const handleClearCache = async () => {
    Alert.alert(
      'Clear Cache',
      'Are you sure you want to clear the offline calendar cache? The app will need an internet connection to load data again.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Clear', 
          style: 'destructive',
          onPress: async () => {
            await clearAllCalendarCache();
            await refreshData(); // trigger re-fetch of current year
            setCacheClearedText(true);
            setTimeout(() => setCacheClearedText(false), 3000);
            Alert.alert('Cache Cleared', 'Offline calendar data cache has been reset.');
          }
        }
      ]
    );
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* 1. Theme Configuration Panel */}
      <List.Section title="Theme Preferences">
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <RadioButton.Group onValueChange={(value) => setTheme(value as AppTheme)} value={themePreference}>
            <View style={styles.radioRow}>
              <RadioButton.Item label="Light Theme" value="light" color={theme.colors.primary} />
              <Divider style={styles.divider} />
              <RadioButton.Item label="Dark Theme" value="dark" color={theme.colors.primary} />
              <Divider style={styles.divider} />
              <RadioButton.Item label="System Default" value="system" color={theme.colors.primary} />
            </View>
          </RadioButton.Group>
        </Card>
      </List.Section>

      {/* 2. Notification Permissions Status */}
      <List.Section title="Notification Permissions">
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content style={styles.permissionContent}>
            <MaterialCommunityIcons 
              name={permissionGranted ? "bell-check" : "bell-remove"} 
              size={36} 
              color={permissionGranted ? theme.colors.primary : theme.colors.error} 
            />
            <View style={styles.permissionTextCol}>
              <Text variant="titleMedium" style={{ fontWeight: '700' }}>
                Status: {permissionGranted ? 'Granted' : 'Disabled'}
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {permissionGranted 
                  ? 'Reminders will trigger notifications.' 
                  : 'Enable notifications to set alarms.'}
              </Text>
            </View>
            {!permissionGranted && (
              <Button mode="contained" onPress={handleRequestPermission} style={{ borderRadius: 12 }}>
                Enable
              </Button>
            )}
          </Card.Content>
        </Card>
      </List.Section>

      {/* 3. Manage Saved Reminders */}
      <List.Section title="Manage Reminders">
        {reminders.length > 0 ? (
          reminders.map((rem) => (
            <Card key={rem.id} style={[styles.reminderCard, { backgroundColor: theme.colors.surface }]}>
              <Card.Content style={styles.reminderCardContent}>
                <View style={styles.reminderTextCol}>
                  <Text variant="titleMedium" style={styles.reminderTitleText}>
                    {rem.festivalName}
                  </Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                    Alarm: {rem.reminderDate} at {rem.reminderTime}
                  </Text>
                  <Text variant="bodySmall" style={{ color: theme.colors.outline, fontStyle: 'italic', marginTop: 2 }}>
                    "{rem.title}"
                  </Text>
                </View>

                {/* Quick Controls */}
                <View style={styles.reminderControls}>
                  <Switch
                    value={rem.isEnabled}
                    onValueChange={(val) => handleToggleReminder(rem, val)}
                    color={theme.colors.primary}
                  />
                  <View style={styles.actionsRow}>
                    <IconButton 
                      icon="pencil-outline" 
                      size={20} 
                      onPress={() => handleEditReminder(rem)}
                      iconColor={theme.colors.primary}
                    />
                    <IconButton 
                      icon="delete-outline" 
                      size={20} 
                      onPress={() => handleDeleteReminder(rem)}
                      iconColor={theme.colors.error}
                    />
                  </View>
                </View>
              </Card.Content>
            </Card>
          ))
        ) : (
          <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
            <Card.Content style={styles.emptyReminders}>
              <MaterialCommunityIcons name="bell-off-outline" size={32} color={theme.colors.outline} style={{ opacity: 0.5 }} />
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 8 }}>
                No active calendar reminders.
              </Text>
            </Card.Content>
          </Card>
        )}
      </List.Section>

      {/* 4. Cache Management */}
      <List.Section title="Cache & Maintenance">
        <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <List.Item
            title="Clear Calendar Cache"
            description="Deletes cached yearly JSON data and re-syncs."
            left={props => <List.Icon {...props} icon="database-remove" color={theme.colors.primary} />}
            right={props => (
              <Button mode="outlined" onPress={handleClearCache} style={styles.clearBtn} textColor={theme.colors.error}>
                Clear
              </Button>
            )}
          />
        </Card>
      </List.Section>

      {/* 5. About Details */}
      <List.Section title="About App">
        <Card style={[styles.card, { backgroundColor: theme.colors.surface, marginBottom: 40 }]}>
          <Card.Content>
            <View style={styles.aboutRow}>
              <View style={[styles.aboutLogo, { backgroundColor: theme.colors.primaryContainer }]}>
                <Text style={{ fontSize: 20, color: theme.colors.primary, fontWeight: 'bold' }}>🕉️</Text>
              </View>
              <View style={styles.aboutText}>
                <Text variant="titleMedium" style={{ fontWeight: 'bold' }}>Bharat Hindu Calendar</Text>
                <Text variant="bodySmall" style={{ color: theme.colors.outline }}>Version 1.0.0 (Release)</Text>
              </View>
            </View>
            <Divider style={styles.aboutDivider} />
            <Text variant="bodySmall" style={styles.aboutNotes}>
              This application is an open-source clone inspired by traditional Hindu Panchangs. 
              Calendar data is sourced from jayantur13's calendar-bharat project under the CC BY-SA 4.0 license.
            </Text>
          </Card.Content>
        </Card>
      </List.Section>

      {/* Edit sheet container */}
      {selectedFestivalForEdit && (
        <ReminderBottomSheet
          visible={bottomSheetVisible}
          onDismiss={() => {
            setBottomSheetVisible(false);
            setSelectedFestivalForEdit(null);
          }}
          festivalName={selectedFestivalForEdit.name}
          dateStr={selectedFestivalForEdit.dateStr}
          isoDate={selectedFestivalForEdit.isoDate}
          onSaved={loadSettingsData}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  card: {
    marginHorizontal: 16,
    borderRadius: 16,
    elevation: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  radioRow: {
    paddingVertical: 4,
  },
  divider: {
    opacity: 0.2,
  },
  permissionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  permissionTextCol: {
    flex: 1,
    marginLeft: 16,
  },
  reminderCard: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    elevation: 1,
  },
  reminderCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  reminderTextCol: {
    flex: 1,
    marginRight: 8,
  },
  reminderTitleText: {
    fontWeight: '700',
  },
  reminderControls: {
    alignItems: 'flex-end',
  },
  actionsRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  emptyReminders: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  clearBtn: {
    borderRadius: 12,
    borderColor: 'rgba(255, 0, 0, 0.2)',
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  aboutLogo: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  aboutText: {
    marginLeft: 16,
  },
  aboutDivider: {
    marginVertical: 12,
    opacity: 0.2,
  },
  aboutNotes: {
    lineHeight: 18,
  },
});
