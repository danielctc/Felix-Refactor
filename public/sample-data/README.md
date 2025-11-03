# Sample Data for Testing

## Partner Data

### File: `partners-sample.json`

This JSON file contains 10 sample partner records for testing the bulk import feature.

**How to use:**
1. Navigate to `/admin/partners` in your application
2. Click on the "Bulk import" tab
3. Upload the `partners-sample.json` file
4. Optionally upload logo images (see instructions below)

### Logo Images

For testing with logos, you can:

1. **Use placeholder services:**
   - Visit https://via.placeholder.com/200x200.png to download sample logos
   - Or use https://ui-avatars.com/api/?name=Company+Name&size=200

2. **Name your logo files to match partners:**
   - `cloudtech-solutions.png`
   - `datasync-pro.png`
   - `securenet-systems.png`
   - etc.

3. **Upload process:**
   - Select your logo files in the bulk import dialog
   - The system will automatically match logos to partners based on the filename (matching the slug field)

### Partner Fields Explained

- **name**: Display name of the partner
- **slug**: URL-friendly identifier (must be unique)
- **description**: Brief description of what the partner does
- **website_url**: Partner's website URL
- **category**: Business category/type
- **is_active**: Whether the partner is currently active
- **sponsored**: Whether this is a sponsored/premium partner
- **tags**: Array of technology tags for filtering
- **engagement_score**: Numeric score (0-100) representing engagement level

### Testing Tips

- Import the sample data first to verify the bulk import works
- Try editing individual partners after import
- Test filtering by category and tags
- Verify sponsored vs non-sponsored display
- Check engagement score sorting
