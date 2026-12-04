export const DEFAULT_MEASUREMENT_TEMPLATES = {
  Blouse: ['Bust', 'Waist', 'Front Length', 'Shoulder', 'Sleeve', 'Arm Hole', 'Front Neck', 'Back Neck'],
  Kurti: ['Chest', 'Waist', 'Hip', 'Shoulder', 'Sleeve', 'Length', 'Neck'],
  Suit: ['Chest', 'Waist', 'Hip', 'Shoulder', 'Sleeve', 'Length', 'Bottom Waist', 'Bottom Length'],
  Shirt: ['Chest', 'Waist', 'Shoulder', 'Sleeve', 'Neck', 'Length'],
  Trousers: ['Waist', 'Hip', 'Length', 'Inseam', 'Thigh', 'Bottom'],
  Sherwani: ['Chest', 'Waist', 'Hip', 'Shoulder', 'Sleeve', 'Length', 'Neck'],
  Lehenga: ['Bust', 'Waist', 'Hip', 'Lehenga Length', 'Blouse Length', 'Shoulder', 'Sleeve'],
  Plazo: ['Waist', 'Hip', 'Length', 'Bottom Flare'],
  'Safari Suit': ['Chest', 'Waist', 'Shoulder', 'Sleeve', 'Length', 'Bottom Length'],
}

const TEMPLATES_STORAGE_KEY = 'tailor_measurement_templates'

export function getStoredMeasurementTemplates() {
  try {
    const raw = localStorage.getItem(TEMPLATES_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed
      }
    }
  } catch {
    // Fall back to default templates
  }
  return DEFAULT_MEASUREMENT_TEMPLATES
}

export function saveStoredMeasurementTemplates(templates) {
  try {
    localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(templates))
  } catch {
    // Ignore storage write restrictions
  }
}

export function resetStoredMeasurementTemplates() {
  try {
    localStorage.removeItem(TEMPLATES_STORAGE_KEY)
  } catch {
    // Ignore storage write restrictions
  }
}
