import { Router } from 'express';
import { findSubscriptionsByPhone, deleteSubscriptionsByPhone } from '../lib/storage.js';
import { sendSMS } from '../lib/sender.js';

export const router = Router();

// POST /api/sms/webhook - Twilio webhook endpoint
router.post('/webhook', async (req, res) => {
  try {
    const { From, Body } = req.body; // Twilio sends these fields
    const phone = From.replace(/\D/g, ''); // Clean phone number
    const message = Body.trim().toUpperCase();
    
    console.log(`[SMS] Received from ${phone}: "${Body}"`);
    
    if (message === 'STOP') {
      // Delete all subscriptions for this phone
      const deletedCount = await deleteSubscriptionsByPhone(phone);
      
      if (deletedCount > 0) {
        console.log(`[SMS] Deleted ${deletedCount} subscriptions for ${phone}`);
        // Twilio will send the response, we just return 200
        return res.status(200).send('OK');
      } else {
        console.log(`[SMS] No subscriptions found for ${phone}`);
        return res.status(200).send('OK');
      }
      
    } else if (message === 'LIST') {
      // Get all subscriptions for this phone
      const subscriptions = await findSubscriptionsByPhone(phone);
      
      if (subscriptions.length === 0) {
        console.log(`[SMS] No subscriptions found for ${phone}`);
        return res.status(200).send('OK');
      }
      
      // Format subscription list for SMS
      let response = `You have ${subscriptions.length} job alert(s):\n\n`;
      subscriptions.forEach((sub, index) => {
        response += `${index + 1}. ${sub.category} in ${sub.cities.join(', ')}\n`;
      });
      response += `\nText STOP to unsubscribe from all alerts.`;
      
      console.log(`[SMS] Sending list to ${phone}: ${response}`);
      
      // TODO: Send SMS response (when Twilio is connected)
      // await sendSMS(phone, response);
      
      return res.status(200).send('OK');
      
    } else {
      // Unknown command
      console.log(`[SMS] Unknown command from ${phone}: "${Body}"`);
      return res.status(200).send('OK');
    }
    
  } catch (error) {
    console.error('Error processing SMS webhook:', error);
    return res.status(500).send('Error');
  }
});

// POST /api/sms/test - Test endpoint for development
router.post('/test', async (req, res) => {
  try {
    const { phone, message } = req.body;
    
    if (!phone || !message) {
      return res.status(400).json({ error: 'phone and message are required' });
    }
    
    // Simulate the webhook logic
    const cleanPhone = phone.replace(/\D/g, '');
    const command = message.trim().toUpperCase();
    
    console.log(`[SMS TEST] Simulating from ${cleanPhone}: "${message}"`);
    
    if (command === 'STOP') {
      try {
        const deletedCount = await deleteSubscriptionsByPhone(cleanPhone);
        return res.json({ 
          success: true, 
          message: `Deleted ${deletedCount} subscriptions`,
          deletedCount 
        });
      } catch (error) {
        console.error('Error in STOP command:', error);
        return res.status(500).json({ error: 'Failed to delete subscriptions', details: error.message });
      }
      
    } else if (command === 'LIST') {
      const subscriptions = await findSubscriptionsByPhone(cleanPhone);
      return res.json({ 
        success: true, 
        subscriptions,
        count: subscriptions.length 
      });
      
    } else {
      return res.json({ 
        success: false, 
        message: 'Unknown command. Use STOP or LIST' 
      });
    }
    
  } catch (error) {
    console.error('Error in SMS test:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});
