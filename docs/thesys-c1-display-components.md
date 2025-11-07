# Display Information Components

> Display components present static content and visual structure.

**Includes:** `TextContent`, `Img`, `TagBlock`, `ListBlock`, `Table`, `Card`, `Accordion`, `Steps`, `Carousel`, `CodeBlock`, `Callout`, `Tabs`

## TextContent

**Definition:** Displays written content formatted with Markdown.

**Uses:**
- Ensure consistent styling of long-form content
- Safely format text to avoid layout or accessibility issues

**Customise with Prompts:**
- Markdown features: "Create a help article with headings, bullet points, and bolded keywords"
- Specialised content: "Show a markdown table comparing feature availability in Free vs Pro plans"
- Visual variants: "Render the introduction using the 'clear' variant and FAQs using the 'card' variant"

## Callout

**Definition:** Highlights important information by separating it from regular text.

**Uses:**
- Draw attention to warnings, status, or announcements
- Emphasise tips and key takeaways
- Provide positive feedback for completed actions

**Customise with Prompts:**
- Variant selection: "Show a warning callout for password strength issues"
- Title and description: "Create a success callout titled 'Well Done!' about completing onboarding"
- Placement and audience: "Display a tip callout at the top of the settings page"

## Image (Img)

**Definition:** Shows a single image with responsive and accessible handling.

**Uses:**
- Aid understanding with visuals
- Break up long text blocks

**Customise with Prompts:**
- Source and alt text: "Add an image of a solar panel with alt text 'Residential rooftop solar installation'"
- Sizing and cropping: "Display the product image in a 1:1 square ratio"

## Tags (TagBlock)

**Definition:** Short labels that categorise content or highlight attributes.

**Uses:**
- Help users find items by category or keyword
- Provide quick context at a glance

**Customise with Prompts:**
- Label content: "Tag article with 'Beginner' and include an appropriate emoji"
- Grouping: "Add tags per section for price range, one unique feature, and rating"

## Lists

**Definition:** Ordered or unordered collections of related items as static text.

**Uses:**
- Break long content into scannable sections
- Show relationships with nesting

**Customise with Prompts:**
- List type: "Show an ordered list of onboarding steps"
- Nesting: "Create a bullet list with sub-points under each main idea"

## ListBlock

**Definition:** Visually rich lists where each item can be clicked to view details.

**Uses:**
- Showcase features, products, or directory items
- Provide scannable previews with a clear action path

**Customise with Prompts:**
- Item elements: "Create a list block of courses with thumbnails, titles, and expertise level"
- Item content and count: "Include 10 products and add descriptive text for each"

## Table

**Definition:** Structured data in rows and columns for easy comparison and scanning.

**Uses:**
- Compare attributes across items
- Provide summaries or structured recaps

**Customise with Prompts:**
- Table structure: "Table comparing Basic, Pro, and Enterprise plans with 4 features in rows"
- Content type: "Use tag blocks for status indicators"

## Accordion

**Definition:** Vertically stacked sections that expand to reveal hidden content.

**Uses:**
- Organise related content with progressive disclosure
- Reduce visual clutter while keeping details accessible

**Customise with Prompts:**
- Section titles and order: "Rename section triggers to be more descriptive and reorder as needed"
- Content rules: "Do not include charts in accordions"

## Steps

**Definition:** Numbered stages that guide users through a multi-step process.

**Uses:**
- Guide onboarding, checkout, or tutorials
- Break tasks into manageable actions and set expectations

**Customise with Prompts:**
- Structure: "Show how to sign up in 3 steps"
- Content: "Change the first step title to 'Download software' and include system requirements"

## CodeBlock

**Definition:** Monospaced, formatted code with syntax highlighting.

**Uses:**
- Present examples that developers can copy
- Showcase syntax for tutorials or documentation

**Customise with Prompts:**
- Language and highlighting: "Show a JavaScript function to calculate factorial"

## Tabs

**Definition:** Horizontal controls that switch between sections without leaving the page; one section visible at a time.

**Uses:**
- Reduce scrolling by layering content
- Let users choose which section to view

**Customise with Prompts:**
- Tab labels and icons: "Add icons to all the tabs"
- Content type: "Put today's specials at the top of each tab and include images"
- Number and sequence: "Move the Drinks tab between Main Course and Desserts. Add a Specials tab"

**Note:** Tabs are horizontally scrollable.
