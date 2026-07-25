import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Platform, KeyboardAvoidingView, ScrollView } from 'react-native';
import { Modal, Portal, Text, Button, TextInput, IconButton } from 'react-native-paper';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useTheme } from '../hooks/useTheme';
import { Reminder, saveReminder, deleteReminder, getReminders } from '../services/storage';
import { scheduleReminderNotification, cancelReminderNotification } from '../services/notifications';

interface ReminderBottomSheetProps {
  visible: boolean;
  onDismiss: () => void;
  festivalName: string;
  dateStr: string; // e.g. "January 14, 2026, Wednesday"
  isoDate: string;  // e.g. "2026-01-14"
  onSaved: () => void;
}

export default function ReminderBottomSheet({
  visible,
  onDismiss,
  festivalName,
  dateStr,
  isoDate,
  onSaved,
}: ReminderBottomSheetProps) {
  const { theme } = useTheme();

  const parseIsoString = (iso: string): Date => {
    if (!iso) return new Date();
    const parts = iso.split('-');
    if (parts.length < 3) return new Date();
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1; // 0-indexed
    const day = parseInt(parts[2], 10);
    return new Date(year, month, day);
  };

  // State values for reminder configuration
  const [reminderDate, setReminderDate] = useState<Date>(() => parseIsoString(isoDate));
  const [reminderTime, setReminderTime] = useState<Date>(() => {
    const d = new Date();
    d.setHours(9, 0, 0, 0); // Default to 9:00 AM
    return d;
  });
  
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [existingReminder, setExistingReminder] = useState<Reminder | null>(null);

  // DateTimePicker display controls
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // Load existing reminder if present
  useEffect(() => {
    if (visible) {
      loadExistingReminder();
    }
  }, [visible, isoDate, festivalName]);

  const loadExistingReminder = async () => {
    try {
      const allReminders = await getReminders();
      // Match by festival name and original date
      const match = allReminders.find(r => r.festivalName === festivalName && r.isoDate === isoDate);
      
      if (match) {
        setExistingReminder(match);
        setReminderDate(parseIsoString(match.reminderDate));
        
        const [hours, minutes] = match.reminderTime.split(':').map(Number);
        const timeVal = new Date();
        timeVal.setHours(hours, minutes, 0, 0);
        setReminderTime(timeVal);
        
        setTitle(match.title);
        setMessage(match.message);
      } else {
        // Pre-populate with defaults
        setExistingReminder(null);
        setReminderDate(parseIsoString(isoDate));
        
        const timeVal = new Date();
        timeVal.setHours(9, 0, 0, 0);
        setReminderTime(timeVal);
        
        setTitle(`Today is ${festivalName}`);
        setMessage("Don't forget today's celebration.");
      }
    } catch (e) {
      console.error('Failed to load existing reminder:', e);
    }
  };

  const handleDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setReminderDate(selectedDate);
    }
  };

  const handleTimeChange = (event: DateTimePickerEvent, selectedTime?: Date) => {
    setShowTimePicker(false);
    if (selectedTime) {
      setReminderTime(selectedTime);
    }
  };

  const handleSave = async () => {
    if (!title.trim() || !message.trim()) return;

    try {
      // 1. Calculate schedule date & time in local timezone
      const finalScheduleDate = new Date(
        reminderDate.getFullYear(),
        reminderDate.getMonth(),
        reminderDate.getDate(),
        reminderTime.getHours(),
        reminderTime.getMinutes(),
        0,
        0
      );

      // 2. If existing reminder has a notification, cancel it
      if (existingReminder?.notificationId) {
        await cancelReminderNotification(existingReminder.notificationId);
      }

      // 3. Schedule the new notification
      let notificationId: string | undefined;
      // Only schedule if reminder is set for a future date/time
      if (finalScheduleDate.getTime() > Date.now()) {
        notificationId = await scheduleReminderNotification(title, message, finalScheduleDate);
      } else {
        // Fallback: schedule in 5 seconds if date was set in the past but user saved it
        notificationId = await scheduleReminderNotification(
          title, 
          `${message} (Scheduled reminder from past)`, 
          new Date(Date.now() + 5000)
        );
      }

      // 4. Save to local storage
      const reminderTimeStr = `${String(reminderTime.getHours()).padStart(2, '0')}:${String(reminderTime.getMinutes()).padStart(2, '0')}`;
      const reminderDateStr = `${reminderDate.getFullYear()}-${String(reminderDate.getMonth() + 1).padStart(2, '0')}-${String(reminderDate.getDate()).padStart(2, '0')}`;

      const newReminder: Reminder = {
        id: existingReminder?.id || `${isoDate}-${Date.now()}`,
        festivalName,
        dateStr,
        isoDate,
        reminderDate: reminderDateStr,
        reminderTime: reminderTimeStr,
        title,
        message,
        isEnabled: true,
        notificationId,
      };

      await saveReminder(newReminder);
      onSaved();
      onDismiss();
    } catch (error) {
      console.error('Error saving reminder:', error);
    }
  };

  const handleDelete = async () => {
    if (!existingReminder) return;
    
    try {
      if (existingReminder.notificationId) {
        await cancelReminderNotification(existingReminder.notificationId);
      }
      await deleteReminder(existingReminder.id);
      onSaved();
      onDismiss();
    } catch (error) {
      console.error('Error deleting reminder:', error);
    }
  };

  const formatDateStr = (d: Date) => {
    return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const formatTimeStr = (t: Date) => {
    return t.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        contentContainerStyle={[styles.modalContainer, { backgroundColor: theme.colors.elevation.level3 }]}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardContainer}
        >
          <View style={styles.header}>
            <Text variant="titleLarge" style={[styles.headerTitle, { color: theme.colors.primary }]}>
              {existingReminder ? 'Edit Reminder' : 'Set Reminder'}
            </Text>
            <IconButton icon="close" size={24} onPress={onDismiss} />
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent}>
            <Text variant="titleMedium" style={styles.festivalName}>
              {festivalName}
            </Text>
            <Text variant="bodySmall" style={[styles.dateText, { color: theme.colors.onSurfaceVariant }]}>
              Festival Date: {dateStr}
            </Text>

            {/* Date Selection */}
            <View style={styles.selectorRow}>
              <View style={styles.selectorCol}>
                <Text variant="labelMedium" style={{ color: theme.colors.outline }}>Reminder Date</Text>
                <Button
                  mode="outlined"
                  onPress={() => setShowDatePicker(true)}
                  style={styles.pickerButton}
                  icon="calendar"
                >
                  {formatDateStr(reminderDate)}
                </Button>
              </View>

              {/* Time Selection */}
              <View style={styles.selectorCol}>
                <Text variant="labelMedium" style={{ color: theme.colors.outline }}>Reminder Time</Text>
                <Button
                  mode="outlined"
                  onPress={() => setShowTimePicker(true)}
                  style={styles.pickerButton}
                  icon="clock"
                >
                  {formatTimeStr(reminderTime)}
                </Button>
              </View>
            </View>

            {/* Inputs */}
            <TextInput
              label="Notification Title"
              value={title}
              onChangeText={setTitle}
              mode="outlined"
              style={styles.input}
              maxLength={50}
              activeOutlineColor={theme.colors.primary}
            />

            <TextInput
              label="Notification Message"
              value={message}
              onChangeText={setMessage}
              mode="outlined"
              style={styles.input}
              multiline
              numberOfLines={3}
              maxLength={150}
              activeOutlineColor={theme.colors.primary}
            />

            {/* DateTimePickers */}
            {showDatePicker && (
              <DateTimePicker
                value={reminderDate}
                mode="date"
                display="default"
                onChange={handleDateChange}
              />
            )}

            {showTimePicker && (
              <DateTimePicker
                value={reminderTime}
                mode="time"
                is24Hour={false}
                display="default"
                onChange={handleTimeChange}
              />
            )}
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.actionRow}>
            {existingReminder && (
              <Button
                mode="text"
                textColor={theme.colors.error}
                onPress={handleDelete}
                style={[styles.actionBtn, { flex: 1 }]}
                icon="delete"
              >
                Delete
              </Button>
            )}
            <Button
              mode="contained"
              onPress={handleSave}
              style={[styles.actionBtn, { flex: existingReminder ? 1.5 : 1 }]}
              buttonColor={theme.colors.primary}
              textColor={theme.colors.onPrimary}
              icon="content-save"
            >
              {existingReminder ? 'Update' : 'Set Alarm'}
            </Button>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    margin: 20,
    borderRadius: 28,
    padding: 20,
    maxHeight: '85%',
    overflow: 'hidden',
  },
  keyboardContainer: {
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    fontWeight: '800',
  },
  scrollContent: {
    paddingBottom: 16,
  },
  festivalName: {
    fontWeight: '700',
    fontSize: 18,
  },
  dateText: {
    marginBottom: 20,
    fontSize: 13,
  },
  selectorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
  },
  selectorCol: {
    flex: 1,
  },
  pickerButton: {
    marginTop: 4,
    borderRadius: 8,
  },
  input: {
    marginBottom: 16,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.08)',
    paddingTop: 16,
    gap: 12,
  },
  actionBtn: {
    borderRadius: 24,
  },
});
