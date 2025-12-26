# Current UI Issues - Analysis Report

## Spacing Inconsistencies

### Header Padding
- Home: `paddingVertical: 16` with no horizontal border radius
- Jobs: `paddingTop: 20, paddingBottom: 24` with `borderBottomLeftRadius: 24, borderBottomRightRadius: 24`
- Finance: `paddingVertical: 16` with flat bottom border
- Job Detail: `paddingVertical: 16` with standard layout
- Post Detail: `paddingVertical: 16` with border bottom

### Card Spacing
- Home posts: `marginTop: 12, paddingTop: 20, paddingBottom: 16`
- Jobs cards: `marginBottom: 16, padding: 20`
- Finance balance card: `marginTop: 12, padding: 24`
- Finance transaction cards: `padding: 12`
- Job detail stat cards: `padding: 16`

### Container Margins
- Jobs cards: `marginHorizontal: 20`
- Finance cards: `marginHorizontal: 16`
- Mixed usage of 16px vs 20px horizontal margins

## Typography Inconsistencies

### Header Titles
- Home: No visible title (only icons)
- Jobs: `fontSize: 28, fontWeight: '700'` (white on colored bg)
- Finance: `fontSize: 24, fontWeight: '600'` (black on white bg)
- Job Detail: No title, back button only
- Post Detail: `fontSize: 16, fontWeight: '600'` (centered)

### Content Text
- Home post content: `fontSize: 14, lineHeight: 21`
- Post detail content: `fontSize: 14, lineHeight: 21`
- Job title: `fontSize: 18, fontWeight: '700'`
- Job company: `fontSize: 14, color: '#666'`
- Finance section title: `fontSize: 18, fontWeight: '600'`
- Job detail section: `fontSize: 16, fontWeight: '700'`

### Subtitle/Meta Text
- Jobs subtitle: `fontSize: 14`
- Timestamps: `fontSize: 12`
- Transaction date: `fontSize: 12`
- Mixed use of font weights ('500', '600', '700')

## Card Style Inconsistencies

### Border Radius
- Home post images: `borderRadius: 12`
- Jobs cards: `borderRadius: 16`
- Finance balance card: `borderRadius: 16`
- Finance transaction list: `borderRadius: 16`
- Job detail stat cards: `borderRadius: 12`
- Modal content: `borderTopLeftRadius: 24, borderTopRightRadius: 24`

### Shadows
- Only Finance FAB has shadow: `shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 8`
- No shadows on any cards across the app
- No shadows on buttons except FAB

### Background Colors
- All screens use `backgroundColor: '#f5f5f5'` for container
- Cards all use `backgroundColor: '#fff'`
- But no consistent elevation/shadow system

## Color Inconsistencies

### Primary Colors
- Jobs screen: Uses `#4f46e5` (indigo) for header, icons, and accents
- Finance screen: Uses `#000` (black) for active states and FAB
- Job detail: Uses `#4f46e5` (indigo) throughout
- Home screen: Uses `#000` (black) for text
- No clear primary color system

### Accent Colors
- Success/Income: `#10b981` (green)
- Error/Expense: `#ef4444` (red)
- Status dot: `#4ade80` (lighter green)
- Bookmark active: `#4f46e5` (indigo)
- Location text: `#4f46e5` (indigo)

### Gray Scale
- `#000` - Primary text
- `#333` - Secondary text (home)
- `#666` - Tertiary text (jobs, finance)
- `#999` - Placeholder/meta text
- `#f0f0f0` - Borders/dividers
- `#f5f5f5` - Background/inactive states
- `#e5e5e5` - Disabled states
- Inconsistent gray usage between screens

## Navigation Inconsistency

### Back Navigation
- Jobs: No back button (tab screen)
- Job Detail: Back button top left
- Post Detail: Back button top left with title centered
- Image Viewer: X button instead of back arrow
- Different header layouts per screen

### Header Styles
- Home: Icon-only header (menu + avatar)
- Jobs: Colored header with search + title
- Finance: White header with title only
- Job Detail: White header with back + actions
- Post Detail: White header with back + title + more
- No consistent header pattern

## Image Proportions

### Avatar Sizes
- Home header avatar: `40x40, borderRadius: 20`
- Post author avatar: `44x44, borderRadius: 22`
- Applicant avatars: `28x28, borderRadius: 14`
- Transaction icon container: `44x44, borderRadius: 22`
- Company logo (job card): `56x56, borderRadius: 12`
- Company logo (job detail): `80x80, borderRadius: 16`

### Content Images
- Home large image: `height: 180`
- Home small image: `height: 140`
- Post detail large: `height: 300`
- Post detail small: `height: 200`
- No consistent aspect ratios

## Grid Alignment Issues

### Gap Values
- Home image row: `gap: 8`
- Jobs tags: `gap: 8`
- Jobs header search: `gap: 12`
- Finance stats: No gap (uses divider)
- Finance type selector: `gap: 12`
- Finance form: `gap: 16`
- Job detail stats: `gap: 12`
- Job detail tabs: `gap: 24`
- Inconsistent gap spacing system

### Grid Layouts
- Job detail stats: 2-column grid with `width: '48%'`
- No consistent grid system across screens

## Shadow Usage

### Inconsistent Application
- Finance FAB: Full shadow with elevation
- All other buttons: No shadow
- Cards: No shadows anywhere
- Headers: No shadows (only borders)
- Modal overlay: Uses transparency but no shadow on content

## Icon Inconsistencies

### Icon Sizes
- Home menu: `size={24}`
- Home more icon: `size={20}`
- Jobs search: `size={20}`
- Jobs bookmark: `size={20}`
- Finance icons: `size={20}` (stats), `size={28}` (FAB)
- Job detail icons: `size={24}` (header), `size={24}` (stats)
- Image viewer: `size={28}`
- Mixed 20/24/28 sizes with no clear pattern

### Icon Colors
- Active bookmark: `#4f46e5`
- Inactive bookmark: `#999`
- Header icons: `#000` or `#fff` (depending on bg)
- Filter icon: `#4f46e5`
- No consistent icon color system

## Button Inconsistencies

### Button Styles
- Jobs filter: Square `48x48` with `borderRadius: 12`
- Finance FAB: Circular `60x60` with `borderRadius: 30`
- Job detail apply: Full width with `paddingVertical: 16, borderRadius: 12`
- Modal submit: Full width with `paddingVertical: 16, borderRadius: 12`
- Finance type selector: Pill-shaped with `borderRadius: 12`
- No consistent button style system

### Button Colors
- Jobs filter button: White background, indigo icon
- Finance FAB: Black background, white icon
- Job detail apply: Indigo background, white text
- Modal submit: Black background, white text
- Disabled button: `#e5e5e5` background
- Mixed black/indigo primary colors

## Modal Inconsistencies

### Modal Structure
- Finance modal: Bottom sheet with `borderTopLeftRadius: 24, borderTopRightRadius: 24`
- Only one modal in entire app
- No consistent modal pattern established

## Empty States

### Profile Screen
- Placeholder text only
- No styling or proper empty state
- Inconsistent with rest of app

## Summary Statistics

- 7 different font sizes used (10, 12, 13, 14, 15, 16, 18, 20, 24, 28, 36)
- 5+ different border radius values (6, 12, 14, 16, 20, 22, 24, 30)
- 10+ different gray shades
- 2 competing primary colors (black vs indigo)
- 3 different card padding values (12, 16, 20, 24)
- 4 different margin values (8, 12, 16, 20, 24)
- No consistent spacing scale
- No consistent typography scale
- No consistent color system
