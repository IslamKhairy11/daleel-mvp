# Daleel.ai Design Guidelines

## Design Approach
**System**: Linear-inspired design system adapted for AEC industry with dark theme emphasis. Professional, data-forward interface with clean geometry reflecting architectural precision.

**Key Principles**: 
- Architectural precision in layouts and spacing
- Trust through clarity and professionalism
- Industry-specific visual language
- Dark theme sophistication

---

## Typography System

**Primary Font**: Poppins (via Google Fonts)
- Modern, geometric sans-serif with excellent readability
- Friendly yet professional character
- Body: 400-500 weight
- Semi-bold UI: 500-600 weight

**Heading Font**: Space Grotesk
- Contemporary, technical aesthetic perfect for AEC industry
- Strong, distinctive character for brand identity
- Headings: 600-700 weight
- Display titles: 700-800 weight

**Type Scale**:
- Hero H1: text-5xl to text-6xl (Desktop) / text-4xl (Mobile)
- Section H2: text-4xl / text-3xl  
- Card H3: text-2xl / text-xl
- Body: text-base to text-lg
- Small/Meta: text-sm

**Letter Spacing**:
- Headings: -0.025em to -0.035em (tighter for impact)
- Body text: -0.011em (subtle tightening for modern feel)
- Buttons/UI: -0.011em

**Line Height**: 
- Body: 1.7 (generous for readability)
- Headings: leading-tight (1.25)
- UI elements: leading-normal

---

## Layout System

**Spacing Units**: Use Tailwind's 4, 6, 8, 12, 16, 20, 24, 32 units consistently

**Container Strategy**:
- Max-width: max-w-7xl for main content
- Section padding: py-20 lg:py-32
- Responsive gaps: gap-8 lg:gap-12

**Grid Patterns**:
- Features: 3-column desktop (lg:grid-cols-3), 1-column mobile
- Process/Steps: 4-column desktop (lg:grid-cols-4), 2-column tablet
- Testimonials: 2-column desktop (lg:grid-cols-2)

---

## Page Structure (7 Core Sections)

### 1. Navigation
Sticky header with dark background (#1E1E24), height h-20
- Logo left, navigation center, "Get Started" button (#48BF84) right
- Border bottom with subtle divider

### 2. Hero Section (100vh)
**Large background image**: Construction site/modern architecture project with professional team overlay
- Full-viewport height with gradient overlay (from #1E1E24/80 to transparent)
- Centered content with max-w-4xl
- H1 headline + subheadline (text-xl opacity-90)
- Two CTAs: Primary (#48BF84 with blur backdrop), Secondary (outline)
- Trust badge strip below: "Trusted by 500+ AEC firms" with company logos

### 3. Value Proposition
Three-column grid with icon + metric + description cards
- Dark cards (#1E1E24 with subtle border)
- Green accent numbers (#48BF84, text-4xl)
- Icons from Heroicons (outline style)

### 4. Features Showcase
Alternating layout (image-text, text-image pattern)
- 2-column desktop grid for each feature
- Feature images: Dashboard screenshots, AI matching interface, candidate profiles
- 4 key features minimum with detailed descriptions

### 5. How It Works (Process)
4-column step cards with numbers
- Sequential numbering with connecting lines
- Each card: Number (green accent) + Icon + Title + Description
- Background: slightly lighter than main (#262630 approx)

### 6. Social Proof
2-column testimonial grid
- Company logo + Quote + Name/Title/Company
- Avatar images for testimonial authors
- Star ratings (green)

### 7. CTA Section + Footer
**CTA Section**: Centered, contained with green accent background
- Compelling headline + subheadline
- Single prominent CTA button (white on green)

**Footer**: 4-column layout
- Company info + Product links + Resources + Contact
- Newsletter signup form (inline)
- Social icons + Legal links at bottom

---

## Component Library

**Cards**: Rounded-xl, subtle border (#FCFCFC/10), p-6 to p-8, hover:border-[#48BF84]/50 transition

**Buttons**:
- Primary: bg-[#48BF84], text-white, px-8 py-4, rounded-lg, font-medium
- Secondary: border-2 border-[#FCFCFC]/20, backdrop-blur-sm for image overlays
- Size: Consistent height h-12 to h-14

**Form Inputs**: Dark bg (#262630), border (#FCFCFC/10), focus:border-[#48BF84], px-4 py-3, rounded-lg

**Icons**: Heroicons outline, size-6 default, green accent for active states

**Badges/Tags**: Small pills with green accent, rounded-full, px-3 py-1, text-sm

---

## Images Section

**Hero Image**: Wide-angle construction site or modern architectural project with team collaboration, professional photography, bright natural lighting to contrast dark overlay

**Feature Screenshots**: 
- AI matching dashboard interface
- Candidate pipeline view
- Job posting builder
- Analytics dashboard

**Testimonial Photos**: Professional headshots of hiring managers, architects, construction executives

**Company Logos**: Well-known AEC firms in monochrome/white treatment for trust indicators

**Process Icons**: Use Heroicons for Upload, AI Match, Review, Hire workflow

---

## Visual Enhancements

**Subtle Gradients**: Use sparingly on card hovers (green accent glow effect)

**Borders**: Consistently use #FCFCFC at 10% opacity

**Backdrop Blur**: Apply to buttons on images (backdrop-blur-md)

**Shadows**: Minimal, use for elevation on interactive elements only