import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configure foreground notifications behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Request notification permission from the user.
 * Returns true if granted, false otherwise.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  return finalStatus === 'granted';
}

/**
 * Checks the current permission status.
 */
export async function getNotificationPermissionStatus(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

/**
 * Configure Android Notification Channel for Android 8.0+
 */
export async function setupNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  
  await Notifications.setNotificationChannelAsync('bharat-reminders', {
    name: 'Bharat Calendar Reminders',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#FF9933', // Deep Saffron
    sound: 'default',
  });
}

/**
 * Schedules a local notification at a specific date and time.
 * Returns the generated notification ID.
 */
export async function scheduleReminderNotification(
  title: string,
  message: string,
  triggerDate: Date
): Promise<string> {
  // Guard for past date
  if (triggerDate.getTime() <= Date.now()) {
    console.warn('Attempted to schedule notification in the past, scheduling 5 seconds from now as fallback');
    // If it's in the past, adjust it to 5 seconds in the future so the user gets it instantly
    triggerDate = new Date(Date.now() + 5000);
  }

  // Ensure channel exists
  await setupNotificationChannels();

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: title,
      body: message,
      sound: true,
      // @ts-ignore
      priority: Notifications.AndroidNotificationPriority.MAX,
      channelId: 'bharat-reminders',
      color: '#FF9933',
    } as any,
    trigger: {
      type: 'date',
      date: triggerDate,
    } as any,
  });

  console.log(`Scheduled notification "${title}" for ${triggerDate.toLocaleString()} with ID ${notificationId}`);
  return notificationId;
}

/**
 * Cancels a scheduled local notification.
 */
export async function cancelReminderNotification(notificationId: string): Promise<void> {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
    console.log(`Cancelled scheduled notification with ID ${notificationId}`);
  } catch (error) {
    console.error(`Failed to cancel notification ${notificationId}:`, error);
  }
}
