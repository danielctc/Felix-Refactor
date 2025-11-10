# Felix Admin Guide

Welcome to the Felix Admin Guide! This guide will help you manage and customize your Felix system.

## Table of Contents

1. [Getting Started](#getting-started)
2. [Creating Reports](#creating-reports)
3. [Managing Report Images](#managing-report-images)
4. [Customizing Colors and Themes](#customizing-colors-and-themes)
5. [Managing Partners](#managing-partners)
6. [Managing Users](#managing-users)
7. [Managing Advertisements](#managing-advertisements)
8. [Reference Sources](#reference-sources)
9. [Analytics and Insights](#analytics-and-insights)
10. [System Settings](#system-settings)
11. [Bento Dashboard Management](#bento-dashboard-management)

---

## Getting Started

### Accessing the Admin Panel

1. Log in to Felix with your admin account
2. Click on your profile icon in the top right
3. Look for pages starting with "Admin" in the navigation menu

### Admin Dashboard Overview

The admin section includes several tools:
- **Reports** - Create and manage analysis reports
- **Partners** - Manage partner companies and vendors
- **Users** - Control user access and credits
- **Images** - Upload images for different report types
- **Settings** - Configure system-wide options

---

## Creating Reports

### How to Create a New Report

1. **Go to Reports Page**
   - Click "Reports" in the main navigation
   - Click the "New Report" button

2. **Choose Report Type**
   - **Technology Report** - Analyze a specific technology or software
   - **Vendor Report** - Analyze a company or vendor
   - **Practice Report** - Analyze a methodology (Agile, DevOps, Security, etc.)
   - **Comparison Report** - Compare multiple options side-by-side

3. **Fill in Report Details**
   - **Subject** - What you're analyzing (e.g., "Slack", "AWS", "Kubernetes")
   - **Customization Level** - Choose how detailed you want the report:
     - Simple - Quick overview
     - Advanced - Detailed analysis
     - Maximum - Comprehensive deep-dive

4. **Add Custom Instructions** (Optional)
   - Add specific things you want included
   - Mention particular aspects to focus on
   - Request specific data or comparisons

5. **Click "Generate Report"**
   - The system will start creating your report
   - This usually takes 2-5 minutes
   - You'll see a progress indicator

### Viewing Reports

- All reports appear on the main Reports page
- Click any report to view it
- Use filters to find specific reports:
  - Filter by type (Technology, Vendor, etc.)
  - Search by name
  - Sort by date or status

### Editing Reports

Reports are AI-generated, but you can:
- Regenerate sections that need updating
- Export to PDF for sharing
- Mark reports as "Featured" to highlight them

---

## Managing Report Images

Each report type can have a custom header image. Here's how to manage them:

### Accessing Image Manager

1. Go to **Admin** → **Generate Placeholder Images**
2. You'll see cards for each report type

### Uploading Custom Images

1. **Click "Upload Image"** on any report type card
2. **Choose your image file**
   - File must be under 5MB
   - Formats: PNG, JPEG, or WebP
   - Minimum size: 800x450 pixels
   - Recommended: 16:9 aspect ratio (like 1536x864 or 1920x1080)

3. **Wait for upload to complete**
   - You'll see a success message when done
   - The image is now live on that report type

### Generating Images with AI

Don't have an image? Let AI create one:

1. **Click "Generate with AI"** on any report type
2. Wait for the AI to create an image (takes 10-20 seconds)
3. The image is automatically uploaded and set

### Tips for Best Results

- **Use high-quality images** - Blurry images look unprofessional
- **Match the theme** - Each report type has colors (Technology = blue, Practice = orange, etc.)
- **Keep it simple** - Abstract or clean images work best
- **Test on mobile** - Make sure images look good on small screens

---

## Customizing Colors and Themes

Felix uses a design system with semantic colors. Here's how to customize them:

### Understanding the Color System

Felix uses **HSL colors** (Hue, Saturation, Lightness):
- Hue: The color (0-360)
- Saturation: How vivid (0-100%)
- Lightness: How bright (0-100%)

### Changing Colors

1. **Open the design files**
   - Main colors: `src/index.css`
   - Additional config: `tailwind.config.ts`

2. **Find the color tokens**
   ```css
   --primary: 210 100% 50%;  /* Main blue color */
   --secondary: 220 14% 96%; /* Light gray */
   --accent: 210 100% 60%;   /* Accent blue */
   ```

3. **Update colors**
   - Change the numbers to your desired color
   - Keep the HSL format (three numbers separated by spaces)
   - Test in both light and dark mode

### Report Type Colors

Each report type has its own color scheme:
- **Technology** - Blue (`hsl(210, 100%, 50%)`)
- **Practice** - Orange (`hsl(25, 95%, 53%)`)
- **Comparison** - Purple (`hsl(280, 65%, 60%)`)
- **Vendor** - Green (`hsl(160, 84%, 39%)`)

### Color Dos and Don'ts

**✅ DO:**
- Use HSL format only
- Test in both light and dark mode
- Ensure good contrast for readability
- Update both `index.css` and `tailwind.config.ts`

**❌ DON'T:**
- Use hex colors (#FF0000)
- Use RGB colors (rgb(255, 0, 0))
- Mix HSL with other formats
- Forget to test dark mode

---

## Managing Partners

Partners are vendors and companies featured in reports.

### Adding a New Partner

1. **Go to Admin → Partners**
2. **Click "Add Partner"**
3. **Fill in details:**
   - Partner Name (e.g., "Atlassian", "Microsoft")
   - Category (vendor, technology, service)
   - Logo URL (optional)
   - Website URL
   - Description

4. **Set weighting** (how often they appear in reports)
   - Standard: Normal frequency
   - Prioritized: Appears more often
   - De-prioritized: Appears less often

5. **Click Save**

### Bulk Importing Partners

Have many partners to add?

1. **Prepare a CSV file** with columns:
   - name
   - category
   - website
   - description

2. **Go to Admin → Partners → Bulk Import**
3. **Upload your CSV**
4. **Review and confirm**

### Managing Partner Visibility

- **Veto Queue** - Review partners flagged for removal
- **Edit Partner** - Update information anytime
- **Delete Partner** - Remove permanently (use carefully!)

---

## Managing Users

Control who can access Felix and how many credits they have.

### Viewing Users

1. **Go to Admin → Users**
2. See all registered users with:
   - Email address
   - Role (admin, user)
   - Credit balance
   - Last active date

### Giving Credits to Users

1. **Find the user** in the list
2. **Click "Manage Credits"**
3. **Choose action:**
   - Add Credits - Give them more credits
   - Set Credits - Set exact amount
   - Reset Credits - Return to default

4. **Enter amount** and save

### Changing User Roles

1. **Find the user** in the list
2. **Click the role dropdown**
3. **Select new role:**
   - Admin - Full access to everything
   - User - Standard access only

### User Activity

- View recent activity for any user
- See what reports they've created
- Check credit usage history

---

## Managing Advertisements

Display ads in your reports (optional feature).

### Creating an Advertisement

1. **Go to Admin → Advertisements**
2. **Click "Create Ad"**
3. **Fill in details:**
   - Ad Title
   - Description
   - Target URL (where clicks go)
   - Image URL (banner image)
   - Start Date
   - End Date

4. **Choose placement:**
   - Sidebar - Appears in report sidebar
   - Header - Top of reports
   - Footer - Bottom of reports

5. **Click Save**

### Managing Active Ads

- **Edit** - Update ad details
- **Pause** - Stop showing without deleting
- **Delete** - Remove permanently
- **View Stats** - See impressions and clicks

### Tips for Effective Ads

- Use clear, professional images
- Keep text short and compelling
- Test different placements
- Update regularly to keep fresh

---

## Reference Sources

Manage trusted sources that Felix uses for research.

### Adding a Reference Source

1. **Go to Admin → Reference Sources**
2. **Click "Add Source"**
3. **Fill in:**
   - Source Name (e.g., "TechCrunch", "Gartner")
   - URL
   - Type (news, research, vendor)
   - Reliability score (1-10)

4. **Click Save**

### Why Reference Sources Matter

Felix uses these sources when:
- Researching for reports
- Fact-checking information
- Finding recent news and updates
- Citing authoritative data

### Best Practices

- Include diverse source types (news, research, official docs)
- Prioritize authoritative sources
- Update URLs if sources move
- Remove outdated or unreliable sources

---

## Analytics and Insights

Track how Felix is being used.

### Viewing Analytics

1. **Go to Admin → Analytics**
2. **See key metrics:**
   - Total reports generated
   - Active users
   - Most popular report types
   - Average generation time
   - Credit usage trends

### Report Performance

- **Quality Scores** - How well reports are performing
- **Most Viewed** - Which reports get the most traffic
- **Cost Analysis** - How much each report costs to generate

### Using Analytics to Improve

- Identify popular report types to prioritize
- Find bottlenecks in report generation
- Monitor user engagement
- Track system performance

---

## System Settings

Configure global system options.

### Accessing Settings

1. **Go to Admin → Settings**
2. **Navigate between tabs:**
   - General
   - Report Defaults
   - AI Configuration
   - Email Settings

### General Settings

- **Site Name** - Change from "Felix" if needed
- **Logo** - Upload custom logo
- **Timezone** - Set for correct timestamps
- **Language** - Default interface language

### Report Defaults

Configure default settings for new reports:
- Default detail level
- Default chart styles
- Default themes
- Auto-publish settings

### AI Configuration

Control how AI generates reports:
- Model selection (faster vs. more detailed)
- Temperature (creativity level)
- Max tokens (response length)
- Prompt templates

### Email Settings

Configure email notifications:
- SMTP settings for sending emails
- Email templates
- Notification preferences
- Email branding

---

## Troubleshooting Common Issues

### "Image won't upload"

**Check:**
- File size under 5MB?
- Correct format (PNG, JPEG, WebP)?
- Minimum 800x450 pixels?
- 16:9 aspect ratio?

**Solution:** Resize or convert your image before uploading.

---

### "Report generation failed"

**Check:**
- Is the subject clear and specific?
- Are there enough credits?
- Is the AI service available?

**Solution:** Try again with a more specific subject, or check system status.

---

### "Colors look wrong"

**Check:**
- Are you using HSL format?
- Did you update both `index.css` and `tailwind.config.ts`?
- Did you test in dark mode?

**Solution:** Review the color format and ensure consistency across files.

---

### "Can't find admin menu"

**Check:**
- Is your account an admin?
- Are you logged in?

**Solution:** Contact system administrator to grant admin role.

---

## Best Practices

### Daily Tasks
- ✅ Check new user registrations
- ✅ Review report queue
- ✅ Monitor system health

### Weekly Tasks
- ✅ Update partner database
- ✅ Review analytics
- ✅ Check ad performance
- ✅ Update reference sources

### Monthly Tasks
- ✅ Audit user credits
- ✅ Review and update images
- ✅ Optimize system settings
- ✅ Export analytics reports

---

## Getting Help

### Need More Help?

If this guide doesn't answer your question:

1. **Check the system logs** (Admin → Settings → Logs)
2. **Review recent changes** (History tab)
3. **Contact technical support** with:
   - What you were trying to do
   - What happened instead
   - Screenshots if possible
   - Any error messages

### Useful Resources

- Felix Documentation: `/docs`
- Video Tutorials: [Link to videos]
- Community Forum: [Link to forum]
- Support Email: [Your support email]

---

## Bento Dashboard Management

The Felix dashboard uses a "bento-style" layout with 10 distinct content blocks arranged in a responsive grid.

### Accessing Bento Management

1. **Go to Admin → Bento Management**
2. See all 10 bento components with their status and details

### Understanding Bento Components

Each bento component has:
- **BENTO-XX ID** - Unique identifier (BENTO-01 through BENTO-10)
- **Content Type** - Type of content (hero, image, reports, analytics, etc.)
- **Status** - Active (has content) or Empty (placeholder)
- **Order** - Position in the layout (1-10)
- **Grid Span** - Layout size (e.g., lg:col-span-7 lg:row-span-2)
- **Description** - What the component displays

### Current Bento Layout

The 10 components are:

1. **BENTO-01: Hero Welcome** (Order 1)
   - Main dashboard hero with welcome message
   - Grid: 7 columns × 2 rows
   - Edit in: Admin → Settings

2. **BENTO-02: Hero Video/Image** (Order 2)
   - Primary hero artwork or video
   - Grid: 5 columns × 2 rows
   - Edit in: Admin → Settings

3. **BENTO-03: Evidence Runway Image** (Order 3)
   - Secondary imagery showcase
   - Grid: 5 columns × 1 row
   - Edit in: Admin → Settings

4. **BENTO-04: Quick Start Templates** (Order 4)
   - Featured templates and shortcuts
   - Grid: 7 columns × 2 rows
   - Edit in: Admin → Quick Start Templates

5. **BENTO-05: Analyst Pick Reports** (Order 5)
   - Curated featured reports
   - Grid: 7 columns × 1 row
   - Edit in: Reports (mark as featured)

6. **BENTO-06: Analytics Snapshot** (Order 6)
   - Workspace activity metrics
   - Grid: 5 columns × 1 row
   - Edit in: Admin → Analytics

7. **BENTO-07: Community Pick Reports** (Order 7)
   - Community-selected reports
   - Grid: 7 columns × 1 row
   - Edit in: Reports (mark as featured)

8. **BENTO-08: Getting Started Resources** (Order 8)
   - Quick access links
   - Grid: 5 columns × 1 row

9. **BENTO-09: Recent Reports** (Order 9)
   - Recently created reports
   - Grid: 7 columns × 1 row
   - Automatically populated

10. **BENTO-10: Partner Spotlight Ad** (Order 10)
    - Sponsored partner ad
    - Grid: 5 columns × 1 row
    - Edit in: Admin → Advertisements

### Reordering Bento Components

You can reorder the bento layout using drag-and-drop:

1. **Go to Admin → Bento Management**
2. **Drag any component** by clicking and holding
3. **Drop it** in the desired position
4. **Changes save automatically**
5. **View the dashboard** to see the new layout

### Finding Components in Dev Tools

Each bento component has a `data-bento` attribute for easy identification:

- Open browser DevTools (F12)
- Use Ctrl+F to search for `data-bento`
- Find specific components like `data-bento="hero-welcome"`

### Tips for Bento Layout

- **Alternating pattern** - Images alternate left/right for visual flow
- **Gap spacing** - Consistent 4-6 spacing between components
- **Responsive** - Layout adjusts for mobile, tablet, desktop
- **Content balance** - Mix of hero, images, reports, and analytics

---

## Quick Reference

### Common Admin URLs

- Dashboard: `/`
- Reports: `/reports`
- Image Manager: `/admin/generate-placeholder-images`
- Partners: `/admin/partners`
- Users: `/admin/users`
- Analytics: `/admin/analytics`
- Settings: `/admin/settings`
- Bento Management: `/admin/bento-management`

### Keyboard Shortcuts

- `Ctrl/Cmd + K` - Quick search
- `Ctrl/Cmd + N` - New report
- `Ctrl/Cmd + S` - Save changes
- `Ctrl/Cmd + /` - Help menu

---

## Updates and Changelog

### Version History

Check `/docs/CHANGELOG.md` for:
- New features
- Bug fixes
- System updates
- Breaking changes

---

**Last Updated:** January 2025  
**Guide Version:** 1.0  
**System Version:** Felix Admin Panel

Need to update this guide? Edit `/docs/admin-guide.md`
