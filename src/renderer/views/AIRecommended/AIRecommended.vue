<template>
  <div class="ai-recommended-container">
    <!-- Header Section -->
    <div class="ai-header glass-card">
      <div class="header-content">
        <div class="header-title">
          <FontAwesomeIcon
            :icon="['fas', 'brain']"
            class="brain-icon"
          />
          <h1>AI Recommended For You</h1>
        </div>
        <p class="header-subtitle">
          Personalized recommendations powered by machine learning
        </p>
      </div>

      <!-- Stats Bar -->
      <div class="stats-bar">
        <div class="stat-item glass-badge">
          <FontAwesomeIcon :icon="['fas', 'video']" />
          <span>{{ totalVideos }} Videos</span>
        </div>
        <div class="stat-item glass-badge">
          <FontAwesomeIcon :icon="['fas', 'chart-line']" />
          <span>Model Trained: {{ modelAccuracy }}%</span>
        </div>
        <div class="stat-item glass-badge">
          <FontAwesomeIcon :icon="['fas', 'thumbs-up']" />
          <span>{{ ratingsCount }} Ratings</span>
        </div>
      </div>
    </div>

    <!-- Filter Section -->
    <div class="filter-section glass-card">
      <div class="filter-tabs">
        <button
          v-for="filter in filters"
          :key="filter.id"
          class="filter-tab glass-button"
          :class="{ active: activeFilter === filter.id }"
          @click="activeFilter = filter.id"
        >
          <FontAwesomeIcon :icon="filter.icon" />
          {{ filter.label }}
        </button>
      </div>

      <button
        class="refresh-button glass-button"
        @click="refreshRecommendations"
      >
        <FontAwesomeIcon
          :icon="['fas', 'sync-alt']"
          :class="{ spinning: isLoading }"
        />
        Refresh
      </button>
    </div>

    <!-- Loading State -->
    <div
      v-if="isLoading"
      class="loading-container"
    >
      <div class="loading-spinner glass-card">
        <FontAwesomeIcon
          :icon="['fas', 'brain']"
          class="brain-icon-large spinning"
        />
        <p>AI is analyzing your preferences...</p>
      </div>
    </div>

    <!-- Videos Grid -->
    <div
      v-else-if="filteredVideos.length > 0"
      class="videos-grid"
    >
      <ai-video-card
        v-for="video in filteredVideos"
        :key="video.id"
        :video="video"
        @rate="handleVideoRating"
      />
    </div>

    <!-- Empty State -->
    <div
      v-else
      class="empty-state glass-card"
    >
      <FontAwesomeIcon
        :icon="['fas', 'robot']"
        class="robot-icon"
      />
      <h2>No Recommendations Yet</h2>
      <p>Start watching videos and rating them to train the AI!</p>
      <button
        class="explore-button glass-button"
        @click="goToTrending"
      >
        <FontAwesomeIcon :icon="['fas', 'fire']" />
        Explore Trending
      </button>
    </div>

    <!-- Training Info Banner -->
    <div
      v-if="showTrainingBanner"
      class="training-banner glass-card"
    >
      <FontAwesomeIcon :icon="['fas', 'info-circle']" />
      <p>
        The AI needs at least <strong>10 ratings</strong> to start making accurate predictions.
        Current: <strong>{{ ratingsCount }}/10</strong>
      </p>
      <button
        class="close-banner"
        @click="showTrainingBanner = false"
      >
        <FontAwesomeIcon :icon="['fas', 'times']" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import AiVideoCard from '../../components/ai-video-card/ai-video-card.vue'

const router = useRouter()

// State
const isLoading = ref(true)
const activeFilter = ref('all')
const showTrainingBanner = ref(true)
const totalVideos = ref(24)
const modelAccuracy = ref(87)
const ratingsCount = ref(5)

// Mock data - will be replaced with real data from AI engine
const videos = ref([
  {
    id: 'dQw4w9WgXcQ',
    title: 'Building a Full Stack App with React, Node.js, and MongoDB - Complete Tutorial',
    channelName: 'Tech with Tim',
    channelId: 'UCxxxxx',
    thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
    duration: '45:23',
    viewCount: 1250000,
    publishedAt: '2024-12-10',
    confidence: 92,
    reasons: [
      '95% similar to videos you watched',
      'From channel you\'re subscribed to',
      'Trending in "Programming" category',
      'Published 6 days ago',
      'High engagement rate (9.2%)',
      'You watched 5 similar tutorials'
    ]
  },
  {
    id: 'abc123def45',
    title: 'Machine Learning Explained in 15 Minutes - Beginner Friendly',
    channelName: 'Code Academy',
    channelId: 'UCyyyyyy',
    thumbnail: 'https://img.youtube.com/vi/abc123def45/maxresdefault.jpg',
    duration: '15:42',
    viewCount: 890000,
    publishedAt: '2024-12-14',
    confidence: 88,
    reasons: [
      '88% match with your interests',
      'Popular in AI/ML category',
      'Beginner-friendly content',
      'Recently published (2 days ago)',
      'Similar to 8 videos you liked'
    ]
  },
  {
    id: 'xyz789ghi01',
    title: 'CSS Glassmorphism Effect Tutorial - Modern Web Design',
    channelName: 'Web Dev Simplified',
    channelId: 'UCzzzzz',
    thumbnail: 'https://img.youtube.com/vi/xyz789ghi01/maxresdefault.jpg',
    duration: '12:18',
    viewCount: 567000,
    publishedAt: '2024-12-13',
    confidence: 85,
    reasons: [
      'Matches your CSS learning pattern',
      'Trending in Web Design',
      'Short format (12 minutes)',
      'High like ratio (95%)',
      'Related to UI/UX topics you follow'
    ]
  },
  {
    id: 'qwe456rty78',
    title: 'Python Data Science Project - Analyze Real World Data',
    channelName: 'Data Science Dojo',
    channelId: 'UCaaaaaa',
    thumbnail: 'https://img.youtube.com/vi/qwe456rty78/maxresdefault.jpg',
    duration: '32:55',
    viewCount: 423000,
    publishedAt: '2024-12-11',
    confidence: 82,
    reasons: [
      'Python projects interest you',
      'Data analysis content match',
      'Medium length video',
      'From verified channel',
      '3 similar videos in history'
    ]
  },
  {
    id: 'uio890pas12',
    title: 'Docker Crash Course - Containerization Made Easy',
    channelName: 'TechWorld with Nana',
    channelId: 'UCbbbbb',
    thumbnail: 'https://img.youtube.com/vi/uio890pas12/maxresdefault.jpg',
    duration: '28:45',
    viewCount: 1100000,
    publishedAt: '2024-12-09',
    confidence: 79,
    reasons: [
      'DevOps topic you explore',
      'Crash course format you like',
      'Popular tutorial (1.1M views)',
      'Published last week',
      'Matches your tech stack'
    ]
  },
  {
    id: 'jkl345mno67',
    title: 'JavaScript Tips and Tricks - Pro Developer Secrets',
    channelName: 'Fireship',
    channelId: 'UCccccc',
    thumbnail: 'https://img.youtube.com/vi/jkl345mno67/maxresdefault.jpg',
    duration: '8:23',
    viewCount: 2100000,
    publishedAt: '2024-12-15',
    confidence: 94,
    reasons: [
      'JavaScript is your top interest',
      'Quick tips format (8 min)',
      'From highly-rated channel',
      'Just published today!',
      'Very high engagement'
    ]
  }
])

const filters = [
  { id: 'all', label: 'All', icon: ['fas', 'th'] },
  { id: 'high-confidence', label: 'Best Match', icon: ['fas', 'star'] },
  { id: 'new', label: 'New', icon: ['fas', 'clock'] },
  { id: 'trending', label: 'Trending', icon: ['fas', 'fire'] }
]

const filteredVideos = computed(() => {
  let filtered = videos.value

  switch (activeFilter.value) {
    case 'high-confidence':
      filtered = filtered.filter(v => v.confidence >= 85)
      break
    case 'new':
      filtered = [...filtered].sort((a, b) =>
        new Date(b.publishedAt) - new Date(a.publishedAt)
      )
      break
    case 'trending':
      filtered = [...filtered].sort((a, b) => b.viewCount - a.viewCount)
      break
  }

  return filtered
})

// Methods
function handleVideoRating({ videoId, liked }) {
  // console.log(`Video ${videoId} rated:`, liked ? 'liked' : 'disliked')
  // TODO: Send to AI training system
  ratingsCount.value++

  if (ratingsCount.value >= 10) {
    showTrainingBanner.value = false
  }
}

function refreshRecommendations() {
  isLoading.value = true
  // TODO: Fetch new recommendations from AI engine
  setTimeout(() => {
    isLoading.value = false
  }, 1500)
}

function goToTrending() {
  router.push('/trending')
}

onMounted(() => {
  // TODO: Load recommendations from AI engine
  setTimeout(() => {
    isLoading.value = false
  }, 1000)

  if (ratingsCount.value >= 10) {
    showTrainingBanner.value = false
  }
})
</script>

<style scoped src="./AIRecommended.css" />
