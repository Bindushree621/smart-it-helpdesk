import axios from 'axios';
const FALLBACK = { category: 'Other', priority: 'Medium', suggestions: [] };

export async function analyse(title, description) {
  try {
    const { data } = await axios.post(`${process.env.ML_URL}/predict`, { title, description }, { timeout: 4000 });
    return { ...FALLBACK, ...data };
  } catch (e) {
    console.warn('ML service unavailable, using defaults:', e.message);
    return FALLBACK;
  }
}
export const SLA_HOURS = { Critical: 4, High: 8, Medium: 24, Low: 72 };
