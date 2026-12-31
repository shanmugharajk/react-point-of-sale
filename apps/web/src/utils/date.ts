import { z } from "zod";

const shopTime = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  dateStyle: "medium",
  timeStyle: "short",
});

const shopTimeWithSeconds = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  dateStyle: "medium",
  timeStyle: "medium",
});

// Shows a time in India time, wherever the computer is.
export function formatShopTime(savedTime: string) {
  return shopTime.format(new Date(savedTime));
}

// The same with seconds, to tell close changes apart.
export function formatShopTimeWithSeconds(savedTime: string) {
  return shopTimeWithSeconds.format(new Date(savedTime));
}

const isoDateTime = z.iso.datetime();

// True for a date and time written like "2026-12-29T23:36:55.879Z".
export function isIsoDateTime(value: unknown): value is string {
  return isoDateTime.safeParse(value).success;
}
