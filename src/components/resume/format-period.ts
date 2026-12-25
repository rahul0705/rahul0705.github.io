const formatDate = (value?: string) =>
  value &&
  new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${value}-01T00:00:00Z`),
  );

export const formatPeriod = (item: { startDate?: string; endDate?: string }) => {
  const start = formatDate(item.startDate);
  const end = item.endDate ? formatDate(item.endDate) : item.startDate ? 'Present' : undefined;
  return [start, end].filter(Boolean).join(' - ');
};
