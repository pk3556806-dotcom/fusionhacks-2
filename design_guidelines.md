# FusionHackLabs Design Guidelines

## Design Approach
**Hybrid Approach**: Material Design system for application interface + Reference-based landing page inspired by Linear, Devpost, and Vercel's clean aesthetic.

**Rationale**: The platform requires robust form handling, dashboards, and data displays (Design System strength) while the landing page needs visual impact to attract participants (Reference-based creativity).

---

## Typography System

**Font Families** (via Google Fonts):
- Primary: Inter (400, 500, 600, 700) - UI elements, body text, forms
- Accent: Space Grotesk (600, 700) - Headlines, hero text, section titles

**Type Scale**:
- Hero: text-6xl md:text-7xl (Space Grotesk Bold)
- H1: text-4xl md:text-5xl (Space Grotesk Semibold)
- H2: text-3xl md:text-4xl (Space Grotesk Semibold)
- H3: text-2xl (Inter Semibold)
- Body: text-base (Inter Regular)
- Small: text-sm (Inter Regular)
- Labels: text-sm (Inter Medium)

---

## Layout System

**Spacing Primitives**: Use Tailwind units of **2, 4, 6, 8, 12, 16, 20, 24**
- Micro spacing: p-2, gap-2 (buttons, chips)
- Standard spacing: p-4, gap-4, m-4 (cards, form fields)
- Section spacing: py-12 md:py-20, px-6 md:px-8
- Large gaps: gap-8, gap-12 (feature grids, dashboards)

**Container Widths**:
- Full-width sections: w-full with max-w-7xl mx-auto
- Content sections: max-w-6xl mx-auto
- Forms: max-w-md mx-auto
- Dashboards: max-w-7xl with sidebar layouts

---

## Component Library

### Navigation
- **Header**: Sticky top-0, backdrop-blur-md, logo left + nav center + "Login/Register" buttons right
- **Dashboard Sidebar**: Fixed left, w-64, collapsible on mobile, icon + label navigation items

### Cards
- **Event Cards**: Rounded-xl, shadow-lg hover:shadow-2xl transition, p-6, image thumbnail + title + date + CTA
- **Feature Cards**: Rounded-lg, border, p-6, icon top (48px) + title + description
- **Stats Cards**: Compact, rounded-lg, p-4, large number + label

### Forms
- **Input Fields**: Rounded-lg, border-2, px-4 py-3, focus:ring-2 focus:border-blue-500
- **Labels**: text-sm font-medium, mb-2
- **Buttons**: 
  - Primary: Rounded-lg, px-6 py-3, font-semibold, shadow-md
  - Secondary: Rounded-lg, px-6 py-3, border-2, font-semibold
  - On hero images: backdrop-blur-md bg-white/20 border border-white/30 text-white

### Data Display
- **Tables**: Striped rows, hover states, responsive (cards on mobile)
- **Leaderboard**: Numbered list, avatar + name + score, top 3 highlighted
- **Badges**: Rounded-full, px-3 py-1, text-xs font-semibold (status indicators)

### Modals & Overlays
- **Modal**: Fixed center, max-w-2xl, rounded-2xl, p-8, backdrop-blur background
- **Toast Notifications**: Fixed top-right, slide-in animation, auto-dismiss

---

## Page-Specific Guidelines

### Landing Page (Marketing)
**Hero Section** (h-screen):
- Full-screen background image (hackathon workspace, team collaborating, code on screens)
- Centered content: Large headline + subtext + "Register Now" CTA
- Floating stats cards (e.g., "1000+ Participants", "50+ Events")

**Sections** (5-6 total):
1. **Hero** - Full viewport with image
2. **Why Join** - 2-column grid (lg:grid-cols-2) with icons + benefits
3. **How It Works** - 3-step process (lg:grid-cols-3), numbered cards
4. **Upcoming Hackathons** - Horizontal scroll of event cards (3-4 visible)
5. **Success Stories/Stats** - Split layout: testimonial + metrics grid
6. **CTA Section** - Centered, "Start Your Journey" + dual CTAs (Register/Login)

### Authentication Pages
- Centered card (max-w-md), minimal, logo top, social auth buttons + divider + email form
- "New here? Register" toggle between login/register states

### Dashboard
- **Sidebar Navigation**: My Hackathons, Teams, Profile, Certificates, Leaderboard
- **Main Content**: 3-column grid on desktop (md:grid-cols-3) - Registered events, Upcoming deadlines, Quick stats
- **Data Tables**: Responsive, pagination for long lists

### Registration Flow
- **Multi-step Form**: Progress indicator top, steps: Profile → Team → Payment
- **Payment Page**: Left: Order summary card, Right: Stripe payment form

### Admin Panel
- Dense data tables, filter/search bars, action buttons per row, stats dashboard with charts

---

## Icons
**Heroicons** (via CDN) - solid for filled states, outline for default UI

---

## Images

**Hero Image**: Large, high-quality photo showing diverse team collaborating at hackathon, laptops with code, post-it notes, energetic atmosphere. Position: background-cover with overlay gradient (from-black/60 to-transparent).

**Section Images**: 
- Benefits section: Icons only, no photos
- Hackathon cards: Thumbnail images (16:9 ratio) showing event themes
- Testimonials: Profile photos (circular, 64px)

---

This design balances professional credibility with energetic innovation, using proven patterns for complex workflows while maintaining visual excitement on public-facing pages.