/**
 * AIManager - Main interface for AI recommendation system
 * Integrates with FreeTube's datastore and provides recommendations
 */

import { DBAITrainingHandlers } from '../../datastores/handlers/index'
import RecommendationEngine from './core/RecommendationEngine.js'
import WatchTimeAnalyzer from './analyzers/WatchTimeAnalyzer.js'
import FeatureExtractor from './core/FeatureExtractor.js'

export class AIManager {
  constructor() {
    this.engine = RecommendationEngine
    this.analyzer = WatchTimeAnalyzer
    this.featureExtractor = FeatureExtractor
    this.isInitialized = false
    this.modelMetadata = null
  }

  /**
   * Initialize the AI system
   * Load model metadata and training data
   */
  async initialize() {
    try {
      this.modelMetadata = await DBAITrainingHandlers.findModelMetadata()
      this.isInitialized = true
      // console.log('[AI] Initialized', this.modelMetadata)
      return true
    } catch (error) {
      console.error('[AI] Initialization error:', error)
      this.isInitialized = true  // Continue with defaults
      return false
    }
  }

  /**
   * Get personalized recommendations
   * @param {Array} historyEntries - User's watch history from FreeTube
   * @param {Array} candidateVideos - Videos to recommend from (subscriptions feed, trending, etc.)
   * @param {object} subscriptions - User's subscribed channels {channelId: {...}}
   * @param {object} options - Recommendation options
   * @returns {Promise<Array>} Recommended videos with confidence and reasons
   */
  async getRecommendations(historyEntries, candidateVideos, subscriptions = {}, options = {}) {
    if (!this.isInitialized) {
      await this.initialize()
    }

    try {
      const recommendations = await this.engine.generateRecommendations(
        historyEntries,
        candidateVideos,
        subscriptions,
        options
      )

      // console.log(`[AI] Generated ${recommendations.length} recommendations`)
      return recommendations
    } catch (error) {
      console.error('[AI] Recommendation error:', error)
      return []
    }
  }

  /**
   * Save user rating (thumbs up/down)
   * @param {string} videoId
   * @param {boolean} liked
   * @param {number} confidence - AI's confidence in the recommendation
   * @param {Array<string>} reasons - Why it was recommended
   */
  async saveRating(videoId, liked, confidence = null, reasons = []) {
    try {
      await DBAITrainingHandlers.saveRating(videoId, liked, confidence, reasons)
      // console.log(`[AI] Saved rating: ${videoId} = ${liked ? 'liked' : 'disliked'}`)

      // Check if we should retrain
      const ratingCount = await this.getRatingCount()
      if (ratingCount >= 10 && ratingCount % 5 === 0) {
        // Retrain every 5 ratings after minimum
        await this.updateModelMetadata({
          totalRatings: ratingCount,
          lastUpdated: Date.now()
        })
      }

      return true
    } catch (error) {
      console.error('[AI] Save rating error:', error)
      return false
    }
  }

  /**
   * Get all user ratings
   */
  async getRatings() {
    try {
      return await DBAITrainingHandlers.findAllRatings()
    } catch (error) {
      console.error('[AI] Get ratings error:', error)
      return []
    }
  }

  /**
   * Get count of user ratings
   */
  async getRatingCount() {
    try {
      return await DBAITrainingHandlers.countRatings()
    } catch (error) {
      console.error('[AI] Count ratings error:', error)
      return 0
    }
  }

  /**
   * Analyze watch history to get implicit preferences
   * @param {Array} historyEntries
   * @returns {object} User preference summary
   */
  analyzeWatchHistory(historyEntries) {
    const trainingData = this.analyzer.getTrainingData(historyEntries)
    return this.analyzer.getUserPreferencesSummary(trainingData)
  }

  /**
   * Get model statistics
   * @param {Array} historyEntries
   */
  async getModelStats(historyEntries) {
    const ratingCount = await this.getRatingCount()
    const trainingData = this.analyzer.getTrainingData(historyEntries || [])
    const preferences = this.analyzer.getUserPreferencesSummary(trainingData)

    return {
      isReady: ratingCount >= 5,
      totalRatings: ratingCount,
      totalWatchedVideos: trainingData.length,
      avgWatchPercentage: Math.round(preferences.avgWatchPercentage * 100),
      likedVideos: preferences.likedVideos,
      dislikedVideos: preferences.dislikedVideos,
      preferredChannels: preferences.preferredChannels,
      engagementScore: Math.round(preferences.engagementScore * 100),
      lastTrained: this.modelMetadata?.lastTrained || null
    }
  }

  /**
   * Update model metadata
   */
  async updateModelMetadata(metadata) {
    try {
      await DBAITrainingHandlers.saveModelMetadata(metadata)
      this.modelMetadata = metadata
      return true
    } catch (error) {
      console.error('[AI] Update metadata error:', error)
      return false
    }
  }

  /**
   * Clear all training data
   */
  async clearTrainingData() {
    try {
      await DBAITrainingHandlers.deleteAll()
      this.modelMetadata = null
      // console.log('[AI] Cleared all training data')
      return true
    } catch (error) {
      console.error('[AI] Clear data error:', error)
      return false
    }
  }

  /**
   * Export training data for backup
   */
  async exportTrainingData() {
    try {
      const ratings = await this.getRatings()
      const metadata = this.modelMetadata

      return {
        version: '1.0.0',
        exported: Date.now(),
        ratings,
        metadata
      }
    } catch (error) {
      console.error('[AI] Export error:', error)
      return null
    }
  }

  /**
   * Import training data from backup
   */
  async importTrainingData(data) {
    try {
      // Clear existing data
      await this.clearTrainingData()

      // Import ratings
      for (const rating of data.ratings) {
        await DBAITrainingHandlers.saveRating(
          rating.videoId,
          rating.liked,
          rating.confidence,
          rating.reasons
        )
      }

      // Import metadata
      if (data.metadata) {
        await this.updateModelMetadata(data.metadata)
      }

      // console.log('[AI] Imported training data:', data.ratings.length, 'ratings')
      return true
    } catch (error) {
      console.error('[AI] Import error:', error)
      return false
    }
  }
}

// Export singleton instance
export default new AIManager()
