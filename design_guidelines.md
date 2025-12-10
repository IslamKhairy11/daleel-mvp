# Daleel.ai Design Guidelines

## Design Approach
**System**: Modern, clean design system with teal branding and professional white theme. Contemporary interface with strong visual hierarchy reflecting professionalism for the AEC industry.

**Key Principles**: 
- Clean, modern aesthetics with teal accent
- Professional white background with excellent contrast
- Strong typography hierarchy
- User-centric, accessible design

---

## Color Palette

**Primary Teal**: `hsl(174, 72%, 40%)` / `#14b8a6`
- Main brand color for CTAs, interactive elements, and accents
- Variations: 400-800 for depth and hierarchy

**Teal Variations**:
- Teal-500: `hsl(174, 65%, 45%)`
- Teal-600: `hsl(174, 72%, 40%)` (Primary)
- Teal-700: `hsl(174, 80%, 32%)`
- Teal-50: `hsl(174, 60%, 95%)` (Light background)
- Teal-100: `hsl(174, 55%, 90%)`

**Neutrals (Gray and Black)**:
- Background: White `#FFFFFF`
- Text Primary: Near-black `hsl(200, 10%, 15%)`
- Text Secondary: Gray `hsl(200, 4%, 46%)`
- Borders: Light gray `hsl(200, 6%, 90%)`
- Muted backgrounds: `hsl(180, 5%, 96%)`

**Usage**:
- Primary buttons: Teal background with white text
- Hover states: Darker teal (teal-700)
- Focus rings: Teal outline
- Links and interactive elements: Teal
- Success states: Green variations
- Destructive actions: Red `hsl(0, 84%, 60%)`

---

## Typography System

**Primary Font**: Poppins
- Clean, modern, geometric sans-serif
- Body text: Regular (400) and Medium (500)
- UI elements: Medium (500) and SemiBold (600)

**Heading Font**: DM Sans
- Professional, contemporary sans-serif
- Headings: SemiBold (600) and Bold (700)

**Type Scale** (matching design spec):
- **Display**: Bold 64px/72px (4rem/4.5rem) - Hero sections
- **H1**: SemiBold 48px/56px (3rem/3.5rem) - Main page titles
- **H2**: SemiBold 36px/44px (2.25rem/2.75rem) - Section headers
- **H3**: SemiBold 32px/40px (2rem/2.5rem) - Subsection titles
- **H4**: SemiBold 28px/36px (1.75rem/2.25rem) - Card headers
- **H5**: SemiBold 24px/32px (1.5rem/2rem) - Small headers
- **H6**: SemiBold 20px/30px (1.25rem/1.875rem) - Tiny headers
- **Paragraph-1**: Regular 20px/32px - Large body text
- **Paragraph-2**: Regular 20px/30px - Standard body
- **Paragraph-3**: Regular 16px/24px - Small text, captions

**Responsive Behavior**:
- Desktop (1024px+): Full scale
- Mobile (<1024px): Scale down by ~20-25%

---

## Layout System

**Spacing Units**: Use consistent 4px/8px/12px/16px/24px/32px/48px/64px grid

**Container Strategy**:
- Max-width: 1280px (max-w-7xl) for main content
- Section padding: py-16 lg:py-24
- Card padding: p-6 lg:p-8
- Responsive gaps: gap-6 lg:gap-8

**Grid Patterns**:
- 3-column layout for features (lg:grid-cols-3)
- 2-column for detailed content (lg:grid-cols-2)
- Single column mobile-first approach

---

## Components

### Buttons
**Primary Button**:
- Background: Teal `hsl(174, 72%, 40%)`
- Text: White
- Padding: px-8 py-3 (lg: px-10 py-4)
- Border radius: 0.5rem
- Font: Poppins Medium
- Hover: Darker teal (teal-700) + subtle shadow
- Class: `bg-teal-600 hover:bg-teal-700`

**Secondary Button**:
- Background: Transparent
- Border: 2px solid teal
- Text: Teal
- Same padding and radius as primary
- Hover: Light teal background

**Ghost Button**:
- Background: Transparent
- Text: Teal
- Hover: Light teal background

### Cards
- Background: White
- Border: 1px solid `hsl(200, 6%, 90%)`
- Border radius: 0.5rem
- Padding: p-6 (24px)
- Shadow: subtle on hover
- Hover: Border changes to teal with glow effect

### Form Inputs
- Background: White
- Border: 1px solid `hsl(200, 6%, 90%)`
- Border radius: 0.5rem
- Padding: px-4 py-3
- Focus: Teal ring, teal border
- Font: Poppins Regular 16px

### Badges/Tags
- Background: Light teal `hsl(174, 60%, 95%)`
- Text: Teal
- Padding: px-3 py-1
- Border radius: 9999px (fully rounded)
- Font: Poppins Medium 14px

---

## Visual Enhancements

**Shadows**:
- Card default: subtle `0 1px 3px rgba(0,0,0,0.1)`
- Card hover: medium `0 4px 6px rgba(0,0,0,0.1)`
- Elevated elements: `0 10px 15px rgba(0,0,0,0.1)`
- Teal glow: `0 4px 20px rgba(20, 184, 166, 0.15)`

**Borders**:
- Default: `hsl(200, 6%, 90%)`
- Hover/Active: Teal `hsl(174, 72%, 40%)`
- Focus: Teal with thicker weight

**Gradients**:
- Use sparingly for hero sections or special CTAs
- Teal gradient: `linear-gradient(135deg, hsl(174, 72%, 40%) 0%, hsl(174, 60%, 50%) 100%)`

**Animations**:
- Smooth transitions: 200ms ease-in-out
- Fade in on load: 300ms
- Hover states: 150ms

---

## Page Sections

### Navigation
- White background with subtle bottom border
- Logo on left, nav items center, CTA button right
- Sticky header
- Height: 80px (h-20)
- Teal CTA button

### Hero Section
- Large heading with teal accent words
- Subtitle with generous line height
- Primary and secondary CTAs
- Clean, spacious layout
- Optional: Light teal background gradient

### Feature Cards
- 3-column grid on desktop
- Icon + Title + Description format
- Teal icons or teal accent elements
- White cards with borders
- Hover effect with teal glow

### Forms
- Clear labels above inputs
- Teal focus states
- Validation messages
- Submit button: Primary teal

### Footer
- Light gray background `hsl(180, 5%, 96%)`
- 4-column layout
- Social links in teal
- Copyright and legal in small gray text

---

## Real-Time Status Indicators

**Sync Status Colors**:
- Connected/Synced: Green dot (animate-pulse) `bg-green-500`
- Syncing/Processing: Yellow dot `bg-yellow-500`
- Disconnected: Gray dot `bg-gray-300`

**Integration Status**:
- Show status indicators next to each connected service
- Use consistent icon + label + status dot pattern

---

## Accessibility

**Contrast Ratios**:
- Body text on white: >7:1 (AAA)
- Teal on white: >4.5:1 (AA)
- All interactive elements meet WCAG AA standards

**Focus States**:
- Visible teal ring on all interactive elements
- 2px outline with offset

**Typography**:
- Minimum 16px for body text
- Clear hierarchy with size and weight
- Generous line heights (1.5-2)

---

## Responsive Design

**Breakpoints**:
- Mobile: <640px
- Tablet: 640px - 1024px
- Desktop: >1024px

**Mobile Adjustments**:
- Reduce heading sizes by 20-25%
- Stack columns to single column
- Increase touch target sizes (min 44px)
- Adjust padding for smaller screens

---

## Brand Applications

**Logo Usage**:
- Primary: Teal version on white
- Maintain clear space around logo
- Minimum size: 120px width

**Iconography**:
- Use outline style icons (Lucide)
- Teal for active/interactive states
- Gray for inactive states
- Size: 20px-24px standard

**Photography**:
- Professional AEC industry images
- Construction sites, architecture, teamwork
- Light, bright, optimistic mood
- High quality, well-composed
