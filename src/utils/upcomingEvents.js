const EVENT_TIME_ZONE = "Asia/Kolkata";
const IST_OFFSET_MILLISECONDS = (5 * 60 + 30) * 60 * 1000;
const eventDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: EVENT_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const eventDisplayDateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: EVENT_TIME_ZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const isValidCalendarDate = (year, month, day) => {
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const getKolkataDateKey = (date) => {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    return null;
  }

  const parts = eventDateFormatter.formatToParts(date);
  const partValues = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map(({ type, value }) => [type, value])
  );

  return `${partValues.year}-${partValues.month}-${partValues.day}`;
};

const getEventDateKey = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const dateValue = value.trim();
  const dateOnlyMatch = dateValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const dateTimeMatch = dateValue.match(/^(\d{4})-(\d{2})-(\d{2})[T ]/);
  const dateParts = dateOnlyMatch || dateTimeMatch;

  if (dateParts) {
    const [, yearValue, monthValue, dayValue] = dateParts;
    const year = Number(yearValue);
    const month = Number(monthValue);
    const day = Number(dayValue);

    if (!isValidCalendarDate(year, month, day)) {
      return null;
    }

    if (dateOnlyMatch) {
      return `${yearValue}-${monthValue}-${dayValue}`;
    }
  } else {
    return null;
  }

  const hasTimeZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(dateValue);
  const normalizedDate = hasTimeZone
    ? dateValue
    : `${dateValue.replace(" ", "T")}+05:30`;
  const parsedDate = new Date(normalizedDate);

  return getKolkataDateKey(parsedDate);
};

export const formatEventDateInKolkata = (value) => {
  const dateKey = getEventDateKey(value);
  if (!dateKey) {
    return "Date unavailable";
  }

  const [year, month, day] = dateKey.split("-").map(Number);
  return eventDisplayDateFormatter.format(
    new Date(Date.UTC(year, month - 1, day, 12))
  );
};

const getCreatedAtTime = (value) => {
  const timestamp =
    value instanceof Date
      ? value.getTime()
      : typeof value === "number"
        ? value
        : typeof value === "string"
          ? Date.parse(value)
          : Number.NaN;

  return Number.isFinite(timestamp) ? timestamp : null;
};

export const getUpcomingEvents = (events, now = new Date()) => {
  if (!Array.isArray(events)) {
    return [];
  }

  const today = getKolkataDateKey(now);
  if (!today) {
    return [];
  }

  return events
    .filter((event) => {
      if (!event || typeof event !== "object") {
        return false;
      }

      const status = String(event.status || "").trim().toLowerCase();
      if (
        status === "completed" ||
        status === "complete" ||
        status === "ended"
      ) {
        return false;
      }

      const eventDate = getEventDateKey(event.date);
      return eventDate !== null && eventDate >= today;
    })
    .sort((left, right) => {
      const leftCreatedAt = getCreatedAtTime(left.createdAt);
      const rightCreatedAt = getCreatedAtTime(right.createdAt);

      if (leftCreatedAt === null) {
        return rightCreatedAt === null ? 0 : 1;
      }
      if (rightCreatedAt === null) {
        return -1;
      }

      return rightCreatedAt - leftCreatedAt;
    });
};

export const getMillisecondsUntilNextKolkataMidnight = (
  now = new Date()
) => {
  const today = getKolkataDateKey(now);
  if (!today) {
    return 60_000;
  }

  const [year, month, day] = today.split("-").map(Number);
  const nextMidnight =
    Date.UTC(year, month - 1, day + 1) - IST_OFFSET_MILLISECONDS;

  return Math.max(1, nextMidnight - now.getTime() + 1);
};
