// Utilitas Waktu Asli WIB (Asia/Jakarta, UTC+7)
// Menjamin jam, menit, detik, dan hari selalu akurat WIB terlepas dari timezone perangkat pengguna.

const WIB_TIMEZONE = 'Asia/Jakarta';

const wibPartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: WIB_TIMEZONE,
  weekday: 'short',
  year: 'numeric',
  month: 'short',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

const DAY_NAME_ID = {
  Sun: 'Minggu',
  Mon: 'Senin',
  Tue: 'Selasa',
  Wed: 'Rabu',
  Thu: 'Kamis',
  Fri: 'Jumat',
  Sat: 'Sabtu',
};

const MONTH_NAME_ID = {
  Jan: 'Jan',
  Feb: 'Feb',
  Mar: 'Mar',
  Apr: 'Apr',
  May: 'Mei',
  Jun: 'Jun',
  Jul: 'Jul',
  Aug: 'Agu',
  Sep: 'Sep',
  Oct: 'Okt',
  Nov: 'Nov',
  Dec: 'Des',
};

export function getWibTimeParts(date = new Date()) {
  const parts = wibPartsFormatter.formatToParts(date);
  const map = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }

  const rawHour = parseInt(map.hour || '0', 10);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = parseInt(map.minute || '0', 10);
  const second = parseInt(map.second || '0', 10);
  const weekdayShort = map.weekday || 'Mon';
  const isWeekend = weekdayShort === 'Sat' || weekdayShort === 'Sun';
  const dayLabel = DAY_NAME_ID[weekdayShort] || weekdayShort;
  const monthLabel = MONTH_NAME_ID[map.month] || map.month;

  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  const ss = String(second).padStart(2, '0');

  return {
    hour,
    minute,
    second,
    fractionalHour: hour + minute / 60,
    isWeekend,
    dayTypeLabel: isWeekend ? 'Akhir Pekan' : 'Hari Kerja',
    dayLabel,
    dateLabel: `${dayLabel}, ${map.day} ${monthLabel} ${map.year}`,
    clockText: `${hh}:${mm}:${ss}`,
    shortTime: `${hh}.${mm}`,
  };
}

export function formatWibTargetTime(minutesFromNow, baseDate = new Date()) {
  const target = new Date(baseDate.getTime() + minutesFromNow * 60000);
  return getWibTimeParts(target).shortTime;
}
