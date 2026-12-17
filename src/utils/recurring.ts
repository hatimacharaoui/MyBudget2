import { db } from '../db/database';
import { RecurringTransaction } from '../types/budget';

export function shiftRecurrenceDate(date: string, frequency: RecurringTransaction['frequency'], interval: number, anchorDate = date): string {
  const [year, month, day] = date.split('-').map(Number);
  const [, anchorMonth, anchorDay] = anchorDate.split('-').map(Number);
  const value = new Date(Date.UTC(year, month - 1, day));
  if (frequency === 'daily') value.setUTCDate(value.getUTCDate() + interval);
  if (frequency === 'weekly') value.setUTCDate(value.getUTCDate() + 7 * interval);
  if (frequency === 'monthly') {
    const targetMonth = value.getUTCMonth() + interval;
    const target = new Date(Date.UTC(value.getUTCFullYear(), targetMonth, 1));
    const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
    target.setUTCDate(Math.min(anchorDay, lastDay));
    return target.toISOString().slice(0, 10);
  }
  if (frequency === 'yearly') {
    const targetYear = value.getUTCFullYear() + interval;
    const lastDay = new Date(Date.UTC(targetYear, anchorMonth, 0)).getUTCDate();
    return new Date(Date.UTC(targetYear, anchorMonth - 1, Math.min(anchorDay, lastDay))).toISOString().slice(0, 10);
  }
  return value.toISOString().slice(0, 10);
}

export async function generateDueRecurringTransactions(today = new Date().toISOString().slice(0, 10)) {
  const rules = await db.recurringTransactions.filter((rule) => rule.isActive).toArray();
  let created = 0;
  for (const initial of rules) {
    await db.transaction('rw', [db.recurringTransactions, db.transactions], async () => {
      const rule = await db.recurringTransactions.get(initial.id);
      if (!rule || !rule.isActive) return;
      let nextDate = rule.nextRunDate;
      let iterations = 0;
      while (nextDate <= today && (!rule.endDate || nextDate <= rule.endDate) && iterations < 240) {
        const id = `tx-recurring-${rule.id}-${nextDate}`;
        const exists = await db.transactions.get(id);
        if (!exists) {
          await db.transactions.put({
            id, type: rule.type, title: rule.title, amount: rule.amount,
            categoryId: rule.categoryId, categoryName: rule.categoryName,
            date: nextDate, monthKey: nextDate.slice(0, 7),
            paymentMethod: rule.paymentMethod, notes: rule.notes,
            recurringRuleId: rule.id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
          });
          created += 1;
        }
        nextDate = shiftRecurrenceDate(nextDate, rule.frequency, Math.max(1, rule.interval), rule.startDate);
        iterations += 1;
      }
      const ended = Boolean(rule.endDate && nextDate > rule.endDate);
      await db.recurringTransactions.put({ ...rule, nextRunDate: nextDate, isActive: ended ? false : rule.isActive, updatedAt: new Date().toISOString() });
    });
  }
  return created;
}
