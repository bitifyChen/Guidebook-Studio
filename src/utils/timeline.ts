import type { DayConfig, ItineraryItem } from "@/types/studio";

const toMinutes = (value: string) => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value || "");
  if (!match) return 9 * 60;
  return Math.max(0, Number(match[1]) * 60 + Number(match[2]));
};

const formatMinutes = (value: number) => {
  const normalized = ((value % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};

export const computeDayTimeline = (
  items: ItineraryItem[],
  config: DayConfig,
) => {
  const sorted = [...items].sort((a, b) => a.order - b.order);
  let rollingMinutes = toMinutes(config.start);

  return sorted.map((item, index) => {
    const startTime = item.startTime || formatMinutes(rollingMinutes);
    if (item.startTime) rollingMinutes = toMinutes(item.startTime);

    rollingMinutes += Math.max(0, item.duration + item.delay);
    const endTime = item.endTime || formatMinutes(rollingMinutes);

    const nextItem = sorted[index + 1];
    const hasChildren = sorted.some((entry) => entry.parentId === item.id);
    const isChild = Boolean(item.parentId);
    const isLastInGroup = isChild
      ? !nextItem || nextItem.parentId !== item.parentId
      : !hasChildren;

    if (isLastInGroup) {
      const driveSource = isChild
        ? sorted.find((entry) => entry.id === item.parentId)
        : item;
      rollingMinutes += Math.max(0, driveSource?.nextDrive.time || 0);
    }

    return { ...item, startTime, endTime };
  });
};
