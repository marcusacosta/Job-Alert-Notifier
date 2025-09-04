import { Router } from 'express';
import { findAllSubscriptions } from '../lib/storage.js';
import { getJobListings } from '../lib/fetchRepo.js';
import { parseJobListings } from '../lib/parse.js';
import { matches } from '../lib/match.js';
import { keyFor, isSeen, markSeen } from '../lib/dedupe.js';
import { sendSMS } from '../lib/sender.js';

export const router = Router();

// POST /api/run?key=CRON_KEY - Main job alert cycle
router.post('/run', async (req, res) => {
  try {
    if (req.query.key !== process.env.CRON_KEY) {
      return res.status(401).json({ error: 'unauthorized' });
    }

    console.log('[CRON] Starting job alert cycle...');
    
    // Get all active subscriptions
    const subscriptions = await findAllSubscriptions();
    console.log(`[CRON] Found ${subscriptions.length} active subscriptions`);
    
    if (subscriptions.length === 0) {
      return res.json({ status: 'completed', message: 'No active subscriptions found' });
    }
    
    // Group subscriptions by category to avoid duplicate fetching
    const categories = [...new Set(subscriptions.map(sub => sub.category))];
    console.log(`[CRON] Fetching jobs for categories: ${categories.join(', ')}`);
    
    let totalNewJobs = 0;
    let totalAlertsSent = 0;
    
    // Process each category
    for (const category of categories) {
      console.log(`[CRON] Processing category: ${category}`);
      
      // Fetch job listings for this category
      const fetchResult = await getJobListings(category);
      if (!fetchResult.success) {
        console.error(`[CRON] Failed to fetch jobs for ${category}:`, fetchResult.error);
        continue;
      }
      
      // Parse job listings
      const listings = parseJobListings(fetchResult.html, category);
      console.log(`[CRON] Found ${listings.length} total jobs for ${category}`);
      
      // Filter for new jobs only
      const newListings = listings.filter(listing => {
        const key = keyFor(listing);
        return !isSeen(key);
      });
      
      console.log(`[CRON] Found ${newListings.length} NEW jobs for ${category}`);
      totalNewJobs += newListings.length;
      
      // Find subscriptions that match these new jobs
      const categorySubscriptions = subscriptions.filter(sub => sub.category === category);
      
      for (const subscription of categorySubscriptions) {
        const matchingJobs = newListings.filter(job => matches(subscription, job));
        
        if (matchingJobs.length > 0) {
          console.log(`[CRON] Found ${matchingJobs.length} matching jobs for ${subscription.phone}`);
          
          // Send SMS alert
          const message = formatJobAlert(matchingJobs, subscription);
          const smsResult = await sendSMS(subscription.phone, message);
          
          if (smsResult.ok) {
            totalAlertsSent++;
            console.log(`[CRON] Sent alert to ${subscription.phone}`);
          } else {
            console.error(`[CRON] Failed to send alert to ${subscription.phone}`);
          }
        }
      }
      
      // Mark all new jobs as seen
      newListings.forEach(listing => {
        const key = keyFor(listing);
        markSeen(key);
      });
    }
    
    console.log(`[CRON] Cycle completed: ${totalNewJobs} new jobs, ${totalAlertsSent} alerts sent`);
    
    return res.json({
      status: 'completed',
      totalNewJobs,
      totalAlertsSent,
      categoriesProcessed: categories.length
    });
    
  } catch (error) {
    console.error('[CRON] Error in job alert cycle:', error);
    return res.status(500).json({ error: 'Job alert cycle failed', details: error.message });
  }
});

// Format job alert message for SMS
function formatJobAlert(jobs, subscription) {
  let message = `New ${subscription.category} jobs in ${subscription.cities.join(', ')}:\n\n`;
  
  jobs.slice(0, 3).forEach((job, index) => {
    message += `${index + 1}. ${job.company} - ${job.role}\n`;
    message += `   Location: ${job.location}\n`;
    if (job.applyUrl) {
      message += `   Apply: ${job.applyUrl}\n`;
    }
    message += '\n';
  });
  
  if (jobs.length > 3) {
    message += `...and ${jobs.length - 3} more jobs!\n\n`;
  }
  
  message += 'Text STOP to unsubscribe.';
  
  return message;
}

// POST /api/clear-seen - Clear the seen jobs list for testing
router.post('/clear-seen', (req, res) => {
  // Clear the seen set in dedupe.js
  clearSeen();
  return res.json({ success: true, message: 'Seen jobs list cleared' });
});

// GET /api/test-jobs?category=Software Engineering - Test job fetching and parsing
router.get('/test-jobs', async (req, res) => {
  try {
    const { category } = req.query;
    
    if (!category) {
      return res.status(400).json({ error: 'category parameter is required' });
    }
    
    console.log(`[TEST] Testing job fetching for category: ${category}`);
    
    // Fetch job listings
    const fetchResult = await getJobListings(category);
    
    if (!fetchResult.success) {
      return res.status(500).json({ 
        error: 'Failed to fetch jobs', 
        details: fetchResult.error 
      });
    }
    
    // Parse job listings
    const listings = parseJobListings(fetchResult.html, category);
    
    return res.json({
      success: true,
      category,
      fetchedAt: fetchResult.fetchedAt,
      totalListings: listings.length,
      listings: listings.slice(0, 5), // Show first 5 listings
      sampleListing: listings[0] || null,
      debug: {
        htmlLength: fetchResult.html.length,
        htmlPreview: fetchResult.html.substring(0, 500) + '...'
      }
    });
    
  } catch (error) {
    console.error('[TEST] Error testing job fetching:', error);
    return res.status(500).json({ error: 'Test failed', details: error.message });
  }
});
