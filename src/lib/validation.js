// Validation utilities for subscription data

// City normalization mapping
const CITY_ALIASES = {
  'los angeles': 'LA',
  'la': 'LA',
  'san francisco': 'SF',
  'sf': 'SF',
  'new york': 'NYC',
  'nyc': 'NYC',
  'new york city': 'NYC',
  'seattle': 'Seattle',
  'boston': 'Boston',
  'austin': 'Austin',
  'chicago': 'Chicago',
  'denver': 'Denver',
  'miami': 'Miami',
  'atlanta': 'Atlanta',
  'dallas': 'Dallas',
  'phoenix': 'Phoenix',
  'portland': 'Portland',
  'san diego': 'San Diego',
  'remote': 'Remote',
  'anywhere': 'Remote'
};

// Valid categories from SimplifyJobs GitHub repo
const VALID_CATEGORIES = [
  'Software Engineering',
  'Product Management',
  'Data Science, AI & Machine Learning',
  'Quantitative Finance',
  'Hardware Engineering',
  'Other'
];

/**
 * Validates and normalizes a phone number to 10 digits
 * @param {string} phone - Raw phone number input
 * @returns {object} - { valid: boolean, normalized: string, error?: string }
 */
export function validatePhone(phone) {
  if (!phone || typeof phone !== 'string') {
    return { valid: false, error: 'Phone number is required' };
  }

  // Remove all non-digit characters
  const digits = phone.replace(/\D/g, '');
  
  if (digits.length === 10) {
    return { valid: true, normalized: digits };
  }
  
  if (digits.length === 11 && digits.startsWith('1')) {
    return { valid: true, normalized: digits.slice(1) };
  }
  
  return { 
    valid: false, 
    error: 'Phone number must be 10 digits (or 11 digits starting with 1)' 
  };
}

/**
 * Validates and normalizes a category
 * @param {string} category - Category input
 * @returns {object} - { valid: boolean, normalized: string, error?: string }
 */
export function validateCategory(category) {
  if (!category || typeof category !== 'string') {
    return { valid: false, error: 'Category is required' };
  }

  const normalized = category.trim();
  
  if (VALID_CATEGORIES.includes(normalized)) {
    return { valid: true, normalized };
  }
  
  return { 
    valid: false, 
    error: `Invalid category. Must be one of: ${VALID_CATEGORIES.join(', ')}` 
  };
}

/**
 * Validates and normalizes city names
 * @param {string[]} cities - Array of city names
 * @returns {object} - { valid: boolean, normalized: string[], error?: string }
 */
export function validateCities(cities) {
  if (!Array.isArray(cities) || cities.length === 0) {
    return { valid: false, error: 'At least one city is required' };
  }

  const normalized = [];
  const errors = [];

  for (const city of cities) {
    if (typeof city !== 'string' || !city.trim()) {
      errors.push('All cities must be non-empty strings');
      continue;
    }

    const normalizedCity = normalizeCity(city.trim());
    if (normalizedCity && !normalized.includes(normalizedCity)) {
      normalized.push(normalizedCity);
    }
  }

  if (errors.length > 0) {
    return { valid: false, error: errors.join('; ') };
  }

  if (normalized.length === 0) {
    return { valid: false, error: 'No valid cities provided' };
  }

  return { valid: true, normalized };
}

/**
 * Normalizes a city name using aliases
 * @param {string} city - Raw city name
 * @returns {string|null} - Normalized city name or null if invalid
 */
function normalizeCity(city) {
  const lower = city.toLowerCase();
  return CITY_ALIASES[lower] || city;
}

/**
 * Updates the valid categories list (called when we fetch the README)
 * @param {string[]} categories - New list of valid categories
 */
export function updateValidCategories(categories) {
  VALID_CATEGORIES.length = 0;
  VALID_CATEGORIES.push(...categories);
}
