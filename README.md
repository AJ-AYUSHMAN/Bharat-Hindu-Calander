# 🪔 Bharat Hindu Calendar (भारत हिन्दू कैलेंडर)

A production-quality, premium Android application built with React Native and Expo, offering a modern Hindu Calendar experience inspired by Drik Panchang and Bharat Calendar. Featuring a classy Material 3 layout, local offline caching, and scheduled reminder alarms with Android notification channel configurations.

---

## 🌟 Core Features

### 📅 Unified Month Calendar Grid
* **Editorial Layout**: The calendar grid and weekday headers are wrapped inside a unified card container with rounded corners and a modern drop shadow.
* **Snapping Selection**: Selected dates render as perfect Saffron circles with elevated drop shadows.
* **Smart Indicators**:
  * **Festivals**: Soft Saffron/Gold overlay, bold Saffron numbers, and a gold star icon.
  * **Holidays**: Soft Red overlay, bold red numbers, and a red dot.
* **Hermes-Safe Date Parser**: Parses custom API date strings manually using string splits and a local month map to prevent date rendering crashes on Hermes (JSC) engines.

### 🌗 Vedic Panchang & Significance
* **Local Parsing**: Dynamically extracts traditional Vedic calendar details—**Masa** (Hindu Month), **Paksha** (Fortnight), **Tithi** (Lunar Day), and **Samvat Era**—directly from the calendar JSON data.
* **Details View**: Shows notes and cultural significance for each festival, allowing users to understand the traditional importance of each day.

### ⏰ Alarm-Style Year Picker
* **Snapping Wheel Selector**: Replaces bulky year dropdowns with a vertical scrolling wheel picker that snaps into place, showing only the active year in a clean pill window. Swiping up or down reveals years from `2010` to `2060`.
* **Network Bandwidth Guard**: Tapping arrows or scrolling in the picker updates a temporary state. The application only queries and downloads the new year's API data once the user confirms their selection, preventing duplicate fetches.
* **Error Rollback**: Keeps track of the `lastValidYear` and provides a one-tap recovery button ("Back to Year X") if a network connection fails or a year contains no data.

### 🔔 Notifications & Reminders Engine
* **Android Channels**: Sets up a custom channel (`bharat-reminders`) with `MAX` priority, dedicated sound, vibration patterns, and a saffron notification light indicator.
* **Custom Alarms**: Allows users to set local alarms for any date, even if it has no listed festivals. Custom reminders feature user-defined titles and description notes.
* **Timezone Safety**: Calculates trigger timestamps using local calendar getters (`getFullYear`, `getMonth`, etc.) to prevent timezone-shifting bugs and past-date triggers.

### 🎨 Clean & Classy Devotional Aesthetics
* **Dynamic Greetings**: Welcomes the user with dynamic spiritual greetings based on their time of day:
  * **Morning**: `Shubh Prabhat ☀️`
  * **Afternoon**: `Hari Om 🙏`
  * **Evening/Night**: `Shubh Sandhya 🪔`
* **Clean Quick Actions**: Pill-shaped action buttons with soft Saffron background tints to browse the Calendar, search Festivals, or Sync data.
* **High-End Lists**: Groups upcoming festivals inside a single card container with thin dividers and elegant line-art date badges (saffron outlines).

---

## 🛠️ Technology Stack
* **Framework**: React Native (Expo SDK 54)
* **Language**: TypeScript (Type-safe compilation, strict mode)
* **UI & Theming**: React Native Paper (Material 3 configuration), Vanilla StyleSheet tokens
* **Icons**: `@expo/vector-icons` (MaterialCommunityIcons)
* **Storage**: `@react-native-async-storage/async-storage` (Offline local cache & Reminders database)
* **Notifications**: `expo-notifications` (Native local alarm scheduling)
* **Pickers**: `@react-native-community/datetimepicker` (Local Android/iOS Date and Time pickers)

---

## 🌐 Data Source & Caching API

The application fetches calendar data on-demand from the following GitHub pages repository:
```
https://jayantur13.github.io/calendar-bharat/calendar/{YEAR}.json
```

### API JSON Schema
```json
{
  "2026": {
    "January": {
      "January 1, 2026, Thursday": {
        "event": "New Year's Day",
        "type": "Government Holiday",
        "extras": "First day of the Gregorian Calendar year."
      },
      "January 14, 2026, Wednesday": {
        "event": "Makar Sankranti",
        "type": "Festival",
        "extras": "Sun enters Capricorn (Makara). Traditional harvest festival dedicated to Surya."
      }
    }
  }
}
```

### Cache & Offline Fallback Strategy
1. **Validation**: When the user requests a year, the app checks if `@bharat_calendar_cache_{YEAR}` exists in local `AsyncStorage` and contains valid keys.
2. **Offline Mode**: If valid cached data exists, it loads instantly (completely offline).
3. **Fetch & Save**: If no cache is found, it fetches the JSON from the API URL, extracts the year-specific block, validates it, and writes it to the local cache database.
4. **Resilience**: If a network request fails and there is a corrupt cache, the app prompts a rollback option to return to the last valid year.

---

## 🚀 Running the Project

### Prerequisites
* Node.js (v18 or newer recommended)
* Android Device or Emulator running **Expo Go** (SDK 54 compatible)

### Installation
1. Install dependencies using `legacy-peer-deps` to align strict type packages:
   ```bash
   npm install --legacy-peer-deps
   ```

2. Confirm that the TypeScript compiler type-checks with zero errors:
   ```bash
   npx tsc --noEmit
   ```

### Run Metro Bundler
Start the Metro server with the cache-clear flag to clear stale bundler caches and load the down-graded SDK modules correctly:
```bash
npx expo start --clear
```

* Press **`a`** to open on your connected Android device/emulator.
* Or scan the terminal QR code with the **Expo Go** app on your phone.

---

## 📁 Directory Structure
```
├── App.tsx                     # Root App component (Themes & Navigation providers)
├── app.json                    # Expo configuration (channel registration & metadata)
├── package.json                # Project dependencies aligned for SDK 54
├── tsconfig.json               # Strict TypeScript configuration
├── src/
│   ├── components/
│   │   ├── ErrorState.tsx      # Connection fallback state with rollback support
│   │   ├── LoadingIndicator.tsx# Material 3 activity indicator
│   │   ├── Splash.tsx          # Glowing saffron Diya spinner intro
│   │   ├── ReminderBottomSheet.tsx # Calendar alarms sheet
│   │   └── VerticalYearPicker.tsx  # Dynamic snap-scrolling picker wheel
│   ├── hooks/
│   │   ├── useTheme.tsx        # Material 3 light/dark presets
│   │   └── useCalendarData.tsx # Calendar fetch provider and lookup context
│   ├── navigation/
│   │   └── RootNavigation.tsx  # Tab & Stack navigator settings
│   ├── screens/
│   │   ├── HomeScreen.tsx      # Main dashboard with dynamic greetings
│   │   ├── CalendarScreen.tsx  # Monthly grid and event previews
│   │   ├── FestivalListScreen.tsx # Directory search index
│   │   ├── DateDetailsScreen.tsx  # Panchang card and Custom alarm hooks
│   │   └── SettingsScreen.tsx  # Alarms management and Theme controls
│   ├── services/
│   │   ├── api.ts              # Data downloader and cache validator
│   │   ├── storage.ts          # AsyncStorage CRUD wrapper
│   │   └── notifications.ts    # Native local scheduling setup
│   └── utils/
│       └── dateParser.ts       # Hermes-safe parser & Panchang regex
```

---

## 🪔 Shubh Muhurat! enjoy the app!
