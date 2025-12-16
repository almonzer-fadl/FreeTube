# FreeTube Complete Redesign & AI Integration Plan

## Overview
Complete redesign of FreeTube with glassmorphism styling adapted to all existing themes, AI training buttons throughout the app, and customizable gradient backgrounds. Focus on **usability first**, minimal YouTube-like functionality with Apple aesthetics.

## Design Philosophy
1. **Usability First** - Functional, intuitive, efficient
2. **Minimalism** - Clean, uncluttered interface
3. **YouTube-like Functionality** - Familiar patterns users know
4. **Apple-like Aesthetics** - Elegant, refined visual design
5. **Glassmorphism** - Semi-transparent, blurred backgrounds with depth

---

## Phase 1: AI Training Buttons (Thumbs Up/Down)

### 1.1 Create Reusable AI Rating Component
**File**: `src/renderer/components/AIRatingButtons/AIRatingButtons.vue`

**Purpose**: Compact, reusable thumbs up/down buttons for AI training

**Features**:
- Small, unobtrusive design
- Shows current rating state (liked/disliked/neutral)
- Smooth animations
- Accessible (keyboard navigation, ARIA labels)
- Works with both light and dark themes
- Optional tooltip showing "Train AI with your feedback"

**Props**:
- `videoId` (required)
- `size` (small/medium/large)
- `variant` (inline/overlay/floating)
- `showLabels` (boolean)

### 1.2 Integration Location 1: Video Cards (ft-list-video)
**File**: `src/renderer/components/ft-list-video/ft-list-video.vue`

**Changes**:
- Add AI rating buttons next to the existing playlist/bookmark icons
- Position in the `.playlistIcons` span
- Show on hover (desktop) or always visible (mobile)
- Respect `alwaysShowAddToPlaylistButton` setting for consistency

**Implementation**:
```vue
<span class="playlistIcons">
  <!-- Existing buttons: playlist, bookmark, arrows, trash -->

  <!-- NEW: AI Rating Buttons -->
  <AIRatingButtons
    :video-id="id"
    size="small"
    variant="inline"
    class="aiRatingButtons"
    :class="alwaysShowAddToPlaylistButton ? 'alwaysVisible' : ''"
  />
</span>
```

**CSS Updates**: `src/renderer/components/ft-list-video/ft-list-video.scss`
- Match existing icon button styling
- Hover states
- Mobile responsiveness

### 1.3 Integration Location 2: Watch Page (WatchVideoInfo)
**File**: `src/renderer/components/WatchVideoInfo/WatchVideoInfo.vue`

**Changes**:
- Add prominent AI rating buttons in the video buttons section
- Position alongside like/dislike, share, download buttons
- Larger size for visibility
- Include label "Train AI" or "Help Improve Recommendations"

**Implementation**:
```vue
<div class="videoOptions">
  <span class="videoOptionsMobileRow">
    <!-- Existing buttons: playlist, bookmark, save progress -->

    <!-- NEW: AI Rating Section -->
    <div class="aiRatingSection">
      <span class="aiRatingLabel">{{ $t('AI.Train Recommendations') }}</span>
      <AIRatingButtons
        :video-id="id"
        size="medium"
        variant="inline"
        :show-labels="true"
      />
    </div>
  </span>
  <!-- Other button rows -->
</div>
```

### 1.4 Integration Location 3: Video Player Overlay
**File**: `src/renderer/components/ft-shaka-video-player/ft-shaka-video-player.vue`

**Changes**:
- Add AI rating button overlay that appears on video controls hover
- Position in top-right corner of video player
- Fades in/out with player controls
- Minimal, icon-only design
- Semi-transparent background

**Implementation**:
```vue
<div class="ftVideoPlayer shaka-video-container">
  <video ref="video" class="player" />

  <!-- NEW: AI Rating Overlay -->
  <Transition name="fade">
    <div
      v-if="showControls && !hideAIRating"
      class="aiRatingOverlay"
    >
      <AIRatingButtons
        :video-id="videoId"
        size="small"
        variant="overlay"
      />
    </div>
  </Transition>

  <!-- Existing overlays: stats, offline message, etc. -->
</div>
```

**CSS**: Add overlay positioning, glassmorphism effect, smooth transitions

### 1.5 AI Rating Backend Integration
**Files to Modify**:
- `src/renderer/components/AIRatingButtons/AIRatingButtons.vue`

**Vuex Integration**:
```javascript
// In AIRatingButtons.vue
import { useStore } from 'vuex'

const store = useStore()

async function handleThumbsUp() {
  await store.dispatch('aiRecommendations/saveRating', {
    videoId: props.videoId,
    liked: true,
    confidence: null, // User explicit rating has no confidence score
    reasons: ['User explicit feedback']
  })

  showToast('Thanks for training the AI!')
}
```

---

## Phase 2: Glassmorphism Theme System

### 2.1 Enhanced Glassmorphism Base Styles
**File**: `src/renderer/glassmorphism-base.css`

**Current State**: Basic glassmorphism classes exist
**Enhancements Needed**:

1. **Theme-Adaptive Variables**
   - Add CSS variables for each theme (light, dark, nordic, hotPink, etc.)
   - Different blur intensities per theme
   - Different opacity levels per theme

```css
/* Light theme glassmorphism */
.light {
  --glass-bg: rgba(255, 255, 255, 0.1);
  --glass-bg-hover: rgba(255, 255, 255, 0.15);
  --glass-bg-active: rgba(255, 255, 255, 0.2);
  --glass-border: rgba(255, 255, 255, 0.2);
  --glass-shadow: rgba(0, 0, 0, 0.1);
  --glass-shadow-lg: rgba(0, 0, 0, 0.15);
  --glass-text-primary: #212121;
  --glass-text-secondary: #424242;
  --blur-sm: 10px;
  --blur-md: 20px;
  --blur-lg: 30px;
}

/* Dark theme glassmorphism */
.dark {
  --glass-bg: rgba(48, 48, 48, 0.3);
  --glass-bg-hover: rgba(48, 48, 48, 0.4);
  --glass-bg-active: rgba(48, 48, 48, 0.5);
  --glass-border: rgba(255, 255, 255, 0.1);
  --glass-shadow: rgba(0, 0, 0, 0.3);
  --glass-shadow-lg: rgba(0, 0, 0, 0.4);
  --glass-text-primary: #eee;
  --glass-text-secondary: #ddd;
  --blur-sm: 15px;
  --blur-md: 25px;
  --blur-lg: 35px;
}

/* Add similar blocks for: black, nordic, hotPink, pastelPink, dracula,
   catppuccinMocha, solarizedDark, gruvboxDark, gruvboxLight, etc. */
```

2. **Additional Glass Utility Classes**
```css
.glass-input {
  /* For search bars, text inputs */
}

.glass-nav-item {
  /* For navigation links */
}

.glass-video-card {
  /* For video thumbnails/cards */
}

.glass-modal {
  /* For prompts, dialogs */
}

.glass-dropdown {
  /* For dropdown menus */
}
```

3. **Animations**
```css
@keyframes glassShimmer {
  0%, 100% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
}

.glass-shimmer {
  background: linear-gradient(
    120deg,
    var(--glass-bg) 0%,
    var(--glass-bg-hover) 50%,
    var(--glass-bg) 100%
  );
  background-size: 200% 100%;
  animation: glassShimmer 3s ease infinite;
}
```

### 2.2 Customizable Gradient Background System
**File**: `src/renderer/App.css`

**Current**: Fixed purple-pink gradient
**Enhancement**: User-customizable gradients

**Implementation**:

1. **Add Gradient Presets**
```css
/* Gradient presets stored as CSS variables */
:root {
  /* Current default */
  --gradient-1: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);

  /* New presets */
  --gradient-2: linear-gradient(135deg, #f093fb 0%, #f5576c 50%, #ffd140 100%);
  --gradient-3: linear-gradient(135deg, #4facfe 0%, #00f2fe 50%, #43e97b 100%);
  --gradient-4: linear-gradient(135deg, #fa709a 0%, #fee140 50%, #30cfd0 100%);
  --gradient-5: linear-gradient(135deg, #a8edea 0%, #fed6e3 50%, #a8edea 100%);
  --gradient-6: linear-gradient(135deg, #2c3e50 0%, #3498db 50%, #2c3e50 100%);
  --gradient-7: linear-gradient(135deg, #000000 0%, #434343 50%, #000000 100%);

  /* Custom gradient (can be set by user) */
  --gradient-custom: var(--gradient-1);

  /* Active gradient */
  --active-gradient: var(--gradient-1);
}

body {
  background: var(--active-gradient);
  background-size: 400% 400%;
  animation: gradientShift 15s ease infinite;
}
```

2. **Settings Integration**
**File**: `src/renderer/views/Settings/Settings.vue` (General Settings or new Appearance tab)

Add setting:
- **Background Gradient**: Dropdown with 7 presets + "Custom" option
- **Custom Gradient**: Color pickers for 3 gradient stops
- **Gradient Animation**: Toggle on/off
- **Gradient Animation Speed**: Slider (5s - 30s)

**Vuex Store**:
```javascript
// settings module
state: {
  activeGradient: 'gradient-1',
  customGradientColors: ['#667eea', '#764ba2', '#f093fb'],
  gradientAnimationEnabled: true,
  gradientAnimationSpeed: 15
}
```

**Apply Gradient**:
```javascript
// In App.vue mounted/watch
function applyGradient() {
  const gradient = store.state.settings.activeGradient
  document.documentElement.style.setProperty('--active-gradient', `var(--${gradient})`)

  if (gradient === 'gradient-custom') {
    const colors = store.state.settings.customGradientColors
    const customGradient = `linear-gradient(135deg, ${colors[0]} 0%, ${colors[1]} 50%, ${colors[2]} 100%)`
    document.documentElement.style.setProperty('--gradient-custom', customGradient)
  }
}
```

---

## Phase 3: Core Component Redesign (High Priority)

### Priority Order (Usability First)
1. ✅ **Navigation** (TopNav, SideNav) - Already partially done
2. **Video Cards** (ft-list-video) - Most used component
3. **Watch Page** (Watch.vue, WatchVideoInfo) - Primary content
4. **Search** (SearchPage, FtSearchFilters)
5. **Subscriptions** (Subscriptions.vue)
6. **History** (History.vue)
7. **Channel Pages** (Channel.vue)
8. **Playlists** (Playlist.vue, UserPlaylists.vue)
9. **Settings** (Settings.vue + all settings components)

### 3.1 Video Cards (ft-list-video) - HIGHEST PRIORITY
**File**: `src/renderer/components/ft-list-video/ft-list-video.vue`
**CSS**: `src/renderer/components/ft-list-video/ft-list-video.scss`

**Current Issues**:
- Flat design with simple box shadow
- Cluttered layout
- Poor hover states

**Redesign Goals**:
- Clean, minimal layout
- Glassmorphism card background
- Smooth hover animations (lift + glow effect)
- Better typography hierarchy
- More spacing, less clutter
- YouTube-like thumbnail aspect ratio

**Specific Changes**:

1. **Card Container**
```scss
.ft-list-video {
  // Remove old styles

  // New glassmorphism base
  @extend .glass-card;
  border-radius: 12px;
  padding: 0;
  margin: 12px;
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);

  &:hover {
    transform: translateY(-4px);
    @extend .glass-card-hover;
  }

  // Grid mode: vertical card
  &.grid {
    display: flex;
    flex-direction: column;
  }

  // List mode: horizontal card
  &.list {
    display: flex;
    flex-direction: row;
  }
}
```

2. **Thumbnail Section**
```scss
.videoThumbnail {
  position: relative;
  aspect-ratio: 16 / 9; // YouTube-like
  overflow: hidden;

  .thumbnailImage {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.3s ease;
  }

  &:hover .thumbnailImage {
    transform: scale(1.05); // Subtle zoom
  }

  .videoDuration {
    position: absolute;
    bottom: 8px;
    right: 8px;
    background: rgba(0, 0, 0, 0.8);
    backdrop-filter: blur(10px);
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: 600;
    color: white;
  }

  .watchedProgressBar {
    position: absolute;
    bottom: 0;
    left: 0;
    height: 3px;
    background: var(--accent-color);
    transition: width 0.3s ease;
  }
}
```

3. **Info Section**
```scss
.info {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;

  .title {
    font-size: 14px;
    font-weight: 500;
    line-height: 1.4;
    color: var(--glass-text-primary);
    margin: 0;

    // Clamp to 2 lines
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .infoLine {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    color: var(--glass-text-secondary);

    .channelName {
      &:hover {
        color: var(--accent-color);
      }
    }
  }

  .buttonStack {
    display: flex;
    gap: 8px;
    margin-top: auto;
  }
}
```

4. **Icon Buttons Redesign**
```scss
.playlistIcons {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  gap: 6px;
  opacity: 0;
  transition: opacity 0.2s ease;

  .ft-list-video:hover & {
    opacity: 1;
  }

  .ft-icon-button {
    background: rgba(0, 0, 0, 0.7);
    backdrop-filter: blur(10px);
    border-radius: 50%;
    padding: 8px;

    &:hover {
      background: rgba(0, 0, 0, 0.85);
      transform: scale(1.1);
    }
  }
}
```

### 3.2 Watch Page Redesign
**Files**:
- `src/renderer/views/Watch/Watch.vue`
- `src/renderer/views/Watch/Watch.scss`
- `src/renderer/components/WatchVideoInfo/WatchVideoInfo.vue`
- `src/renderer/components/WatchVideoDescription/WatchVideoDescription.vue`

**Goals**:
- Clean, focused layout
- Minimal distractions
- YouTube-like information hierarchy
- Glassmorphism for info cards

**Layout Structure**:
```
┌─────────────────────────────────────────────┐
│          Video Player (Full Width)          │
│            (Glassmorphism overlay)          │
└─────────────────────────────────────────────┘
┌──────────────────────┬──────────────────────┐
│  Video Info          │  Sidebar             │
│  - Title             │  - Recommended       │
│  - Channel           │  - Playlist          │
│  - Buttons           │                      │
│  - Description       │                      │
│  - Comments          │                      │
└──────────────────────┴──────────────────────┘
```

**Specific Changes**:

1. **Video Player Container**
```scss
.videoPlayer {
  width: 100%;
  max-width: 100%;
  background: var(--glass-bg);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 8px 32px var(--glass-shadow);
}
```

2. **Watch Video Info**
```scss
.watchVideoInfo {
  @extend .glass-card;
  padding: 20px;
  margin-bottom: 16px;
  border-radius: 12px;

  .videoTitle {
    font-size: 20px;
    font-weight: 600;
    line-height: 1.3;
    margin-bottom: 12px;
    color: var(--glass-text-primary);
  }

  .videoMetrics {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;

    .datePublishedAndViewCount {
      font-size: 14px;
      color: var(--glass-text-secondary);
    }

    .likeBarContainer {
      // Redesign like bar with glassmorphism
    }
  }

  .profileRow {
    display: flex;
    align-items: center;
    gap: 12px;

    .channelThumbnail {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      border: 2px solid var(--glass-border);
    }
  }

  .videoButtons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 16px;
  }
}
```

### 3.3 Search Page
**Files**:
- `src/renderer/views/SearchPage/SearchPage.vue`
- `src/renderer/components/FtSearchFilters/FtSearchFilters.vue`

**Goals**:
- Clean search bar with glassmorphism
- Filter chips with glass effect
- Grid layout for results

**Changes**:

1. **Search Bar** (already in TopNav)
   - Ensure glassmorphism is applied
   - Smooth focus states
   - Search suggestions with glass dropdown

2. **Filter Chips**
```scss
.searchFilter {
  @extend .glass-badge;
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;

  &.active {
    background: var(--accent-color);
    color: white;
  }

  &:hover:not(.active) {
    @extend .glass-badge-hover;
  }
}
```

3. **Results Grid**
   - Use ft-list-video components (already redesigned)
   - Masonry layout option

### 3.4 Subscriptions Page
**File**: `src/renderer/views/Subscriptions/Subscriptions.vue`

**Goals**:
- Clean feed layout
- Filter tabs (All / Videos / Shorts / Live)
- Infinite scroll with smooth loading

**Changes**:

1. **Header Section**
```scss
.subscriptionsHeader {
  @extend .glass-card;
  padding: 20px;
  margin-bottom: 20px;
  border-radius: 12px;

  .filterTabs {
    display: flex;
    gap: 8px;

    .tabButton {
      @extend .glass-button;
      padding: 10px 20px;
      border-radius: 8px;

      &.active {
        background: var(--accent-color);
        color: white;
      }
    }
  }
}
```

2. **Feed Grid**
   - Use ft-list-video components
   - Responsive grid (1-5 columns based on screen width)

### 3.5 History Page
**File**: `src/renderer/views/History/History.vue`

**Goals**:
- Chronological feed with date separators
- Search history feature
- Clear history options
- Watch progress indicators

**Changes**:

1. **Date Separators**
```scss
.dateSeparator {
  @extend .glass-badge;
  display: inline-block;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 500;
  margin: 20px 0 12px 0;
  color: var(--glass-text-primary);
}
```

2. **History Controls**
```scss
.historyControls {
  @extend .glass-card;
  padding: 16px;
  margin-bottom: 20px;
  border-radius: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;

  .searchBox {
    @extend .glass-input;
    // Search styling
  }

  .clearButton {
    @extend .glass-button;
    color: var(--destructive-color);
  }
}
```

### 3.6 Channel Pages
**File**: `src/renderer/views/Channel/Channel.vue`

**Goals**:
- Clean channel header
- Tab navigation (Videos / Shorts / Playlists / About)
- YouTube-like layout

**Changes**:

1. **Channel Header**
```scss
.channelHeader {
  @extend .glass-card;
  padding: 24px;
  border-radius: 12px;
  margin-bottom: 20px;

  .channelBanner {
    width: 100%;
    height: 200px;
    object-fit: cover;
    border-radius: 12px;
    margin-bottom: 16px;
  }

  .channelInfo {
    display: flex;
    gap: 16px;

    .channelAvatar {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      border: 3px solid var(--glass-border);
    }

    .channelDetails {
      flex: 1;

      .channelName {
        font-size: 24px;
        font-weight: 600;
        margin-bottom: 4px;
      }

      .subscriberCount {
        font-size: 14px;
        color: var(--glass-text-secondary);
      }
    }
  }
}
```

2. **Channel Tabs**
```scss
.channelTabs {
  @extend .glass-card;
  padding: 0;
  border-radius: 12px;
  margin-bottom: 20px;
  display: flex;
  overflow-x: auto;

  .tabItem {
    flex: 1;
    padding: 16px;
    text-align: center;
    cursor: pointer;
    transition: all 0.2s ease;
    border-bottom: 3px solid transparent;

    &.active {
      border-bottom-color: var(--accent-color);
      background: var(--glass-bg-hover);
    }

    &:hover:not(.active) {
      background: var(--glass-bg-hover);
    }
  }
}
```

### 3.7 Settings Pages
**File**: `src/renderer/views/Settings/Settings.vue`
**All Settings Components**: DataSettings, DownloadSettings, etc.

**Goals**:
- Clean tabbed interface
- Organized sections
- Clear labels and descriptions
- Glassmorphism cards

**Changes**:

1. **Settings Container**
```scss
.settings {
  max-width: 1200px;
  margin: 0 auto;

  .settingsSidebar {
    @extend .glass-card;
    border-radius: 12px;
    padding: 16px;

    .settingsTab {
      padding: 12px 16px;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.2s ease;

      &.active {
        background: var(--accent-color);
        color: white;
      }

      &:hover:not(.active) {
        background: var(--glass-bg-hover);
      }
    }
  }

  .settingsContent {
    flex: 1;

    .settingsSection {
      @extend .glass-card;
      border-radius: 12px;
      padding: 24px;
      margin-bottom: 16px;

      h2 {
        font-size: 18px;
        font-weight: 600;
        margin-bottom: 16px;
      }
    }
  }
}
```

2. **Form Elements**
   - Glassmorphism inputs, selects, checkboxes
   - Better spacing and alignment
   - Clear visual feedback

---

## Phase 4: Supporting Components

### 4.1 Base Components (Used Everywhere)

1. **ft-card** - Base card component
   - Already identified for glassmorphism
   - Update default styles to use `.glass-card`

2. **FtButton** - Buttons throughout app
   ```scss
   .ftButton {
     @extend .glass-button;
     // Apply to all button variants
   }
   ```

3. **FtIconButton** - Icon buttons
   - Circular glass buttons
   - Hover states

4. **FtInput** - Text inputs
   - Glass input styling
   - Focus states

5. **FtSelect** - Dropdowns
   - Glass dropdown menus
   - Smooth animations

6. **FtPrompt** - Modal dialogs
   - Glass modal backgrounds
   - Backdrop blur

### 4.2 List Components

1. **FtListChannel** - Channel list items
2. **FtListPlaylist** - Playlist list items
3. **FtListHashtag** - Hashtag list items

All need glassmorphism card styling.

### 4.3 Community Posts
**File**: `src/renderer/components/FtCommunityPost/FtCommunityPost.vue`

- Glass card backgrounds
- Better spacing
- Cleaner poll designs

---

## Phase 5: Pages to SKIP (No Updates Needed)

### Files to IGNORE:
1. **Trending**: `src/renderer/views/Trending/`
   - User will never use this
   - Keep existing styles (already partially updated)

2. **Popular**: `src/renderer/views/Popular/`
   - User will never use this

3. **About**: `src/renderer/views/About/`
   - User will never use this

---

## Implementation Strategy

### Step-by-Step Execution Order:

#### Week 1: AI Training Buttons
- [ ] Day 1-2: Create `AIRatingButtons.vue` component
- [ ] Day 3: Integrate into `ft-list-video.vue`
- [ ] Day 4: Integrate into `WatchVideoInfo.vue`
- [ ] Day 5: Integrate into video player overlay
- [ ] Day 6-7: Test all integrations, fix bugs

#### Week 2: Theme System & Background
- [ ] Day 1-2: Enhance `glassmorphism-base.css` with all theme variants
- [ ] Day 3-4: Create gradient customization system
- [ ] Day 5: Add settings UI for gradient selection
- [ ] Day 6-7: Test across all themes, adjust variables

#### Week 3: Core Components (Part 1)
- [ ] Day 1-2: Redesign `ft-list-video` (video cards)
- [ ] Day 3-4: Redesign Watch page layout
- [ ] Day 5: Redesign `WatchVideoInfo` component
- [ ] Day 6-7: Test video cards and watch page

#### Week 4: Core Components (Part 2)
- [ ] Day 1-2: Redesign Search page
- [ ] Day 3-4: Redesign Subscriptions page
- [ ] Day 5: Redesign History page
- [ ] Day 6-7: Test all feed pages

#### Week 5: Supporting Pages
- [ ] Day 1-2: Redesign Channel pages
- [ ] Day 3-4: Redesign Playlist pages
- [ ] Day 5: Redesign UserPlaylists page
- [ ] Day 6-7: Integration testing

#### Week 6: Settings & Polish
- [ ] Day 1-3: Redesign all Settings pages
- [ ] Day 4-5: Base component updates (FtButton, FtInput, etc.)
- [ ] Day 6-7: Final polish, bug fixes

#### Week 7: Testing & Refinement
- [ ] Day 1-2: Cross-theme testing (all 15+ themes)
- [ ] Day 3-4: Mobile responsiveness testing
- [ ] Day 5: Performance optimization
- [ ] Day 6-7: User feedback, final adjustments

---

## Key Design Patterns to Follow

### 1. Consistent Spacing
```scss
// Use 8px grid system
$spacing-xs: 4px;
$spacing-sm: 8px;
$spacing-md: 12px;
$spacing-lg: 16px;
$spacing-xl: 20px;
$spacing-2xl: 24px;
$spacing-3xl: 32px;
```

### 2. Typography Hierarchy
```scss
$font-size-xs: 11px;
$font-size-sm: 12px;
$font-size-base: 14px;
$font-size-lg: 16px;
$font-size-xl: 18px;
$font-size-2xl: 20px;
$font-size-3xl: 24px;

$font-weight-normal: 400;
$font-weight-medium: 500;
$font-weight-semibold: 600;
$font-weight-bold: 700;
```

### 3. Border Radius
```scss
$radius-sm: 4px;
$radius-md: 8px;
$radius-lg: 12px;
$radius-xl: 16px;
$radius-full: 9999px; // For circular elements
```

### 4. Transitions
```scss
$transition-fast: 0.15s ease;
$transition-base: 0.2s ease;
$transition-slow: 0.3s ease;
$transition-bounce: 0.3s cubic-bezier(0.4, 0, 0.2, 1);
```

### 5. Z-Index Scale
```scss
$z-index-base: 1;
$z-index-dropdown: 10;
$z-index-sticky: 100;
$z-index-overlay: 1000;
$z-index-modal: 10000;
$z-index-toast: 100000;
```

---

## Mobile Responsiveness

### Breakpoints
```scss
$mobile: 680px;
$tablet: 1024px;
$desktop: 1280px;
$wide: 1920px;
```

### Mobile-Specific Considerations:
1. **Video Cards**: Switch to list view on mobile
2. **Navigation**: Hamburger menu, slide-out sidebar
3. **Watch Page**: Stack sidebar below video on mobile
4. **Touch Targets**: Minimum 44px for all interactive elements
5. **AI Rating Buttons**: Always visible on mobile (no hover state)

---

## Accessibility Requirements

1. **Keyboard Navigation**: All interactive elements must be keyboard accessible
2. **Focus Indicators**: Clear focus outlines (glassmorphism-friendly)
3. **ARIA Labels**: Proper labels for all buttons, especially AI rating buttons
4. **Color Contrast**: Ensure WCAG AA compliance across all themes
5. **Screen Reader Support**: Semantic HTML, proper heading hierarchy
6. **Reduced Motion**: Respect `prefers-reduced-motion` media query

---

## Performance Considerations

1. **Backdrop Filter**: Can be expensive
   - Use sparingly
   - Disable on low-end devices (add setting?)
   - Fallback to solid colors if needed

2. **Animations**:
   - Use CSS transforms (GPU-accelerated)
   - Avoid animating expensive properties (width, height)
   - Use `will-change` sparingly

3. **Image Loading**:
   - Lazy load video thumbnails
   - Proper aspect ratios to prevent layout shift
   - Placeholder shimmer effect

4. **Gradient Animation**:
   - Allow users to disable
   - Pause when window not focused

---

## Testing Checklist

### Per Component:
- [ ] Light theme
- [ ] Dark theme
- [ ] All 15+ theme variants
- [ ] Mobile view (< 680px)
- [ ] Tablet view (680px - 1024px)
- [ ] Desktop view (> 1024px)
- [ ] Keyboard navigation
- [ ] Screen reader
- [ ] Reduced motion

### Integration Testing:
- [ ] AI rating buttons save correctly
- [ ] Gradient changes apply immediately
- [ ] Theme switching works with glassmorphism
- [ ] All pages load without errors
- [ ] Navigation flows smoothly
- [ ] Video playback unaffected
- [ ] Settings persist correctly

---

## Files Modified Summary

### New Files (Created):
1. `src/renderer/components/AIRatingButtons/AIRatingButtons.vue`
2. `src/renderer/components/AIRatingButtons/AIRatingButtons.css`
3. `REDESIGN_PLAN.md` (this file)

### Modified Files (Glassmorphism):
1. `src/renderer/glassmorphism-base.css` (enhanced)
2. `src/renderer/App.css` (gradient system)
3. `src/renderer/components/SideNav/SideNav.css` (done)
4. `src/renderer/components/TopNav/TopNav.scss` (done)
5. `src/renderer/views/AIRecommended/AIRecommended.css` (done)
6. `src/renderer/views/Trending/Trending-glassmorphism.css` (skip further updates)

### Modified Files (AI Buttons):
1. `src/renderer/components/ft-list-video/ft-list-video.vue`
2. `src/renderer/components/ft-list-video/ft-list-video.scss`
3. `src/renderer/components/WatchVideoInfo/WatchVideoInfo.vue`
4. `src/renderer/components/ft-shaka-video-player/ft-shaka-video-player.vue`

### Modified Files (Core Redesign):
1. `src/renderer/components/ft-card/ft-card.css`
2. `src/renderer/components/FtButton/FtButton.css`
3. `src/renderer/components/FtIconButton/FtIconButton.scss`
4. `src/renderer/components/FtInput/FtInput.css`
5. `src/renderer/views/Watch/Watch.vue`
6. `src/renderer/views/Watch/Watch.scss`
7. `src/renderer/views/SearchPage/SearchPage.vue`
8. `src/renderer/views/Subscriptions/Subscriptions.vue`
9. `src/renderer/views/History/History.vue`
10. `src/renderer/views/Channel/Channel.vue`
11. `src/renderer/views/Playlist/Playlist.vue`
12. `src/renderer/views/UserPlaylists/UserPlaylists.vue`
13. `src/renderer/views/Settings/Settings.vue`
14. All settings component files (~10 files)

### Modified Files (Settings):
1. `src/renderer/store/modules/settings.js` (add gradient settings)

**Total Files: ~40-50 files to modify + 2 new files**

---

## Success Criteria

### Functionality:
- ✅ AI rating buttons work on all video cards
- ✅ AI rating buttons work on watch page
- ✅ AI rating buttons work on video player overlay
- ✅ Ratings save to database correctly
- ✅ Gradient background can be customized
- ✅ All settings persist across sessions

### Design:
- ✅ Glassmorphism applied consistently
- ✅ Works across all 15+ themes
- ✅ Clean, minimal, YouTube-like layout
- ✅ Apple-inspired aesthetics
- ✅ Smooth animations and transitions
- ✅ Responsive on all screen sizes

### Performance:
- ✅ No noticeable lag with glassmorphism
- ✅ Gradient animation smooth
- ✅ Page load times unchanged
- ✅ Video playback unaffected

### Accessibility:
- ✅ WCAG AA compliant
- ✅ Keyboard navigable
- ✅ Screen reader friendly
- ✅ Reduced motion support

---

## Next Steps After Plan Approval

1. **Create branch**: `feature/complete-redesign-and-ai`
2. **Start with Week 1**: AI Rating Buttons
3. **Regular commits**: After each component completion
4. **Test frequently**: Don't wait until end
5. **Seek feedback**: Show progress to user regularly
6. **Document changes**: Update this plan as needed

---

## Notes

- **Usability First**: Every design decision prioritizes functionality
- **Minimal Scope**: Only update pages user actually uses
- **Gradual Implementation**: Can be merged in phases if needed
- **Backwards Compatible**: All changes maintain existing functionality
- **Theme Respect**: Glassmorphism adapts to user's chosen theme
- **User Control**: Gradient, animations can be customized/disabled

