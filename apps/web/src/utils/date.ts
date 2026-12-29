const shopTime = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  dateStyle: "medium",
  timeStyle: "short",
});

// Shows a time in India time, wherever the computer is.
export function formatShopTime(savedTime: string) {
  return shopTime.format(new Date(savedTime));
}
