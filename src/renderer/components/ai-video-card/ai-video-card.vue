<template>
  <div class="ai-video-card glass-card animate-slide-in">
    <!-- Video Thumbnail -->
    <div class="thumbnail-container">
      <router-link
        :to="`/watch/${video.id}`"
        class="thumbnail-link"
      >
        <img
          :src="video.thumbnail"
          :alt="video.title"
          class="thumbnail-image"
        >
      </router-link>

      <!-- Duration Badge -->
      <div class="duration-badge glass-badge">
        {{ video.duration || '12:34' }}
      </div>

      <!-- Confidence Badge -->
      <div
        class="confidence-badge glass-badge"
        :class="confidenceClass"
      >
        <FontAwesomeIcon :icon="['fas', 'brain']" />
        {{ video.confidence || 85 }}%
      </div>
    </div>

    <!-- Video Info -->
    <div class="video-info">
      <router-link
        :to="`/watch/${video.id}`"
        class="video-title"
      >
        {{ video.title }}
      </router-link>

      <div class="video-meta">
        <router-link
          :to="`/channel/${video.channelId}`"
          class="channel-name"
        >
          {{ video.channelName }}
        </router-link>
        <div class="video-stats">
          <span>{{ formatViews(video.viewCount) }}</span>
          <span class="dot">•</span>
          <span>{{ formatDate(video.publishedAt) }}</span>
        </div>
      </div>

      <!-- Action Bar -->
      <div class="action-bar">
        <!-- Thumbs Up/Down -->
        <div class="thumbs-buttons">
          <button
            class="thumb-button glass-button"
            :class="{ active: userRating === 'like' }"
            title="I like this recommendation"
            @click="handleThumbsUp"
          >
            <FontAwesomeIcon :icon="['fas', 'thumbs-up']" />
          </button>
          <button
            class="thumb-button glass-button"
            :class="{ active: userRating === 'dislike' }"
            title="I don't like this recommendation"
            @click="handleThumbsDown"
          >
            <FontAwesomeIcon :icon="['fas', 'thumbs-down']" />
          </button>
        </div>

        <!-- Why Recommended Button -->
        <button
          class="why-button glass-button"
          title="Why was this recommended?"
          @click="toggleExplanation"
        >
          <FontAwesomeIcon :icon="['fas', 'question-circle']" />
        </button>
      </div>

      <!-- Explanation Dropdown -->
      <transition name="slide-down">
        <div
          v-if="showExplanation"
          class="explanation-dropdown glass-card"
        >
          <h4 class="explanation-title">
            <FontAwesomeIcon :icon="['fas', 'lightbulb']" />
            Why this video?
          </h4>
          <ul class="explanation-list">
            <li
              v-for="reason in video.reasons"
              :key="reason"
            >
              <FontAwesomeIcon
                :icon="['fas', 'check']"
                class="check-icon"
              />
              {{ reason }}
            </li>
          </ul>
          <div class="confidence-details">
            <div class="confidence-bar-container">
              <div
                class="confidence-bar"
                :style="{ width: `${video.confidence}%` }"
                :class="confidenceClass"
              />
            </div>
            <span class="confidence-text">Match Confidence: {{ video.confidence }}%</span>
          </div>
        </div>
      </transition>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'

const props = defineProps({
  video: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['rate'])

const showExplanation = ref(false)
const userRating = ref(null)

const confidenceClass = computed(() => {
  const confidence = props.video.confidence || 85
  if (confidence >= 80) return 'confidence-high'
  if (confidence >= 60) return 'confidence-medium'
  return 'confidence-low'
})

function toggleExplanation() {
  showExplanation.value = !showExplanation.value
}

function handleThumbsUp() {
  userRating.value = userRating.value === 'like' ? null : 'like'
  emit('rate', { videoId: props.video.id, liked: true })
}

function handleThumbsDown() {
  userRating.value = userRating.value === 'dislike' ? null : 'dislike'
  emit('rate', { videoId: props.video.id, liked: false })
}

function formatViews(count) {
  if (!count) return '0 views'
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M views`
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K views`
  return `${count} views`
}

function formatDate(date) {
  if (!date) return 'Recently'
  const now = new Date()
  const published = new Date(date)
  const diffDays = Math.floor((now - published) / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`
  return `${Math.floor(diffDays / 365)} years ago`
}
</script>

<style scoped src="./ai-video-card.css" />
