export function getItemStatus(expiryDate, today = new Date()) {
  const todayKey = today.toISOString().slice(0, 10);
  const expiryKey = expiryDate.slice(0, 10);
  const daysUntilExpiry = Math.round(
    (Date.parse(`${expiryKey}T00:00:00Z`) - Date.parse(`${todayKey}T00:00:00Z`)) /
      86_400_000
  );

  if (daysUntilExpiry < 0) return 'expired';
  if (daysUntilExpiry <= 7) return 'expiring';
  return 'fresh';
}
