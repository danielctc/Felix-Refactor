# Form Elements

> Form elements let users enter or select values so the system can act.

**Includes:** `Input`, `Select`, `RadioGroup`, `CheckboxGroup`, `Slider`, `DatePicker`

## Input

**Definition:** An input field accepts user-entered data by typing or pasting.

**Uses:**
- Capture freeform data such as names, emails, phone numbers, search queries
- Collect structured values like dates, times, passwords, or numbers with validation
- Support longer responses for feedback, notes, or descriptions

**Customize with Prompts:**
- Specific input types: "Create an integer input for years of experience"
- Label, placeholder, and helper text: "Create a user feedback form with placeholder 'Tell us your thoughts...' and helper text 'This helps us make your experience better'"

## Select

**Definition:** A select field opens a dropdown of predefined options.

**Uses:**
- Present multiple finite choices in a compact way
- Collect standardised personal data
- Offer filtering and sorting choices
- Expose preferences or settings

**Customize with Prompts:**
- Dropdown menu structure: "Create a support form with grouped sections: Sales Questions, Technical Support, Business"
- Placeholder and default option: "Shipping method select with placeholder 'Choose your preferred delivery option'; default 'Standard Shipping'"

## RadioGroup

**Definition:** A set of mutually exclusive options where one choice is allowed.

**Uses:**
- Show all options at once for quick comparison
- Indicate clearly that only one option can be chosen
- Use in forms, settings, quizzes, surveys

**Customize with Prompts:**
- Options and order: "Create size options ordered XS, S, M, L, XL"
- Default selection: "Set 'Auto' as the default"

## CheckboxGroup

**Definition:** Checkboxes allow selecting one or more independent options; a single checkbox can confirm consent or toggle a feature.

**Uses:**
- Let users pick multiple items from a list
- Confirm agreement or enable optional features
- Support bulk actions on lists

**Customize with Prompts:**
- Items and order: "Create checkboxes for 3 meal preferences: Vegetarian, Vegan, Gluten-free"
- Default selection: "Pre-check 'Agree to terms'"

## Slider

**Definition:** A track with a handle to set a value or range on a predefined scale.

**Uses:**
- Adjust settings like volume, brightness, image filters, zoom, playback speed
- Filter content by ranges like price, age, or distance
- Timeline scrubbing, progress, thresholds, rating scales

**Customize with Prompts:**
- Variant and selection type: "Add a continuous price range slider £0–£2000, default £200–£800"
- Limits and defaults: "Add a star rating slider 1.0–5.0 with 0.5 steps"
- Visual cues: "Zoom slider 10%–500%, default 100%, left icon zoom-out, right icon zoom-in"

## DatePicker

**Definition:** A calendar-based control to select a date or a date range.

**Uses:**
- Avoid manual date entry errors
- Enter personal dates like birthdays and deadlines
- Pick start/end dates for bookings
- Filter records by date or ranges
- Track important dates for records, contracts, compliance, and finance

**Customize with Prompts:**
- Selection mode: "Single date picker for date of birth"
- Validation rules: "Appointment date picker: Start from tomorrow, up to 6 months ahead, weekdays only"

## Form Building Steps

1. **Define the purpose**: Who will use this form? What is the end goal? When and where will they see it?
2. **Specify required information**: List fields, choices, confirmations, agreements
3. **Choose input types**: C1 picks types from field needs; you can override
4. **Add or modify labels or hints**: Add privacy hints for sensitive data
5. **Define actions and next steps**: Include Submit and Cancel buttons
