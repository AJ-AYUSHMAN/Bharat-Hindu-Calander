import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_KEY = '@bharat_calendar_theme';
const REMINDERS_KEY = '@bharat_calendar_reminders';
const CALENDAR_CACHE_PREFIX = '@bharat_calendar_cache_';

export type AppTheme = 'light' | 'dark' | 'system';

export interface Reminder {
  id: string;
  festivalName: string;
  dateStr: string; // e.g. "January 14, 2026, Wednesday"
  isoDate: string; // e.g. "2026-01-14"
  reminderDate: string; // e.g. "2026-01-14"
  reminderTime: string; // e.g. "09:00"
  title: string;
  message: string;
  isEnabled: boolean;
  notificationId?: string;
}

// Theme Operations
export async function getThemePreference(): Promise<AppTheme> {
  try {
    const value = await AsyncStorage.getItem(THEME_KEY);
    return (value as AppTheme) || 'system';
  } catch (e) {
    return 'system';
  }
}

export async function setThemePreference(theme: AppTheme): Promise<void> {
  try {
    await AsyncStorage.setItem(THEME_KEY, theme);
  } catch (e) {
    console.error('Error saving theme preference:', e);
  }
}

// Calendar Cache Operations
export async function getCachedCalendar(year: number): Promise<any | null> {
  try {
    const value = await AsyncStorage.getItem(`${CALENDAR_CACHE_PREFIX}${year}`);
    return value ? JSON.parse(value) : null;
  } catch (e) {
    return null;
  }
}

export async function cacheCalendar(year: number, data: any): Promise<void> {
  try {
    await AsyncStorage.setItem(`${CALENDAR_CACHE_PREFIX}${year}`, JSON.stringify(data));
  } catch (e) {
    console.error(`Error caching calendar for ${year}:`, e);
  }
}

export async function clearAllCalendarCache(): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const cacheKeys = keys.filter(k => k.startsWith(CALENDAR_CACHE_PREFIX));
    if (cacheKeys.length > 0) {
      await AsyncStorage.multiRemove(cacheKeys);
    }
  } catch (e) {
    console.error('Error clearing calendar cache:', e);
  }
}

// Reminders Operations
export async function getReminders(): Promise<Reminder[]> {
  try {
    const value = await AsyncStorage.getItem(REMINDERS_KEY);
    return value ? JSON.parse(value) : [];
  } catch (e) {
    return [];
  }
}

export async function saveReminder(reminder: Reminder): Promise<Reminder[]> {
  try {
    const reminders = await getReminders();
    const existingIndex = reminders.findIndex(r => r.id === reminder.id);
    
    if (existingIndex > -1) {
      reminders[existingIndex] = reminder;
    } else {
      reminders.push(reminder);
    }
    
    await AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(reminders));
    return reminders;
  } catch (e) {
    console.error('Error saving reminder:', e);
    return [];
  }
}

export async function deleteReminder(id: string): Promise<Reminder[]> {
  try {
    const reminders = await getReminders();
    const filtered = reminders.filter(r => r.id !== id);
    await AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(filtered));
    return filtered;
  } catch (e) {
    console.error('Error deleting reminder:', e);
    return [];
  }
}

export async function updateReminderNotificationId(id: string, notificationId: string | undefined): Promise<Reminder[]> {
  try {
    const reminders = await getReminders();
    const index = reminders.findIndex(r => r.id === id);
    if (index > -1) {
      reminders[index].notificationId = notificationId;
      await AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(reminders));
    }
    return reminders;
  } catch (e) {
    console.error('Error updating reminder notificationId:', e);
    return [];
  }
}
