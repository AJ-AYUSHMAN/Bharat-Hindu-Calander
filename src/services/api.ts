import { getCachedCalendar, cacheCalendar } from './storage';

const API_BASE_URL = 'https://jayantur13.github.io/calendar-bharat/calendar';

export interface CalendarEvent {
  event: string;
  type: string;
  extras: string;
}

export interface MonthData {
  [dateKey: string]: CalendarEvent;
}

export interface YearData {
  [monthName: string]: MonthData;
}

export interface ApiResponse {
  [year: string]: YearData;
}

/**
 * Fetches the calendar JSON for a specific year.
 * Checks storage cache first unless forceRefresh is true.
 */
export async function fetchCalendarData(year: number, forceRefresh: boolean = false): Promise<YearData> {
  if (!forceRefresh) {
    const cached = await getCachedCalendar(year);
    if (cached && Object.keys(cached).length > 0) {
      console.log(`Using cached calendar data for ${year}`);
      return cached;
    }
  }

  const url = `${API_BASE_URL}/${year}.json`;
  console.log(`Fetching calendar data from ${url}`);

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch calendar data: Status ${response.status}`);
    }
    
    const data: ApiResponse = await response.json();
    
    // The JSON structure is nested under the year as a string key, e.g. { "2026": { ... } }
    const yearKey = String(year);
    if (!data[yearKey]) {
      throw new Error(`Invalid calendar data structure for year ${year}`);
    }

    const yearData = data[yearKey];
    
    // Save to cache
    await cacheCalendar(year, yearData);
    return yearData;
  } catch (error) {
    console.error(`Error fetching year ${year}:`, error);
    
    // If request fails, try fallback to cached data even if forceRefresh was requested
    const cachedFallback = await getCachedCalendar(year);
    if (cachedFallback) {
      console.log(`Fallback to cached calendar data for ${year} after fetch failed`);
      return cachedFallback;
    }
    
    throw error;
  }
}
