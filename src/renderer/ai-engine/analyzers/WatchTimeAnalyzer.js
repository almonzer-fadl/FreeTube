/**
 * WatchTimeAnalyzer - Analyzes watch time to determine implicit user preferences
 *
 * The percentage of a video watched is a strong signal of user interest:
 * - High watch percentage = User liked the video
 * - Low watch percentage = User didn't like the video
 */

export class WatchTimeAnalyzer {
  constructor() {
    // Watch percentage thresholds
    this.thresholds = {
      strongLike: 0.75,      // 75%+ watched
      like: 0.50,            // 50-75% watched
      neutral: 0.25,         // 25-50% watched
      dislike: 0.10,         // 10-25% watched
      strongDislike: 0       // 0-10% watched
    }

    // Weights for combining implicit and explicit ratings
    this.weights = {
      watchTime: 0.4,        // 40% weight for watch time
      explicit: 0.6          // 60% weight for thumbs up/down
    }
  }

  /**
   * Calculate watch percentage
   * @param {number} watchProgress - Seconds watched
   * @param {number} lengthSeconds - Total video length
   * @returns {number} Percentage watched (0-1)
   */
  calculateWatchPercentage(watchProgress, lengthSeconds) {
    if (!lengthSeconds || lengthSeconds === 0) return 0
    return Math.min(1, Math.max(0, watchProgress / lengthSeconds))
  }

  /**
   * Convert watch percentage to implicit rating score
   * @param {number} watchPercentage - 0-1
   * @returns {number} Rating score (-1 to 1)
   */
  watchPercentageToRating(watchPercentage) {
    if (watchPercentage >= this.thresholds.strongLike) {
      // 75-100% watched: Strong like (0.75 to 1.0)
      return 0.75 + (watchPercentage - 0.75) * 1.0
    } else if (watchPercentage >= this.thresholds.like) {
      // 50-75% watched: Like (0.25 to 0.75)
      return 0.25 + (watchPercentage - 0.50) * 2.0
    } else if (watchPercentage >= this.thresholds.neutral) {
      // 25-50% watched: Neutral (-0.25 to 0.25)
      return -0.25 + (watchPercentage - 0.25) * 2.0
    } else if (watchPercentage >= this.thresholds.dislike) {
      // 10-25% watched: Dislike (-0.75 to -0.25)
      return -0.75 + (watchPercentage - 0.10) * 3.33
    } else {
      // 0-10% watched: Strong dislike (-1.0 to -0.75)
      return -1.0 + (watchPercentage * 2.5)
    }
  }

  /**
   * Analyze watch time for a single video
   * @param {object} historyEntry - History entry with watchProgress and lengthSeconds
   * @returns {object} Analysis result
   */
  analyzeVideo(historyEntry) {
    const { watchProgress, lengthSeconds } = historyEntry
    const watchPercentage = this.calculateWatchPercentage(watchProgress, lengthSeconds)
    const implicitRating = this.watchPercentageToRating(watchPercentage)

    return {
      watchProgress,
      lengthSeconds,
      watchPercentage,
      implicitRating,
      category: this.categorizeWatchTime(watchPercentage),
      confidence: this.calculateConfidence(watchPercentage, lengthSeconds)
    }
  }

  /**
   * Categorize watch time into human-readable categories
   */
  categorizeWatchTime(watchPercentage) {
    if (watchPercentage >= this.thresholds.strongLike) return 'strong_like'
    if (watchPercentage >= this.thresholds.like) return 'like'
    if (watchPercentage >= this.thresholds.neutral) return 'neutral'
    if (watchPercentage >= this.thresholds.dislike) return 'dislike'
    return 'strong_dislike'
  }

  /**
   * Calculate confidence in the implicit rating
   * Longer videos watched more fully = higher confidence
   */
  calculateConfidence(watchPercentage, lengthSeconds) {
    // Base confidence from watch percentage
    let confidence = watchPercentage

    // Boost confidence for longer videos (more commitment)
    const lengthMinutes = (lengthSeconds || 0) / 60
    if (lengthMinutes > 30) {
      confidence *= 1.3
    } else if (lengthMinutes > 15) {
      confidence *= 1.2
    } else if (lengthMinutes > 5) {
      confidence *= 1.1
    }

    return Math.min(1, confidence)
  }

  /**
   * Combine implicit (watch time) and explicit (thumbs) ratings
   * @param {number} implicitRating - From watch time (-1 to 1)
   * @param {boolean|null} explicitRating - true = like, false = dislike, null = no rating
   * @returns {number} Combined rating (-1 to 1)
   */
  combineRatings(implicitRating, explicitRating) {
    if (explicitRating === null || explicitRating === undefined) {
      // No explicit rating, use only implicit
      return implicitRating
    }

    // Convert explicit to -1 or 1
    const explicitScore = explicitRating ? 1.0 : -1.0

    // Weighted combination
    return (implicitRating * this.weights.watchTime) +
           (explicitScore * this.weights.explicit)
  }

  /**
   * Analyze all history entries
   * @param {Array} historyEntries - Array of history entries
   * @returns {Array} Analysis results with ratings
   */
  analyzeAllHistory(historyEntries) {
    return historyEntries.map(entry => ({
      ...entry,
      analysis: this.analyzeVideo(entry)
    }))
  }

  /**
   * Get training data from history
   * Filters for videos with meaningful watch time
   * @param {Array} historyEntries - History entries
   * @param {number} minWatchSeconds - Minimum seconds watched to include
   * @returns {Array} Training data with ratings
   */
  getTrainingData(historyEntries, minWatchSeconds = 10) {
    return historyEntries
      .filter(entry => (entry.watchProgress || 0) >= minWatchSeconds)
      .map(entry => {
        const analysis = this.analyzeVideo(entry)
        return {
          videoId: entry.videoId,
          title: entry.title,
          author: entry.author,
          authorId: entry.authorId,
          description: entry.description,
          viewCount: entry.viewCount,
          lengthSeconds: entry.lengthSeconds,
          published: entry.published,
          watchProgress: entry.watchProgress,
          watchPercentage: analysis.watchPercentage,
          implicitRating: analysis.implicitRating,
          liked: analysis.implicitRating > 0,  // For binary classification
          confidence: analysis.confidence,
          category: analysis.category
        }
      })
  }

  /**
   * Calculate user preferences summary
   * @param {Array} trainingData - Training data from getTrainingData
   * @returns {object} User preference summary
   */
  getUserPreferencesSummary(trainingData) {
    if (!trainingData || trainingData.length === 0) {
      return {
        totalVideos: 0,
        avgWatchPercentage: 0,
        likedVideos: 0,
        dislikedVideos: 0,
        preferredChannels: [],
        preferredLength: 'unknown',
        engagementScore: 0
      }
    }

    const totalVideos = trainingData.length
    const avgWatchPercentage = trainingData.reduce((sum, d) => sum + d.watchPercentage, 0) / totalVideos
    const likedVideos = trainingData.filter(d => d.liked).length
    const dislikedVideos = totalVideos - likedVideos

    // Find preferred channels (most watched)
    const channelCounts = {}
    trainingData.forEach(d => {
      if (d.author) {
        channelCounts[d.author] = (channelCounts[d.author] || 0) + 1
      }
    })
    const preferredChannels = Object.entries(channelCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([channel]) => channel)

    // Preferred video length
    const avgLength = trainingData.reduce((sum, d) => sum + (d.lengthSeconds || 0), 0) / totalVideos
    let preferredLength = 'short'
    if (avgLength > 1800) preferredLength = 'very long'
    else if (avgLength > 900) preferredLength = 'long'
    else if (avgLength > 300) preferredLength = 'medium'

    return {
      totalVideos,
      avgWatchPercentage,
      likedVideos,
      dislikedVideos,
      preferredChannels,
      preferredLength,
      engagementScore: avgWatchPercentage
    }
  }
}

export default new WatchTimeAnalyzer()
