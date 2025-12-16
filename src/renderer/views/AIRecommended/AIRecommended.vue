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
import { useStore } from 'vuex'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import AiVideoCard from '../../components/ai-video-card/ai-video-card.vue'

const router = useRouter()
const store = useStore()

// State
const activeFilter = ref('all')
const showTrainingBanner = ref(true)

// Computed properties from Vuex store
const isLoading = computed(() => store.state.aiRecommendations.isLoading)
const videos = computed(() => store.state.aiRecommendations.recommendations)
const modelStats = computed(() => store.state.aiRecommendations.modelStats)

const totalVideos = computed(() => videos.value.length)
const modelAccuracy = computed(() => modelStats.value.engagementScore || 0)
const ratingsCount = computed(() => modelStats.value.totalRatings || 0)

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

// Helper function to get candidate videos from subscription cache
function getCandidateVideos() {
  const videoCache = store.getters.getVideoCache || {}
  const candidates = []

  // Flatten all videos from all subscribed channels
  Object.values(videoCache).forEach(channelData => {
    if (Array.isArray(channelData.videos)) {
      candidates.push(...channelData.videos)
    }
  })

  return candidates
}

// Helper function to get subscriptions map
function getSubscriptions() {
  const allProfiles = store.state.profiles.profileList || []
  const activeProfile = store.state.profiles.activeProfile
  const currentProfile = allProfiles.find(p => p._id === activeProfile)

  if (!currentProfile || !currentProfile.subscriptions) {
    return {}
  }

  // Create a map of channelId -> channel info
  const subscriptionsMap = {}
  currentProfile.subscriptions.forEach(channel => {
    subscriptionsMap[channel.id] = channel
  })

  return subscriptionsMap
}

// Methods
async function handleVideoRating({ videoId, liked }) {
  const video = videos.value.find(v => v.id === videoId)
  if (!video) return

  await store.dispatch('aiRecommendations/saveRating', {
    videoId,
    liked,
    confidence: video.confidence,
    reasons: video.reasons
  })

  // Update model stats after rating
  await store.dispatch('aiRecommendations/updateModelStats')

  if (ratingsCount.value >= 10) {
    showTrainingBanner.value = false
  }
}

async function refreshRecommendations() {
  const candidateVideos = getCandidateVideos()
  const subscriptions = getSubscriptions()

  await store.dispatch('aiRecommendations/generateRecommendations', {
    candidateVideos,
    subscriptions,
    options: {
      limit: 50,
      minConfidence: 0.3
    }
  })
}

function goToTrending() {
  router.push('/trending')
}

onMounted(async () => {
  // Wait for subscription cache to be ready
  if (!store.getters.getSubscriptionCacheReady) {
    await store.dispatch('grabAllSubscriptions')
  }

  // Generate initial recommendations with candidate videos
  const candidateVideos = getCandidateVideos()
  const subscriptions = getSubscriptions()

  await store.dispatch('aiRecommendations/generateRecommendations', {
    candidateVideos,
    subscriptions,
    options: {
      limit: 50,
      minConfidence: 0.3
    }
  })

  // Update model stats
  await store.dispatch('aiRecommendations/updateModelStats')

  if (ratingsCount.value >= 10) {
    showTrainingBanner.value = false
  }
})
</script>

<style scoped src="./AIRecommended.css" />
