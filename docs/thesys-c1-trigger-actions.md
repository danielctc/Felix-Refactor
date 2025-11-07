# Trigger Actions and Control States

> Allow users to take actions, trigger events, or control states in the interface.

**Includes:** `Button`, `FollowupBlock`, `SwitchGroup`, `ToggleGroup`

## Buttons

**Definition:** A clickable element that initiates an action, with the intended behavior clearly communicated through the button's label and/or icon.

**Uses:**
- Initiating **primary actions** (typically one per screen) that drive the main flow
- Providing **alternative action** (secondary) options that support or contrast the primary action
- Facilitating context-specific **localized/inline interactions**, found inside components

### Variants
- Primary
- Secondary
- Tertiary
- Ghost
- Destructive

### Sizes
- Small
- Medium
- Large

### Button Groups
Multiple buttons grouped together for related actions.

### Anatomy
1. Label
2. Icon (optional, left or right)
3. Container

### Customize with Prompts

- **Orientation of Button Groups**: "Stack these buttons vertically instead of side by side"
- **Label Content**: "Add a download icon on the right of the button and change the label to 'Get Now'"
- **Button Type**: "Change the 'Cancel' button to tertiary style"

## Follow-up Block

**Definition:** A list of anticipated queries/topics, in logical order, related to the main content where information is retrieved only when the user clicks.

**Uses:**
- Enable curiosity by anticipating further queries
- Reduce effort needed to explore related content
- Retain brevity of the main content by assigning peripheral information to follow-ups

### Customize With Prompts

- **Question Format and Voice**: "Present the follow-ups as topics to be explored rather than questions"
- **Question Types**: "Add three questions that gradually move from basics to more advanced topics"
- **Number of Questions**: "Expand this to five detailed follow-ups to cover all aspects"

## Switch Group

**Definition:** A collection of toggle switches that allows users to control multiple related boolean (on/off) settings.

**Uses:**
- Provide users quick controls with immediate effect and visual feedback
- Indicate current state, settings or preferences clearly

### Variants
- Default
- Card
- List

### Anatomy
1. Label
2. Description (optional)
3. Toggle switch

### Prompt-Based UI Controls

- **Default State**: "Set all switches in the 'Notifications' group to ON by default"
- **Grouping and Categorization**: "Group switches into 'Account Settings', 'Notifications', and 'Privacy' categories"
- **Switch Label**: "Rename the switches in the 'Notifications' group to 'Email Alerts', 'SMS Alerts', and 'Push Notifications'"
- **Number of Switches**: "Add 2 more switches to the 'Accessibility' group"
