<template>
  <div
    class="aiRatingButtons"
    :class="[`size-${size}`, `variant-${variant}`]"
  >
    <button
      class="ratingButton thumbsUp"
      :class="{ active: userRating === 'like' }"
      :title="$t('AI.Train AI - Like this video')"
      :aria-label="$t('AI.Train AI - Like this video')"
      @click="handleThumbsUp"
    >
      <FontAwesomeIcon :icon="['fas', 'thumbs-up']" />
      <span
        v-if="showLabels"
        class="buttonLabel"
      >{{ $t('AI.Like') }}</span>
    </button>

    <button
      class="ratingButton thumbsDown"
      :class="{ active: userRating === 'dislike' }"
      :title="$t('AI.Train AI - Dislike this video')"
      :aria-label="$t('AI.Train AI - Dislike this video')"
      @click="handleThumbsDown"
    >
      <FontAwesomeIcon :icon="['fas', 'thumbs-down']" />
      <span
        v-if="showLabels"
        class="buttonLabel"
      >{{ $t('AI.Dislike') }}</span>
    </button>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useStore } from 'vuex'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { useI18n } from '../../composables/use-i18n-polyfill'
import { showToast } from '../../helpers/utils'

const { t: $t } = useI18n()
const store = useStore()

const props = defineProps({
  videoId: {
    type: String,
    required: true
  },
  size: {
    type: String,
    default: 'small',
    validator: (value) => ['small', 'medium', 'large'].includes(value)
  },
  variant: {
    type: String,
    default: 'inline',
    validator: (value) => ['inline', 'overlay', 'floating'].includes(value)
  },
  showLabels: {
    type: Boolean,
    default: false
  }
})

const userRating = ref(null) // null, 'like', or 'dislike'

// Load existing rating on mount
onMounted(async () => {
  try {
    const ratings = await store.dispatch('aiRecommendations/getRatings')
    const existingRating = ratings.find(r => r.videoId === props.videoId)

    if (existingRating) {
      userRating.value = existingRating.liked ? 'like' : 'dislike'
    }
  } catch (error) {
    console.error('[AIRatingButtons] Error loading rating:', error)
  }
})

async function handleThumbsUp() {
  const newRating = userRating.value === 'like' ? null : 'like'
  userRating.value = newRating

  if (newRating === 'like') {
    await saveRating(true)
    showToast($t('AI.Thanks for training the AI!'))
  }
}

async function handleThumbsDown() {
  const newRating = userRating.value === 'dislike' ? null : 'dislike'
  userRating.value = newRating

  if (newRating === 'dislike') {
    await saveRating(false)
    showToast($t('AI.Thanks for training the AI!'))
  }
}

async function saveRating(liked) {
  try {
    await store.dispatch('aiRecommendations/saveRating', {
      videoId: props.videoId,
      liked,
      confidence: null, // User explicit rating has no confidence score
      reasons: ['User explicit feedback']
    })
  } catch (error) {
    console.error('[AIRatingButtons] Error saving rating:', error)
    showToast($t('AI.Failed to save rating'))
  }
}
</script>

<style scoped src="./AIRatingButtons.css" />
