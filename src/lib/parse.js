// Parse Markdown job listings from SimplifyJobs README
// listing shape: { company, role, location, applyUrl, simplifyUrl, category, daysOld }
export function parseJobListings(markdown, category) {
  try {
    const listings = [];
    
    // Find the category section in the Markdown
    // Look for the specific category header pattern
    const categoryPatterns = [
      new RegExp(`## 💻 ${category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} Internship Roles`, 'i'),
      new RegExp(`## 📱 ${category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} Internship Roles`, 'i'),
      new RegExp(`## 🧠 ${category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} Internship Roles`, 'i'),
      new RegExp(`## 💰 ${category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} Internship Roles`, 'i'),
      new RegExp(`## 🔧 ${category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} Internship Roles`, 'i'),
      new RegExp(`## 📊 ${category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} Internship Roles`, 'i'),
      new RegExp(`## ${category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'),
      new RegExp(`### ${category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'),
      new RegExp(`# ${category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i')
    ];
    
    let categoryMatch = null;
    for (const pattern of categoryPatterns) {
      categoryMatch = markdown.match(pattern);
      if (categoryMatch) break;
    }
    
    if (!categoryMatch) {
      console.log(`[parse] Category section not found: ${category}`);
      return listings;
    }
    
    // Find the table after the category header
    const tableStart = markdown.indexOf(categoryMatch[0]);
    const nextHeaderMatch = markdown.substring(tableStart + categoryMatch[0].length).match(/^#{1,6}\s/m);
    const tableEnd = nextHeaderMatch ? tableStart + categoryMatch[0].length + nextHeaderMatch.index : markdown.length;
    const tableSection = markdown.substring(tableStart, tableEnd);
    
    // Parse HTML table rows within the Markdown
    const rowRegex = /<tr[^>]*>(.*?)<\/tr>/gs;
    const rows = tableSection.match(rowRegex) || [];
    
    for (const row of rows) {
      const listing = parseHtmlTableRow(row, category);
      if (listing) {
        listings.push(listing);
      }
    }
    
    console.log(`[parse] Parsed ${listings.length} job listings for ${category}`);
    return listings;
    
  } catch (error) {
    console.error(`[parse] Error parsing job listings for ${category}:`, error);
    return [];
  }
}

// Parse a single HTML table row into a job listing
function parseHtmlTableRow(rowHtml, category) {
  try {
    // Extract company name and link
    const companyMatch = rowHtml.match(/<a[^>]*href="([^"]*)"[^>]*>([^<]+)<\/a>/);
    if (!companyMatch) return null;
    
    const company = companyMatch[2].trim();
    const simplifyUrl = companyMatch[1];
    
    // Extract role title
    const roleMatch = rowHtml.match(/<td[^>]*>([^<]+)<\/td>/);
    if (!roleMatch) return null;
    
    const role = roleMatch[1].trim();
    
    // Extract location (third cell) - get all td elements and take the 3rd one
    const tdMatches = rowHtml.match(/<td[^>]*>([^<]+)<\/td>/g);
    if (!tdMatches || tdMatches.length < 3) return null;
    
    const location = tdMatches[2].replace(/<[^>]*>/g, '').trim();
    
    // Extract apply URL
    const applyMatch = rowHtml.match(/<a[^>]*href="([^"]*)"[^>]*><img[^>]*alt="Apply"/);
    const applyUrl = applyMatch ? applyMatch[1] : '';
    
    // Extract days old
    const daysMatch = rowHtml.match(/<td[^>]*>(\d+)d<\/td>/);
    const daysOld = daysMatch ? parseInt(daysMatch[1]) : 0;
    
    return {
      company,
      role,
      location: normalizeLocation(location),
      applyUrl,
      simplifyUrl,
      category,
      daysOld
    };
    
  } catch (error) {
    console.error('[parse] Error parsing HTML table row:', error);
    return null;
  }
}

// Normalize location names to match our city validation
function normalizeLocation(location) {
  // Remove country suffixes and normalize
  const normalized = location
    .replace(/,?\s*(USA|US|United States|UK|United Kingdom|Canada|CA)$/i, '')
    .replace(/,?\s*(Remote|Virtual|Anywhere)$/i, 'Remote')
    .trim();
  
  // Map common variations
  const locationMap = {
    'New York City': 'NYC',
    'San Francisco Bay Area': 'SF',
    'Los Angeles': 'LA',
    'Washington DC': 'DC',
    'Washington D.C.': 'DC'
  };
  
  return locationMap[normalized] || normalized;
}
