# Design Guidelines - Master System Reference

## 1. Color System

### Primary Colors
- **Primary**: `#4f46e5` (Indigo) - Primary actions, active states, focus indicators
- **Primary Light**: `#e0e7ff` - Light backgrounds for primary elements
- **Primary Dark**: `#3730a3` - Hover states, pressed states

### Secondary Colors
- **Secondary**: `#000` (Black) - Secondary actions, disabled states
- **Secondary Light**: `#f5f5f5` - Light backgrounds, inactive states
- **Secondary Dark**: `#1a1a1a` - Dark text alternative

### Accent Colors
- **Success**: `#10b981` (Green) - Income, positive actions, confirmations
- **Success Light**: `#d1fae5` - Success background
- **Error**: `#ef4444` (Red) - Expenses, errors, destructive actions
- **Error Light**: `#fee2e2` - Error background
- **Warning**: `#f59e0b` (Amber) - Reserved for future use

### Background Colors
- **Surface**: `#ffffff` - Cards, modals, surfaces
- **Background**: `#f5f5f5` - Screen backgrounds
- **Overlay**: `rgba(0, 0, 0, 0.5)` - Modal overlays

### Text Colors
- **Text Primary**: `#000000` - Main content
- **Text Secondary**: `#666666` - Secondary content, subtitles
- **Text Tertiary**: `#999999` - Meta information, placeholders
- **Text Light**: `#ffffff` - Text on dark backgrounds
- **Text Disabled**: `#cccccc` - Disabled states

### Border Colors
- **Border Default**: `#f0f0f0` - Standard borders, dividers
- **Border Light**: `#f5f5f5` - Subtle dividers
- **Border Dark**: `#e5e5e5` - Emphasized dividers

### Status Indicators
- **Online**: `#4ade80` - Green (brighter for indicator dots)
- **Offline**: `#999999`
- **Pending**: `#fbbf24`

---

## 2. Typography Scale

### Heading 1 (H1)
- **Font Size**: 28px
- **Font Weight**: 700
- **Line Height**: 36px (1.3x)
- **Usage**: Screen titles (Jobs screen), major section headers
- **Example**: "Find a Job"

### Heading 2 (H2)
- **Font Size**: 24px
- **Font Weight**: 600
- **Line Height**: 32px (1.3x)
- **Usage**: Section headers, card titles, detail page titles
- **Example**: "Finance", "Job Title"

### Heading 3 (H3)
- **Font Size**: 18px
- **Font Weight**: 700
- **Line Height**: 24px (1.3x)
- **Usage**: Subsection headers, list item headers
- **Example**: "Recent Transactions", "Requirements"

### Body Regular
- **Font Size**: 15px
- **Font Weight**: 600
- **Line Height**: 22px (1.5x)
- **Usage**: Card titles, strong body text, list items
- **Example**: Job titles, transaction categories

### Body
- **Font Size**: 14px
- **Font Weight**: 500
- **Line Height**: 21px (1.5x)
- **Usage**: Primary body text, descriptions
- **Example**: Post content, job descriptions

### Small
- **Font Size**: 12px
- **Font Weight**: 500
- **Line Height**: 18px (1.5x)
- **Usage**: Secondary information, timestamps, labels
- **Example**: "12 April at 09.28 PM", category labels

### Caption
- **Font Size**: 10px
- **Font Weight**: 500
- **Line Height**: 14px (1.4x)
- **Usage**: Icon labels, minimal text
- **Example**: Emoji indicators

### Font Weights Palette
- **500**: Regular text, secondary emphasis
- **600**: Strong text, list items, subtitles
- **700**: Headings, important titles

---

## 3. Spacing System

### 8px Grid System
All spacing must align to 8px increments: 4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72, 80

### Standard Spacing Values

| Size | Pixels | Usage |
|------|--------|-------|
| xs | 4px | Micro spacing |
| sm | 8px | Image gaps, tight spacing |
| md | 12px | Small margins, gaps |
| lg | 16px | Standard padding, margins |
| xl | 20px | Content margins |
| 2xl | 24px | Section gaps, modal padding |
| 3xl | 32px | Large gaps |
| 4xl | 40px | Extra large gaps |
| 5xl | 48px | Page sections |
| 6xl | 56px | Major sections |

### Screen Margins & Padding
- **Horizontal**: 20px (standard content margin)
- **Top**: 16px (section spacing)
- **Bottom**: 16px (section spacing)

### Component Spacing

#### List/Feed Items
```
marginTop: 12px           // Between list items
paddingVertical: 12px     // Vertical padding in items
gap: 8px                  // Gap between elements within item
```

#### Cards
```
marginHorizontal: 20px    // Card margins on screen
marginVertical: 12px      // Between cards
padding: 20px             // Internal card padding
gap: 12px                 // Between sections within card
```

#### Form Elements
```
marginBottom: 16px        // Between form sections
paddingVertical: 14px     // Input vertical padding
paddingHorizontal: 16px   // Input horizontal padding
gap: 16px                 // Between form fields
```

#### Modal Content
```
paddingTop: 20px
paddingBottom: 40px
paddingHorizontal: 20px
gap: 16px                 // Between form sections
```

#### Image Containers
```
gap: 8px                  // Between images in grid
marginBottom: 8px         // Between rows
```

---

## 4. Border Radius

### Rounding Rules
- **Images**: 20px
- **Cards**: 20px
- **Buttons**: 12px
- **Input Fields**: 14px
- **Avatars**: 50% (fully circular)
- **Modal Top**: 24px (top corners only)
- **Company Logo (job list)**: 12px (slight rounding)
- **Company Logo (job detail)**: 16px (more rounded)
- **Icon Containers**: 12px (for icon backgrounds)
- **Chips/Tags**: 20px (pill-shaped)

### Standard Components
- Small rounded corners: 12px
- Medium rounded corners: 14px
- Large rounded corners: 20px
- Full rounded: 50% (avatar circles)
- Modal unique: 24px top, 0px bottom

---

## 5. Shadows / Elevation System

### Global Shadow Rule
Only use shadows for floating elements: FAB buttons, bottom sheets, elevated panels. Never shadow flat cards.

### Shadow Specification
```
shadowColor: '#000'
shadowOffset: { width: 0, height: 4 }
shadowOpacity: 0.3
shadowRadius: 8
elevation: 8
```

### Apply Shadows To
- FAB buttons (action floating buttons)
- Modal/Sheet overlays (on content)
- Popover menus
- Dropdown panels

### Do NOT Shadow
- Regular cards
- Input fields
- List items
- Headers
- Tab bars

---

## 6. Component Library

### Card Component
```
Background: #ffffff
Border Radius: 20px
Padding: 20px
Margin Bottom: 16px
Margin Horizontal: 20px
Border: None
Shadow: None
```

**Card Variations:**
- **Default Card**: White background, no shadow
- **List Card**: Same styling, used for list items
- **Stat Card**: Similar styling, can have colored icon background `#e0e7ff`

### Button Component

#### Primary Button
```
Background: #4f46e5
Border Radius: 12px
Padding Vertical: 16px
Padding Horizontal: 24px
Color: #ffffff
Font Weight: 700
Font Size: 16px
```

#### Secondary Button
```
Background: #000000
Border Radius: 12px
Padding Vertical: 16px
Padding Horizontal: 24px
Color: #ffffff
Font Weight: 700
Font Size: 16px
```

#### Tertiary Button (Outlined)
```
Background: #f5f5f5
Border Radius: 12px
Padding Vertical: 16px
Padding Horizontal: 24px
Color: #4f46e5
Border Width: 1px
Border Color: #e0e7ff
```

#### Disabled Button
```
Background: #e5e5e5
Color: #999999
Opacity: 0.6
```

#### Icon Button
```
Width: 32px - 48px
Height: 32px - 48px
Border Radius: 12px (not circular)
Background: transparent or #f5f5f5
```

### FAB (Floating Action Button)
```
Width: 60px
Height: 60px
Border Radius: 30px (circular)
Background: #000000
Color: #ffffff
Shadow: Applied (elevation: 8)
Position: absolute bottom: 24px, right: 24px
Icon Size: 28px
```

### Search Bar
```
Background: #ffffff
Border Radius: 12px
Padding Vertical: 12px
Padding Horizontal: 16px
Border: None
Icon Size: 20px
Icon Color: #999999
Placeholder Color: #999999
Font Size: 15px
```

**Search with Filter:**
- Search bar flex: 1
- Filter button width: 48px, height: 48px
- Gap between: 12px

### Chips / Tags
```
Background: #f5f5f5 (inactive) or #4f46e5 (active)
Color: #999999 (inactive) or #ffffff (active)
Border Radius: 20px
Padding Vertical: 8px
Padding Horizontal: 16px
Font Weight: 500
Font Size: 14px
Gap: 8px (between chips)
```

### Inline List (Badges/Pills)
```
Display: flexDirection: 'row'
Gap: 8px
Wrap: flexWrap: 'wrap'
Alignment: flexStart
```

**Horizontal Scroll List:**
```
Margin Right: 8px (last item)
Show Scroll Indicator: false
```

### Headers

#### Standard Header
```
Background: #ffffff
Height: auto
Padding Vertical: 16px
Padding Horizontal: 20px
Border Bottom: 1px #f0f0f0
Flexion: row space-between
```

#### Colored Header (Primary)
```
Background: #4f46e5
Height: auto
Padding Top: 20px
Padding Bottom: 24px
Padding Horizontal: 20px
Border Bottom Radius: 24px (both sides)
Title Color: #ffffff
Subtitle Color: rgba(255, 255, 255, 0.8)
Font Size H1: 28px, weight: 700
Font Size Subtitle: 14px
```

#### Header with Divider
```
Border Bottom Width: 1px
Border Bottom Color: #f0f0f0
```

### Avatars

#### Large Avatar (Header)
```
Width: 40px
Height: 40px
Border Radius: 20px
Status Dot: 12x12, positioned top-right, borderRadius: 6
```

#### Medium Avatar (Post/List)
```
Width: 44px
Height: 44px
Border Radius: 22px
```

#### Small Avatar (Applicants/Indicators)
```
Width: 28px
Height: 28px
Border Radius: 14px
Border: 2px #ffffff
```

#### Company Logo
- **List**: 56x56, borderRadius: 12px
- **Detail**: 80x80, borderRadius: 16px
- **Icon Container**: 48x48, borderRadius: 12px, background: #f0f0ff

### Tab Navigation

#### Tab Bar Style
```
Background: #ffffff
Position: bottom
Border Top: 1px #f0f0f0
Tab Padding: 16px horizontal
Tab Font Size: 14px
Tab Font Weight: 500
Active Color: #4f46e5
Inactive Color: #999999
```

#### Tab Underline (Active)
```
Height: 2px
Width: full
Background: #4f46e5
Position: bottom
```

### Modal / Bottom Sheet
```
Background: #ffffff
Border Top Left Radius: 24px
Border Top Right Radius: 24px
Border Bottom Radius: 0px
Padding Top: 20px
Padding Bottom: 40px (with padding for bottom nav)
Padding Horizontal: 20px
Max Height: 80% of screen
Overlay Color: rgba(0, 0, 0, 0.5)
```

**Modal Header:**
```
Flex Direction: row space-between
Margin Bottom: 24px
Title Font Size: 20px, weight: 600
```

### Divider
```
Height: 1px
Background Color: #f0f0f0
Margin Vertical: 12px
```

---

## 7. Page Templates

### Template 1: Feed Screen (Home)
```
Layout:
  - Header: Icon-only (Menu + Avatar with status dot)
  - Content: ScrollView
    - Repeating Cards with:
      - Post Header (avatar + name + timestamp + menu)
      - Post Content (text)
      - Divider
      - Images (flexible grid)
      - (Optional: stats row, actions)

Spacing:
  - Header padding: 16px vertical, 20px horizontal
  - Card margin top: 12px
  - Card padding: 20px
  - Image gap: 8px
  - Text margin bottom: 12-16px
```

### Template 2: Dashboard Screen (Finance)
```
Layout:
  - Header: White with title only, border bottom
  - Content: ScrollView with sections
    - Balance Card (large, centered)
      - Label + Amount + Stats Row
    - Section Title: "Recent Transactions"
    - List Container: White card with items
    - FAB: Bottom right with shadow

Spacing:
  - Header: 16px vertical, 20px horizontal
  - Balance Card: margin top 12px, padding 24px, margin horizontal 16px
  - Section title: padding 16px, margin bottom 16px
  - Transaction list: margin horizontal 16px, padding 12px
  - FAB: bottom 24px, right 24px

Special:
  - FAB applies only shadow in entire app
  - No shadows on any cards
```

### Template 3: List Screen (Jobs)
```
Layout:
  - Header: Colored (Primary color) with rounded bottom
    - Title + Subtitle + Search Bar + Filter Button
  - Content: ScrollView
    - Repeating Job Cards with:
      - Header (logo + bookmark)
      - Title + Company
      - Tags/Chips (horizontal)
      - Applicants (overlapping avatars)

Spacing:
  - Header: padding top 20px, bottom 24px, horizontal 20px
  - Header content gap: 12px
  - Search container gap: 12px
  - Job cards: margin horizontal 20px, margin bottom 16px, padding 20px
  - Card sections gap: 12px
  - Tags: gap 8px

Color:
  - Header background: #4f46e5
  - Filter icon: #4f46e5
```

### Template 4: Detail Screen (Job Detail)
```
Layout:
  - Header: White with back + actions (bookmark + share)
  - Content: ScrollView
    - Hero Section: Centered logo + title + company + location
    - Stats Grid: 2-column grid of stat cards
    - Tab Navigation: About/Company/Review
    - Tab Content: Section with descriptions
  - Footer: Sticky button "Apply for Job"

Spacing:
  - Header: 16px vertical, 20px horizontal
  - Hero: padding vertical 32px, horizontal 20px
  - Stats grid: padding horizontal 16px, gap 12px, padding top 16px
  - Tabs: padding top 16px, gap 24px
  - Tab content: padding horizontal 20px, top 20px

Color:
  - Primary accent: #4f46e5
  - Stat values: #4f46e5
```

### Template 5: Filter / Options Screen
```
Layout:
  - Header: White with back button + title
  - Content: ScrollView with form sections
    - Section with label + options (chips/toggles)
    - Multiple sections with consistent spacing
  - Footer: Apply button

Spacing:
  - All margins: multiples of 8px
  - Section gap: 16px
  - Options: gap 8px
```

### Template 6: Form Screen (Add Transaction)
```
Layout:
  - Header: Title + Close button
  - Content: Form with sections
    - Type Selector (2 buttons)
    - Form Fields:
      - Label + Input
      - Label + Horizontal Scroll Options (chips)
      - Label + Input
    - Submit Button
  - Modal overlay with bottom sheet style

Spacing:
  - Modal header: margin bottom 24px
  - Type selector: margin bottom 24px, gap 12px
  - Form sections: gap 16px between
  - Form labels: margin bottom 8px
  - Submit button: margin top 8px

Special:
  - Disabled submit button: gray background
  - Category chips: horizontal scroll, margin right 8px
```

---

## 8. Future Screen Guidelines

### Mandatory Rules - Never Break

#### 1. Spacing System
- **ALWAYS** use 8px grid increments: 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 72, 80
- **NEVER** use arbitrary values like 13px, 15px, 18px, 22px
- **Standard horizontal margins**: 20px
- **Standard vertical spacing**: 12px-24px depending on context

#### 2. Typography
- **NEVER** create new font sizes
- **Use only**: 10, 12, 14, 15, 16, 18, 24, 28px
- **Font weights**: 500 (regular), 600 (strong), 700 (heading)
- **NEVER** use weights like 400, 800, or 900
- **Line height**: 1.3x for headings, 1.5x for body

#### 3. Color Palette
- **Primary action**: `#4f46e5` (Indigo only for primary)
- **Secondary action**: `#000` (Black only for secondary)
- **Success**: `#10b981` (Green)
- **Error**: `#ef4444` (Red)
- **Text primary**: `#000`
- **Text secondary**: `#666`
- **Text meta**: `#999`
- **NEVER** introduce new colors without UX review
- **NEVER** use purple/violet/indigo variants outside primary

#### 4. Component Consistency
- **Cards**: Always 20px border radius, 20px padding, white background
- **Buttons**: Always 12px border radius, specific heights
- **Search bars**: Always 12px border radius, 20px icon size
- **Avatars**: Always circular (50%), with correct sizes (28/40/44/56/80)
- **Use existing components first** - check component library before creating new

#### 5. Shadows & Elevation
- **ONLY** apply shadows to: FAB buttons, floating panels, modals
- **Card shadows**: Forbidden (flat design)
- **Shadow spec**: `shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8`

#### 6. Layout Patterns
- **Reuse templates**: Feed, Dashboard, List, Detail, Filter, Form
- **Do NOT** create new page layouts without UX approval
- **Consistent headers**: Standard white OR colored with bottom radius
- **Consistent footers**: Sticky button OR none

#### 7. Visual Hierarchy
- Use font sizes, weights, and colors from defined scale
- Maintain consistent spacing between sections
- Group related content within consistent card styles
- Ensure all interactive elements use consistent styling

#### 8. Responsive Behavior
- **Mobile-first**: Design for mobile screens first
- **Margins**: Adjust to 16px-20px on smaller screens
- **Text**: Remains same size (app targets mobile)
- **Images**: Scale proportionally, maintain aspect ratios

### Visual Cohesion Checklist

For EVERY new screen, verify:

- [ ] All margins/padding use 8px grid only
- [ ] All font sizes from typography scale
- [ ] All colors from defined palette
- [ ] All border radius from defined values
- [ ] Cards use consistent styling
- [ ] Buttons use defined variations
- [ ] No new component types introduced
- [ ] No new color values added
- [ ] Headers follow standard patterns
- [ ] Spacing matches templates
- [ ] Shadows only on FAB/floating elements
- [ ] Icons appropriately sized (20/24/28 only)
- [ ] Tab navigation consistent with pattern
- [ ] Form inputs use 14px border radius, 14px padding
- [ ] Avatars use correct size for context

### When Adding New Features

1. **Identify template type** - Does it match Feed, Dashboard, List, Detail, Filter, or Form?
2. **Reuse components** - Use existing cards, buttons, headers from library
3. **Stick to spacing** - All gaps must be 8px multiples
4. **Use defined colors** - No new colors without UX approval
5. **Match typography** - Choose from H1-Caption scale only
6. **Test cohesion** - Screen should feel like part of same app as Home, Jobs, Finance

### Design System Evolution

- **Approved by**: UX Lead
- **Breaking changes**: Require full app audit and update
- **Minor changes**: Document in this file immediately
- **New colors**: Add to palette with clear rationale
- **New components**: Add to Component Library section with usage rules
- **Template additions**: Document with spacing example

---

## Appendix: Quick Reference

### Color Hex Codes
```
Primary: #4f46e5
Black: #000000
Success: #10b981
Error: #ef4444
Surface: #ffffff
Background: #f5f5f5
Text Primary: #000000
Text Secondary: #666666
Text Tertiary: #999999
Border: #f0f0f0
Light BG: #e0e7ff
Success BG: #d1fae5
Error BG: #fee2e2
```

### Font Sizes (Always Use)
```
28px - H1
24px - H2
18px - H3
15px - Body Strong
14px - Body
12px - Small
10px - Caption
```

### Border Radius (Always Use)
```
50% - Avatars
20px - Cards, Images, Chips
16px - Company Logo (detail)
14px - Inputs
12px - Buttons, Icons, Logo (list)
```

### Spacing Grid (Always Use)
```
4px, 8px, 12px, 16px, 20px, 24px, 32px, 40px, 48px, 56px, 64px, 72px, 80px
```

### Icon Sizes
```
20px - Most icons
24px - Large icons, headers
28px - FAB icon
```

---

**Last Updated**: November 20, 2025
**Version**: 1.0
**Status**: Active - Master Design System
