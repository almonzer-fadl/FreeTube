/**
 * RecommendationEngine - Generates personalized video recommendations
 *
 * Uses a hybrid approach:
 * - Content-based filtering (similar videos to ones you liked)
 * - Collaborative patterns (channel preferences, watch patterns)
 * - Trending detection (view velocity)
 * - Recency boost (newer content)
 */

import FeatureExtractor from './FeatureExtractor.js'
import WatchTimeAnalyzer from '../analyzers/WatchTimeAnalyzer.js'

export class RecommendationEngine {
  constructor() {
    this.featureExtractor = FeatureExtractor
    this.watchTimeAnalyzer = WatchTimeAnalyzer
    this.minTrainingData = 5  // Minimum videos needed for personalized recommendations
  }

  /**
   * Generate recommendations based on user history
   * @param {Array} historyEntries - User's watch history
   * @param {Array} candidateVideos - Pool of videos to recommend from
   * @param {object} subscriptions - User's subscribed channels
   * @param {object} options - Recommendation options
   * @returns {Array} Recommended videos with confidence scores and reasons
   */
  async generateRecommendations(historyEntries, candidateVideos, subscriptions = {}, options = {}) {
    const {
      limit = 20,
      minConfidence = 0.3,
      boostSubscribed = 1.2,
      boostTrending = 1.1,
      boostRecent = 1.15
    } = options

    // Analyze user's watch history
    const trainingData = this.watchTimeAnalyzer.getTrainingData(historyEntries)

    if (trainingData.length < this.minTrainingData) {
      // Not enough data for personalized recommendations
      // Return trending/popular videos
      return this.getFallbackRecommendations(candidateVideos, subscriptions, limit)
    }

    // Get user preferences
    const userProfile = this.buildUserProfile(trainingData)

    // Score each candidate video
    const scoredVideos = candidateVideos.map(video => {
      const score = this.scoreVideo(video, userProfile, subscriptions)
      const reasons = this.generateReasons(video, userProfile, subscriptions, score)

      let finalScore = score.total

      // Apply boosts
      if (score.isSubscribed) finalScore *= boostSubscribed
      if (score.isTrending) finalScore *= boostTrending
      if (score.isRecent) finalScore *= boostRecent

      return {
        ...video,
        confidence: Math.min(100, Math.round(finalScore * 100)),
        confidenceRaw: finalScore,
        reasons,
        scoreBreakdown: score
      }
    })

    // Filter and sort
    return scoredVideos
      .filter(v => v.confidenceRaw >= minConfidence)
      .sort((a, b) => b.confidenceRaw - a.confidenceRaw)
      .slice(0, limit)
  }

  /**
   * Build user profile from training data
   */
  buildUserProfile(trainingData) {
    const likedVideos = trainingData.filter(v => v.liked)
    const dislikedVideos = trainingData.filter(v => !v.liked)

    // Extract features from liked videos
    const likedFeatures = likedVideos.map(v =>
      this.featureExtractor.extractFeatures(v)
    )

    // Calculate average feature values for liked content
    const avgFeatures = this.averageFeatures(likedFeatures)

    // Preferred channels
    const channelPreferences = this.calculateChannelPreferences(likedVideos)

    // Content preferences
    const contentPreferences = this.calculateContentPreferences(likedFeatures)

    // Watch patterns
    const avgWatchPercentage = likedVideos.reduce((sum, v) =>
      sum + v.watchPercentage, 0) / likedVideos.length

    return {
      avgFeatures,
      likedVideos,
      dislikedVideos,
      channelPreferences,
      contentPreferences,
      avgWatchPercentage,
      totalWatched: trainingData.length,
      likeRatio: likedVideos.length / trainingData.length
    }
  }

  /**
   * Calculate average features
   */
  averageFeatures(featuresArray) {
    if (featuresArray.length === 0) return {}

    const keys = Object.keys(featuresArray[0])
    const avg = {}

    keys.forEach(key => {
      if (typeof featuresArray[0][key] === 'number') {
        avg[key] = featuresArray.reduce((sum, f) => sum + f[key], 0) / featuresArray.length
      }
    })

    return avg
  }

  /**
   * Calculate channel preferences
   */
  calculateChannelPreferences(likedVideos) {
    const channelScores = {}

    likedVideos.forEach(video => {
      const channelId = video.authorId || video.author
      if (!channelId) return

      if (!channelScores[channelId]) {
        channelScores[channelId] = {
          name: video.author,
          count: 0,
          avgWatchPercentage: 0,
          totalWatchPercentage: 0
        }
      }

      channelScores[channelId].count++
      channelScores[channelId].totalWatchPercentage += video.watchPercentage
    })

    // Calculate averages
    Object.values(channelScores).forEach(channel => {
      channel.avgWatchPercentage = channel.totalWatchPercentage / channel.count
    })

    return channelScores
  }

  /**
   * Calculate content preferences (categories)
   */
  calculateContentPreferences(featuresArray) {
    const categories = ['isTutorial', 'isTechnical', 'isReview', 'isEntertainment',
      'isProject', 'isAdvanced', 'hasTimeConstraint', 'isNews']

    const preferences = {}
    categories.forEach(category => {
      const count = featuresArray.filter(f => f[category] === 1).length
      preferences[category] = count / featuresArray.length
    })

    return preferences
  }

  /**
   * Score a candidate video against user profile
   */
  scoreVideo(video, userProfile, subscriptions) {
    const videoFeatures = this.featureExtractor.extractFeatures(video)

    // Content similarity (0-1)
    const contentSimilarity = this.calculateContentSimilarity(videoFeatures, userProfile.avgFeatures)

    // Channel match (0-1)
    const channelMatch = this.calculateChannelMatch(video, userProfile.channelPreferences, subscriptions)

    // Category match (0-1)
    const categoryMatch = this.calculateCategoryMatch(videoFeatures, userProfile.contentPreferences)

    // Trending score (0-1)
    const trendingScore = this.calculateTrendingScore(video)

    // Recency score (0-1)
    const recencyScore = videoFeatures.recencyScore

    // Popularity score (0-1)
    const popularityScore = this.calculatePopularityScore(video)

    // Combine scores with weights
    const weights = {
      content: 0.30,
      channel: 0.25,
      category: 0.20,
      trending: 0.10,
      recency: 0.10,
      popularity: 0.05
    }

    const total =
      contentSimilarity * weights.content +
      channelMatch * weights.channel +
      categoryMatch * weights.category +
      trendingScore * weights.trending +
      recencyScore * weights.recency +
      popularityScore * weights.popularity

    return {
      total,
      contentSimilarity,
      channelMatch,
      categoryMatch,
      trendingScore,
      recencyScore,
      popularityScore,
      isSubscribed: channelMatch > 0.8,
      isTrending: trendingScore > 0.7,
      isRecent: recencyScore > 0.7
    }
  }

  /**
   * Calculate content similarity using cosine similarity
   */
  calculateContentSimilarity(videoFeatures, avgFeatures) {
    // Compare numeric features
    const features = ['titleLength', 'descriptionLength', 'lengthSeconds',
      'titleSentiment', 'lengthCategory']

    let similarity = 0
    let count = 0

    features.forEach(feature => {
      if (videoFeatures[feature] !== undefined && avgFeatures[feature] !== undefined) {
        // Inverse distance normalized
        const diff = Math.abs(videoFeatures[feature] - avgFeatures[feature])
        const maxDiff = Math.max(videoFeatures[feature], avgFeatures[feature], 1)
        similarity += (1 - (diff / maxDiff))
        count++
      }
    })

    return count > 0 ? similarity / count : 0.5
  }

  /**
   * Calculate channel match score
   */
  calculateChannelMatch(video, channelPreferences, subscriptions) {
    const channelId = video.authorId || video.author
    if (!channelId) return 0

    // Check if subscribed
    const isSubscribed = subscriptions[channelId] !== undefined
    if (isSubscribed) return 1.0

    // Check if in preferred channels
    if (channelPreferences[channelId]) {
      const pref = channelPreferences[channelId]
      // Score based on how much you watch from this channel
      return 0.7 + (pref.avgWatchPercentage * 0.3)
    }

    return 0.3  // Unknown channel, neutral score
  }

  /**
   * Calculate category match score
   */
  calculateCategoryMatch(videoFeatures, contentPreferences) {
    const categories = Object.keys(contentPreferences)
    let matchScore = 0
    let totalWeight = 0

    categories.forEach(category => {
      const userPreference = contentPreferences[category]
      const videoHasCategory = videoFeatures[category] === 1

      if (videoHasCategory) {
        matchScore += userPreference
        totalWeight += 1
      }
    })

    return totalWeight > 0 ? matchScore / totalWeight : 0.5
  }

  /**
   * Calculate trending score (view velocity)
   */
  calculateTrendingScore(video) {
    const viewsPerDay = video.viewsPerDay ||
      this.featureExtractor.calculateViewsPerDay(video.viewCount, video.published)

    // Logarithmic scale: 1K views/day = 0.5, 10K = 0.7, 100K+ = 1.0
    if (viewsPerDay > 100000) return 1.0
    if (viewsPerDay > 10000) return 0.85
    if (viewsPerDay > 1000) return 0.65
    if (viewsPerDay > 100) return 0.45
    return 0.3
  }

  /**
   * Calculate popularity score
   */
  calculatePopularityScore(video) {
    const views = video.viewCount || 0

    // Logarithmic scale
    if (views > 10000000) return 1.0
    if (views > 1000000) return 0.85
    if (views > 100000) return 0.65
    if (views > 10000) return 0.45
    return 0.3
  }

  /**
   * Generate human-readable reasons for recommendation
   */
  generateReasons(video, userProfile, subscriptions, score) {
    const reasons = []
    const channelId = video.authorId || video.author

    // Similarity to liked videos
    if (score.contentSimilarity > 0.75) {
      const percentage = Math.round(score.contentSimilarity * 100)
      reasons.push(`${percentage}% similar to videos you watched`)
    }

    // Subscribed channel
    if (subscriptions[channelId]) {
      reasons.push("From channel you're subscribed to")
    } else if (userProfile.channelPreferences[channelId]) {
      reasons.push(`You've watched ${userProfile.channelPreferences[channelId].count} videos from this channel`)
    }

    // Trending
    if (score.isTrending) {
      const viewsPerDay = Math.round(video.viewsPerDay || 0)
      reasons.push(`Trending (${this.formatNumber(viewsPerDay)} views/day)`)
    }

    // Recent
    if (score.isRecent) {
      const ageInDays = this.featureExtractor.calculateAgeInDays(video.published)
      reasons.push(`Recently published (${ageInDays} days ago)`)
    }

    // Popular
    if (score.popularityScore > 0.7) {
      reasons.push(`Popular video (${this.formatNumber(video.viewCount)} views)`)
    }

    // Category match
    const videoFeatures = this.featureExtractor.extractFeatures(video)
    const categories = ['isTutorial', 'isTechnical', 'isProject', 'isAdvanced']
    const matchedCategories = categories.filter(cat =>
      videoFeatures[cat] === 1 && userProfile.contentPreferences[cat] > 0.3
    )
    if (matchedCategories.length > 0) {
      const catNames = matchedCategories.map(c => c.replace('is', '').toLowerCase())
      reasons.push(`Matches your interest in ${catNames.join(', ')} content`)
    }

    // High engagement
    if (score.categoryMatch > 0.8) {
      reasons.push('Similar to highly engaging content you watch')
    }

    return reasons.slice(0, 6)  // Max 6 reasons
  }

  /**
   * Get fallback recommendations (not enough training data)
   */
  getFallbackRecommendations(candidateVideos, subscriptions, limit) {
    const subscribedChannels = Object.keys(subscriptions)

    return candidateVideos
      .map(video => {
        const channelId = video.authorId || video.author
        const isSubscribed = subscribedChannels.includes(channelId)
        const features = this.featureExtractor.extractFeatures(video)
        const trendingScore = this.calculateTrendingScore(video)

        let score = 0.5  // Base score
        if (isSubscribed) score += 0.3
        score += trendingScore * 0.2
        score += features.recencyScore * 0.1

        return {
          ...video,
          confidence: Math.round(score * 100),
          confidenceRaw: score,
          reasons: isSubscribed
            ? ["From channel you're subscribed to", 'Start rating videos to get better recommendations']
            : ['Popular content', 'Start rating videos to get better recommendations']
        }
      })
      .sort((a, b) => b.confidenceRaw - a.confidenceRaw)
      .slice(0, limit)
  }

  /**
   * Format large numbers
   */
  formatNumber(num) {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
    return num.toString()
  }
}

export default new RecommendationEngine()
