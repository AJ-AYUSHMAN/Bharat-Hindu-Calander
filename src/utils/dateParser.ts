const HINDU_MONTHS = [
  'Chaitra', 'Vaisakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada',
  'Ashwin', 'Ashvina', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna'
];

const HINDU_PAKSHAS = ['Krishna', 'Shukla'];

export interface HinduDateInfo {
  masa?: string;
  paksha?: string;
  tithi?: string;
  samvat?: string;
  isHinduDate: boolean;
}

const MONTH_MAP: { [key: string]: string } = {
  january: '01', february: '02', march: '03', april: '04',
  may: '05', june: '06', july: '07', august: '08',
  september: '09', october: '10', november: '11', december: '12'
};

/**
 * Parses JSON key date (e.g., "January 9, 2026, Thursday") to YYYY-MM-DD
 */
export function parseJsonDateKey(key: string): string {
  if (!key) return '';
  const parts = key.split(',');
  if (parts.length < 2) return '';
  
  const monthDayPart = parts[0].trim(); // "January 9"
  const yearPart = parts[1].trim(); // "2026"
  
  const monthDayWords = monthDayPart.split(/\s+/);
  if (monthDayWords.length < 2) return '';
  
  const monthName = monthDayWords[0].toLowerCase();
  const dayStr = monthDayWords[1];
  
  const mm = MONTH_MAP[monthName];
  if (!mm) return '';
  
  const dd = dayStr.padStart(2, '0');
  const yyyy = yearPart;
  
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Parses Gregorian Date String to format for readable screen display
 */
export function formatGregorianDate(key: string): string {
  if (!key) return '';
  const parts = key.split(',');
  if (parts.length >= 2) {
    return `${parts[0].trim()}, ${parts[1].trim()}`;
  }
  return key;
}

/**
 * Extracts Hindu calendar fields from the 'extras' or 'event' strings
 */
export function parseHinduDate(extras: string, eventName?: string): HinduDateInfo {
  const result: HinduDateInfo = { isHinduDate: false };
  
  if (eventName && eventName.toLowerCase().includes('samvat')) {
    const samvatMatch = eventName.match(/samvat\s*\d+/i);
    if (samvatMatch) {
      result.samvat = samvatMatch[0];
    }
  }

  if (!extras) return result;

  const parts = extras.split(',').map(p => p.trim());
  
  for (const part of parts) {
    // Check for month
    const foundMonth = HINDU_MONTHS.find(m => part.toLowerCase().includes(m.toLowerCase()));
    if (foundMonth) {
      result.masa = foundMonth;
    }
    
    // Check for paksha
    const foundPaksha = HINDU_PAKSHAS.find(p => part.toLowerCase().includes(p.toLowerCase()));
    if (foundPaksha) {
      result.paksha = foundPaksha;
      
      // Attempt to extract the Tithi, which usually comes after the Paksha in the string,
      // e.g., "Krishna Saptami" or "Shukla Ekadashi"
      const words = part.split(/\s+/);
      const pakshaIndex = words.findIndex(w => w.toLowerCase().includes(foundPaksha.toLowerCase()));
      if (pakshaIndex !== -1 && pakshaIndex + 1 < words.length) {
        result.tithi = words[pakshaIndex + 1];
      } else {
        // If paksha is just "Shukla" or "Krishna", look at the other parts for Tithi
        const otherWords = parts.join(' ').split(/\s+/);
        const tithiCandidates = otherWords.filter(w => 
          w.toLowerCase() !== foundPaksha.toLowerCase() && 
          !HINDU_MONTHS.some(m => w.toLowerCase().includes(m.toLowerCase())) &&
          !w.toLowerCase().includes('samvat')
        );
        if (tithiCandidates.length > 0) {
          result.tithi = tithiCandidates[0];
        }
      }
    }
    
    if (part.toLowerCase().includes('samvat')) {
      result.samvat = part;
    }
  }

  result.isHinduDate = !!(result.masa || result.paksha || result.tithi || result.samvat);
  return result;
}

/**
 * Gets day name from date key if available, else calculates from Date
 */
export function getWeekdayName(key: string): string {
  const parts = key.split(',');
  if (parts.length >= 3) {
    return parts[2].trim();
  }
  const iso = parseJsonDateKey(key);
  if (iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { weekday: 'long' });
  }
  return '';
}
