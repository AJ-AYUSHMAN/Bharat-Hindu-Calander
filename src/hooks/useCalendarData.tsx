import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { fetchCalendarData, YearData, CalendarEvent } from '../services/api';
import { parseJsonDateKey, getWeekdayName } from '../utils/dateParser';

export interface FlatEvent {
  id: string; // YYYY-MM-DD-EventName slug
  dateKey: string; // e.g., "January 14, 2026, Wednesday"
  isoDate: string; // e.g., "2026-01-14"
  event: string;
  type: string;
  extras: string;
  weekday: string;
}

interface CalendarDataContextType {
  currentYear: number;
  lastValidYear: number;
  calendarData: YearData | null;
  loading: boolean;
  error: string | null;
  flatEvents: FlatEvent[];
  festivals: FlatEvent[];
  holidays: FlatEvent[];
  eventsByDate: { [isoDate: string]: FlatEvent[] };
  changeYear: (year: number) => Promise<void>;
  refreshData: () => Promise<void>;
}

const CalendarDataContext = createContext<CalendarDataContextType | undefined>(undefined);

export function CalendarDataProvider({ children }: { children: ReactNode }) {
  const [currentYear, setCurrentYear] = useState<number>(() => {
    const year = new Date().getFullYear();
    // Default to a year between 2026 and 2028 if current year is outside, otherwise current year
    return year >= 2026 && year <= 2028 ? year : 2026;
  });
  const [lastValidYear, setLastValidYear] = useState<number>(() => {
    const year = new Date().getFullYear();
    return year >= 2026 && year <= 2028 ? year : 2026;
  });
  const [calendarData, setCalendarData] = useState<YearData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async (year: number, forceRefresh: boolean = false) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCalendarData(year, forceRefresh);
      setCalendarData(data);
      setLastValidYear(year);
    } catch (err: any) {
      setError(err?.message || 'Failed to load calendar data. Please check your connection.');
      setCalendarData(null);
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    loadData(currentYear);
  }, [currentYear]);

  const changeYear = async (year: number) => {
    setCurrentYear(year);
  };

  const refreshData = async () => {
    await loadData(currentYear, true);
  };

  // Pre-process the nested JSON structure into flat lists and quick lookup maps
  const processedData = useMemo(() => {
    const flatEvents: FlatEvent[] = [];
    const eventsByDate: { [isoDate: string]: FlatEvent[] } = {};

    if (!calendarData) {
      return { flatEvents, festivals: [], holidays: [], eventsByDate };
    }

    // JSON structure: monthName -> dateKey -> { event, type, extras }
    Object.keys(calendarData).forEach(monthName => {
      const monthDays = calendarData[monthName];
      Object.keys(monthDays).forEach(dateKey => {
        const item: CalendarEvent = monthDays[dateKey];
        const isoDate = parseJsonDateKey(dateKey);
        
        if (isoDate) {
          const flatItem: FlatEvent = {
            id: `${isoDate}-${item.event.replace(/\s+/g, '-').toLowerCase()}`,
            dateKey,
            isoDate,
            event: item.event,
            type: item.type,
            extras: item.extras,
            weekday: getWeekdayName(dateKey),
          };

          flatEvents.push(flatItem);

          if (!eventsByDate[isoDate]) {
            eventsByDate[isoDate] = [];
          }
          eventsByDate[isoDate].push(flatItem);
        }
      });
    });

    // Sort flat events chronologically
    flatEvents.sort((a, b) => a.isoDate.localeCompare(b.isoDate));

    // Separate festivals vs government holidays
    const festivals = flatEvents.filter(e => 
      e.type.toLowerCase().includes('festival') || 
      !e.type.toLowerCase().includes('holiday')
    );
    const holidays = flatEvents.filter(e => 
      e.type.toLowerCase().includes('holiday')
    );

    return { flatEvents, festivals, holidays, eventsByDate };
  }, [calendarData]);

  return (
    <CalendarDataContext.Provider
      value={{
        currentYear,
        lastValidYear,
        calendarData,
        loading,
        error,
        flatEvents: processedData.flatEvents,
        festivals: processedData.festivals,
        holidays: processedData.holidays,
        eventsByDate: processedData.eventsByDate,
        changeYear,
        refreshData,
      }}
    >
      {children}
    </CalendarDataContext.Provider>
  );
}

export function useCalendarData() {
  const context = useContext(CalendarDataContext);
  if (!context) {
    throw new Error('useCalendarData must be used within a CalendarDataProvider');
  }
  return context;
}
