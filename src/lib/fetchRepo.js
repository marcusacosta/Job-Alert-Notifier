// Fetch job listings from SimplifyJobs GitHub repo for a specific category
export async function getJobListings(category) {
  try {
    // Map category names to GitHub anchor links
    const categoryMap = {
      'Software Engineering': 'software-engineering-internship-roles',
      'Product Management': 'product-management-internship-roles',
      'Data Science, AI & Machine Learning': 'data-science-ai--machine-learning-internship-roles',
      'Quantitative Finance': 'quantitative-finance-internship-roles',
      'Hardware Engineering': 'hardware-engineering-internship-roles',
      'Other': 'other-internship-roles'
    };

    const anchor = categoryMap[category];
    if (!anchor) {
      throw new Error(`Unknown category: ${category}`);
    }

    // Fetch the full README (anchor links don't work with raw URLs)
    const url = `https://raw.githubusercontent.com/SimplifyJobs/Summer2026-Internships/dev/README.md`;
    
    console.log(`[fetchRepo] Fetching jobs for category: ${category}`);
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch jobs: ${response.status} ${response.statusText}`);
    }
    
    const html = await response.text();
    
    return {
      success: true,
      category,
      html,
      fetchedAt: new Date().toISOString()
    };
    
  } catch (error) {
    console.error(`[fetchRepo] Error fetching jobs for ${category}:`, error);
    return {
      success: false,
      category,
      error: error.message,
      html: ''
    };
  }
}
