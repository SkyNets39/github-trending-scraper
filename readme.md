# GitHub Trending Contributors Scraper

A Node.js application that scrapes GitHub trending repositories, extracts contributor information, and stores detailed profile data in a PostgreSQL database.

## Overview

This scraper automates the process of:

1. Finding trending repositories on GitHub
2. Extracting contributors from each repository
3. Scraping detailed profile information for each contributor
4. Storing the data in a structured PostgreSQL database

## Architecture

The application consists of three main components:

### 1. Authentication Module (`loginWithCookies.js`)

Handles GitHub authentication using saved cookies to avoid rate limiting and access restrictions.

### 2. Cookie Setup (`manual_github_login_and_save_cookies.js`)

One-time setup script for manual GitHub login and cookie extraction.

### 3. Main Scraper (`github_trending.js`)

Core scraping logic that orchestrates the entire data collection process.

## Prerequisites

- Node.js (v14+)
- PostgreSQL database (Neon DB or similar)
- Valid GitHub account
- Required npm packages:
  - `puppeteer-extra`
  - `puppeteer-extra-plugin-stealth`
  - `pg` (PostgreSQL client)
  - `puppeteer`

## Installation

```bash
npm install puppeteer-extra puppeteer-extra-plugin-stealth pg puppeteer
```

## Setup Process

### Step 1: Database Configuration

Update the connection string in `github_trending.js`:

```javascript
const client = new pg_1.Client({
  connectionString: "your-postgresql-connection-string-here",
});
```

### Step 2: GitHub Authentication

1. Run the cookie setup script:

```bash
node manual_github_login_and_save_cookies.js
```

2. Manually log in to GitHub (including 2FA if enabled)
3. The script will save your cookies to `github_cookies.json`

### Step 3: Run the Scraper

```bash
node github_trending.js
```

## Database Schema

The scraper creates a `github_trending_profiles` table with the following structure:

| Column              | Type               | Description                             |
| ------------------- | ------------------ | --------------------------------------- |
| `github_url`        | TEXT (Primary Key) | GitHub profile URL                      |
| `repo_url`          | TEXT               | Source trending repository URL          |
| `organization`      | TEXT               | User's organization                     |
| `location`          | TEXT               | User's location                         |
| `timezone`          | TEXT               | User's timezone                         |
| `personal_page_url` | TEXT               | Personal website URL                    |
| `orcid_url`         | TEXT               | ORCID profile URL                       |
| `x_url`             | TEXT               | X (Twitter) profile URL                 |
| `linkedin_url`      | TEXT               | LinkedIn profile URL                    |
| `email`             | TEXT               | Email address                           |
| `statistics`        | JSONB              | Follower/star counts                    |
| `pinned_repos`      | JSONB              | Pinned repositories with README content |

## Features

### Data Collection

- **Trending Repositories**: Automatically discovers current trending repos
- **Contributor Extraction**: Finds all contributors for each trending repository
- **Profile Scraping**: Collects comprehensive profile information
- **README Content**: Extracts README content from pinned repositories
- **Social Links**: Discovers ORCID, X/Twitter, LinkedIn profiles
- **Contact Information**: Extracts email addresses when available

### Technical Features

- **Stealth Mode**: Uses puppeteer-extra-plugin-stealth to avoid detection
- **Cookie Authentication**: Maintains login state across requests
- **Error Handling**: Graceful handling of failed requests
- **Database Deduplication**: ON CONFLICT DO NOTHING prevents duplicates
- **Infinite Scroll**: Handles dynamic content loading on contributor pages

## Code Structure

### Main Scraper Flow (`github_trending.js`)

```javascript
// 1. Database setup and connection
// 2. Browser initialization with cookies
// 3. Visit GitHub trending page
// 4. Extract trending repository URLs
// 5. For each repository:
//    - Visit contributors page
//    - Extract contributor URLs
//    - For each contributor:
//      - Scrape profile information
//      - Visit pinned repositories
//      - Extract README content
//      - Store data in database
```

### Authentication Flow (`loginWithCookies.js`)

```javascript
// 1. Launch Puppeteer browser
// 2. Load saved cookies from JSON file
// 3. Navigate to GitHub
// 4. Verify login status
// 5. Return authenticated browser instance
```

### Cookie Setup (`manual_github_login_and_save_cookies.js`)

```javascript
// 1. Launch browser in non-headless mode
// 2. Navigate to GitHub login
// 3. Wait for manual authentication
// 4. Extract and save cookies
// 5. Close browser
```

## Data Extraction Methods

### Profile Information

- **XPath Selectors**: Used for complex element targeting
- **CSS Selectors**: Standard DOM querying
- **Text Extraction**: Clean text content extraction
- **Link Discovery**: Pattern matching for social media URLs

### Repository Data

- **README Scraping**: Markdown content extraction
- **Repository Metadata**: URL and basic information
- **Error Handling**: Fallback for inaccessible repositories

## Error Handling

The scraper includes comprehensive error handling:

- **Network Timeouts**: 60-second timeout for page loads
- **Missing Elements**: Graceful handling of optional profile fields
- **Database Conflicts**: Duplicate prevention with UPSERT logic
- **Authentication Failures**: Cookie validation and fallback
- **Rate Limiting**: Stealth plugin to avoid detection

## Performance Considerations

- **Sequential Processing**: Processes contributors one by one to avoid overwhelming GitHub
- **Infinite Scroll Simulation**: Ensures all contributors are loaded
- **Connection Pooling**: Efficient database connection management
- **Memory Management**: Browser cleanup after completion

## Usage Examples

### Basic Usage

```bash
node github_trending.js
```

### Database Query Examples

```sql
-- Get all profiles with email addresses
SELECT github_url, email FROM github_trending_profiles WHERE email IS NOT NULL;

-- Count contributors by location
SELECT location, COUNT(*) FROM github_trending_profiles GROUP BY location;

-- Find profiles with specific social media presence
SELECT github_url, x_url, linkedin_url
FROM github_trending_profiles
WHERE x_url IS NOT NULL AND linkedin_url IS NOT NULL;
```

## Limitations

- **Rate Limiting**: GitHub may impose rate limits on frequent requests
- **Authentication Required**: Requires valid GitHub login cookies
- **Dynamic Content**: Some profile information may not be available
- **Maintenance**: GitHub UI changes may require selector updates

## Security Considerations

- **Cookie Security**: Store `github_cookies.json` securely
- **Database Credentials**: Use environment variables for connection strings
- **Personal Data**: Handle scraped email addresses according to privacy laws
- **Rate Limiting**: Respect GitHub's terms of service

## Troubleshooting

### Common Issues

1. **Authentication Failures**

   - Re-run cookie setup script
   - Check if 2FA is properly handled
   - Verify cookie file exists and is valid

2. **Database Connection Errors**

   - Verify connection string format
   - Check database server availability
   - Ensure SSL mode is correctly configured

3. **Scraping Failures**

   - GitHub may have changed their HTML structure
   - Update CSS/XPath selectors accordingly
   - Check for rate limiting or IP blocking

4. **Empty Results**
   - Verify trending page accessibility
   - Check if selectors match current GitHub layout
   - Ensure JavaScript is properly executing

## Maintenance

- **Selector Updates**: Monitor GitHub UI changes
- **Cookie Refresh**: Periodically update authentication cookies
- **Database Cleanup**: Remove outdated or duplicate entries
- **Performance Monitoring**: Track scraping success rates

## Legal and Ethical Considerations

- **Terms of Service**: Ensure compliance with GitHub's ToS
- **Rate Limits**: Implement appropriate delays between requests
- **Data Privacy**: Handle personal information responsibly
- **Public Data**: Only scrape publicly available information

## Future Enhancements

- **Parallel Processing**: Multi-threaded contributor processing
- **API Integration**: Use GitHub API where possible
- **Data Validation**: Enhanced data quality checks
- **Monitoring**: Real-time scraping status dashboard
- **Configuration**: External configuration file support
