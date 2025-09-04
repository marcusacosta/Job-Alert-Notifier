import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { validatePhone, validateCategory, validateCities } from '../lib/validation.js';
import { saveSubscription } from '../lib/storage.js';

export const router = Router();

// POST /api/subscriptions  body: { phone, category, cities[] }
router.post('/', async (req, res) => {
  try {
    const { phone, category, cities } = req.body;
    
    // Validate phone number
    const phoneValidation = validatePhone(phone);
    if (!phoneValidation.valid) {
      return res.status(400).json({ error: phoneValidation.error });
    }
    
    // Validate category
    const categoryValidation = validateCategory(category);
    if (!categoryValidation.valid) {
      return res.status(400).json({ error: categoryValidation.error });
    }
    
    // Validate cities
    const citiesValidation = validateCities(cities);
    if (!citiesValidation.valid) {
      return res.status(400).json({ error: citiesValidation.error });
    }
    
    // Create and save subscription
    const id = uuid();
    const subscription = {
      id,
      phone: phoneValidation.normalized,
      category: categoryValidation.normalized,
      cities: citiesValidation.normalized,
      createdAt: new Date().toISOString()
    };
    
    await saveSubscription(subscription);
    
    return res.status(201).json(subscription);
  } catch (error) {
    console.error('Error creating subscription:', error);
    return res.status(500).json({ error: 'Failed to create subscription' });
  }
});

