# Daleel.ai Design Guidelines

## Design Approach
**System**: Modern, clean design system with purple branding and professional white theme. Contemporary interface with strong visual hierarchy reflecting professionalism for the AEC industry.

**Key Principles**: 
- Clean, modern aesthetics with purple accent
- Professional white background with excellent contrast
- Strong typography hierarchy
- User-centric, accessible design

---

## Color Palette

**Primary Purple**: `#8c52ff` (hsl(262, 100%, 66%))
- Main brand color for CTAs, interactive elements, and accents
- Variations: 500-900 for depth and hierarchy

**Neutrals (Gray and Black)**:
- Background: White `#FFFFFF`
- Text Primary: Near-black `hsl(240, 10%, 15%)`
- Text Secondary: Gray `hsl(240, 4%, 46%)`
- Borders: Light gray `hsl(240, 6%, 90%)`
- Muted backgrounds: `hsl(240, 5%, 96%)`

**Usage**:
- Primary buttons: Purple background with white text
- Hover states: Lighter purple or purple glow
- Focus rings: Purple outline
- Links and interactive elements: Purple
- Success states: Can use green variations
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
- Background: Purple `#8c52ff`
- Text: White
- Padding: px-8 py-3 (lg: px-10 py-4)
- Border radius: 0.5rem
- Font: Poppins Medium
- Hover: Lighter purple + subtle shadow

**Secondary Button**:
- Background: Transparent
- Border: 2px solid purple
- Text: Purple
- Same padding and radius as primary
- Hover: Light purple background

**Ghost Button**:
- Background: Transparent
- Text: Purple
- Hover: Light purple background

### Cards
- Background: White
- Border: 1px solid `hsl(240, 6%, 90%)`
- Border radius: 0.5rem
- Padding: p-6 (24px)
- Shadow: subtle on hover
- Hover: Border changes to purple with glow effect

### Form Inputs
- Background: White
- Border: 1px solid `hsl(240, 6%, 90%)`
- Border radius: 0.5rem
- Padding: px-4 py-3
- Focus: Purple ring, purple border
- Font: Poppins Regular 16px

### Badges/Tags
- Background: Light purple `hsl(262, 90%, 95%)`
- Text: Purple
- Padding: px-3 py-1
- Border radius: 9999px (fully rounded)
- Font: Poppins Medium 14px

---

## Visual Enhancements

**Shadows**:
- Card default: subtle `0 1px 3px rgba(0,0,0,0.1)`
- Card hover: medium `0 4px 6px rgba(0,0,0,0.1)`
- Elevated elements: `0 10px 15px rgba(0,0,0,0.1)`
- Purple glow: `0 4px 20px rgba(140, 82, 255, 0.15)`

**Borders**:
- Default: `hsl(240, 6%, 90%)`
- Hover/Active: Purple `#8c52ff`
- Focus: Purple with thicker weight

**Gradients**:
- Use sparingly for hero sections or special CTAs
- Purple gradient: `linear-gradient(135deg, #8c52ff 0%, #a475ff 100%)`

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
- Purple CTA button

### Hero Section
- Large heading with purple accent words
- Subtitle with generous line height
- Primary and secondary CTAs
- Clean, spacious layout
- Optional: Light purple background gradient

### Feature Cards
- 3-column grid on desktop
- Icon + Title + Description format
- Purple icons or purple accent elements
- White cards with borders
- Hover effect with purple glow

### Forms
- Clear labels above inputs
- Purple focus states
- Validation messages
- Submit button: Primary purple

### Footer
- Light gray background `hsl(240, 5%, 96%)`
- 4-column layout
- Social links in purple
- Copyright and legal in small gray text

---

## Accessibility

**Contrast Ratios**:
- Body text on white: >7:1 (AAA)
- Purple on white: >4.5:1 (AA)
- All interactive elements meet WCAG AA standards

**Focus States**:
- Visible purple ring on all interactive elements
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
- Primary: Purple version on white
- Maintain clear space around logo
- Minimum size: 120px width

**Iconography**:
- Use outline style icons (Lucide)
- Purple for active/interactive states
- Gray for inactive states
- Size: 20px-24px standard

**Photography**:
- Professional AEC industry images
- Construction sites, architecture, teamwork
- Light, bright, optimistic mood
- High quality, well-composed
