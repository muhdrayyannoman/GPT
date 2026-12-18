const CATEGORIES = ['food','transport','education','bills','other','salary','freelance','gift'];
const EXPENSE_CATEGORIES = ['food','transport','education','bills','other'];
const INCOME_CATEGORIES = ['salary','freelance','gift','other'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function cleanText(value, max = 120) { return typeof value === 'string' ? value.trim().slice(0, max) : ''; }
function validDate(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
function positiveAmount(value) { const n = Number(value); return Number.isFinite(n) && n > 0 && n <= 1_000_000_000 ? Math.round(n * 100) / 100 : null; }
function validEmail(value) { return typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value); }
module.exports = { CATEGORIES, EXPENSE_CATEGORIES, INCOME_CATEGORIES, cleanText, validDate, positiveAmount, validEmail };
