import { CronExpressionParser } from "cron-parser";
import { toString as describeCron } from "cronstrue";

export function previewCron(expression: string, timeZone: string, from: Date) {
  const fields = expression.trim().split(/\s+/);
  if (fields.length !== 5) {
    throw new Error("Enter five cron fields: minute, hour, day of month, month, and day of week.");
  }

  const [minute = "", hour = "", day = "", month = "", weekday = ""] = fields;
  if (
    [minute, hour, day].some((field) => !/^[\d*,/-]+$/.test(field)) ||
    !/^(?:[\d*,/-]|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)+$/i.test(month) ||
    !/^(?:[\d*,/-]|sun|mon|tue|wed|thu|fri|sat)+$/i.test(weekday)
  ) {
    throw new Error("Use numbers, month or weekday names, wildcards, lists, ranges, and steps.");
  }

  let formatter: Intl.DateTimeFormat;
  try {
    if (!timeZone.trim()) throw new Error();
    formatter = new Intl.DateTimeFormat("en", {
      timeZone: timeZone.trim(),
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZoneName: "shortOffset",
    });
  } catch {
    throw new Error("Enter a time zone such as UTC or America/New_York.");
  }

  const zone = formatter.resolvedOptions().timeZone;
  const normalized = fields.join(" ");
  const schedule = CronExpressionParser.parse(normalized, {
    currentDate: from,
    tz: zone,
  });
  const runs = schedule.take(10).map((occurrence) => {
    const date = occurrence.toDate();
    return { iso: date.toISOString(), local: formatter.format(date) };
  });
  if (!runs.length) throw new Error("No upcoming runs match this expression.");

  const describe = (value: string) => describeCron(value, { use24HourTimeFormat: true });
  let description: string;
  if (schedule.fields.dayOfMonth.isWildcard || schedule.fields.dayOfWeek.isWildcard) {
    description = describe(normalized);
  } else {
    const monthDay = describe(`${minute} ${hour} ${day} ${month} *`);
    const weekDay = describe(`${minute} ${hour} * ${month} ${weekday}`);
    description = `${monthDay} or ${weekDay.charAt(0).toLowerCase()}${weekDay.slice(1)}`;
  }

  return {
    description,
    timeZone: zone,
    runs,
  };
}
