import AIManager from '../../ai-engine/AIManager'

const state = {
  recommendations: [],
  isLoading: false,
  modelStats: {
    isReady: false,
    totalRatings: 0,
    totalWatchedVideos: 0,
    avgWatchPercentage: 0,
    engagementScore: 0
  },
  lastUpdated: null
}

const getters = {
  getRecommendations: (state) => state.recommendations,
  getIsLoading: (state) => state.isLoading,
  getModelStats: (state) => state.modelStats,
  isModelReady: (state) => state.modelStats.isReady
}

const actions = {
  /**
   * Initialize AI system
   */
  async initializeAI({ commit }) {
    try {
      await AIManager.initialize()
      // console.log('[Store] AI initialized')
    } catch (error) {
      console.error('[Store] AI initialization error:', error)
    }
  },

  /**
   * Generate recommendations
   * @param {object} param0
   * @param {Function} param0.commit - Vuex commit function
   * @param {object} param0.rootGetters - Vuex root getters
   * @param {object} payload - { candidateVideos, subscriptions, options }
   */
  async generateRecommendations({ commit, rootGetters }, payload = {}) {
    commit('setIsLoading', true)

    try {
      // Get user's watch history from the main history store
      const historyEntries = rootGetters.getHistoryCacheSorted || []

      // Get subscriptions
      const subscriptions = payload.subscriptions || {}

      // Get candidate videos (from subscriptions feed, trending, etc.)
      const candidateVideos = payload.candidateVideos || []

      // Generate recommendations
      const recommendations = await AIManager.getRecommendations(
        historyEntries,
        candidateVideos,
        subscriptions,
        payload.options || {}
      )

      commit('setRecommendations', recommendations)
      commit('setLastUpdated', Date.now())

      return recommendations
    } catch (error) {
      console.error('[Store] Generate recommendations error:', error)
      return []
    } finally {
      commit('setIsLoading', false)
    }
  },

  /**
   * Save user rating (thumbs up/down)
   */
  async saveRating({ dispatch }, { videoId, liked, confidence, reasons }) {
    try {
      await AIManager.saveRating(videoId, liked, confidence, reasons)

      // Update model stats after saving
      await dispatch('updateModelStats')

      return true
    } catch (error) {
      console.error('[Store] Save rating error:', error)
      return false
    }
  },

  /**
   * Update model statistics
   */
  async updateModelStats({ commit, rootGetters }) {
    try {
      const historyEntries = rootGetters.getHistoryCacheSorted || []
      const stats = await AIManager.getModelStats(historyEntries)

      commit('setModelStats', stats)

      return stats
    } catch (error) {
      console.error('[Store] Update stats error:', error)
      return null
    }
  },

  /**
   * Get all user ratings
   */
  async getRatings() {
    try {
      return await AIManager.getRatings()
    } catch (error) {
      console.error('[Store] Get ratings error:', error)
      return []
    }
  },

  /**
   * Clear all training data
   */
  async clearTrainingData({ commit }) {
    try {
      await AIManager.clearTrainingData()

      // Reset state
      commit('setRecommendations', [])
      commit('setModelStats', {
        isReady: false,
        totalRatings: 0,
        totalWatchedVideos: 0,
        avgWatchPercentage: 0,
        engagementScore: 0
      })

      return true
    } catch (error) {
      console.error('[Store] Clear training data error:', error)
      return false
    }
  },

  /**
   * Export training data
   */
  async exportTrainingData() {
    try {
      return await AIManager.exportTrainingData()
    } catch (error) {
      console.error('[Store] Export error:', error)
      return null
    }
  },

  /**
   * Import training data
   */
  async importTrainingData({ dispatch }, data) {
    try {
      await AIManager.importTrainingData(data)

      // Update stats
      await dispatch('updateModelStats')

      return true
    } catch (error) {
      console.error('[Store] Import error:', error)
      return false
    }
  }
}

const mutations = {
  setRecommendations(state, recommendations) {
    state.recommendations = recommendations
  },

  setIsLoading(state, isLoading) {
    state.isLoading = isLoading
  },

  setModelStats(state, stats) {
    state.modelStats = stats
  },

  setLastUpdated(state, timestamp) {
    state.lastUpdated = timestamp
  }
}

export default {
  namespaced: true,
  state,
  getters,
  actions,
  mutations
}
