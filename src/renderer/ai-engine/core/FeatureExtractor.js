/**
 * FeatureExtractor - Extracts meaningful features from video data for ML
 */

export class FeatureExtractor {
  constructor() {
    // Keyword categories for content analysis
    this.keywords = {
      tutorial: ['tutorial', 'learn', 'course', 'guide', 'how to', 'basics', 'introduction', 'getting started', 'beginner'],
      technical: ['programming', 'coding', 'development', 'software', 'web', 'app', 'algorithm', 'data', 'api', 'framework'],
      review: ['review', 'unboxing', 'first impressions', 'worth it', 'comparison', 'vs', 'tested'],
      entertainment: ['funny', 'comedy', 'vlog', 'challenge', 'reaction', 'prank', 'music', 'gaming'],
      timeConstrained: ['24 hours', '1 day', '1 hour', 'minutes', 'seconds', 'crash course', 'quick', 'fast'],
      advanced: ['advanced', 'expert', 'pro', 'master', 'deep dive', 'in-depth', 'complete guide'],
      project: ['project', 'build', 'create', 'make', 'diy', 'from scratch'],
      news: ['news', 'update', 'announcement', 'breaking', 'latest', 'new', 'release']
    }

    // Sentiment words
    this.sentimentWords = {
      positive: ['amazing', 'best', 'awesome', 'great', 'perfect', 'love', 'incredible', 'excellent', 'fantastic', 'outstanding'],
      negative: ['worst', 'bad', 'terrible', 'awful', 'horrible', 'disappointing', 'poor', 'useless', 'broken', 'fail']
    }
  }

  /**
   * Extract all features from a video
   * @param {object} video - Video data from history
   * @returns {object} Feature vector
   */
  extractFeatures(video) {
    const title = (video.title || '').toLowerCase()
    const description = (video.description || '').toLowerCase()
    const author = (video.author || '').toLowerCase()

    return {
      // Basic metrics
      titleLength: title.length,
      descriptionLength: description.length,
      viewCount: video.viewCount || 0,
      lengthSeconds: video.lengthSeconds || 0,

      // Engagement metrics (if available)
      viewsPerDay: this.calculateViewsPerDay(video.viewCount, video.published),

      // Content category features (0 or 1)
      isTutorial: this.hasKeywords(title, description, this.keywords.tutorial) ? 1 : 0,
      isTechnical: this.hasKeywords(title, description, this.keywords.technical) ? 1 : 0,
      isReview: this.hasKeywords(title, description, this.keywords.review) ? 1 : 0,
      isEntertainment: this.hasKeywords(title, description, this.keywords.entertainment) ? 1 : 0,
      hasTimeConstraint: this.hasKeywords(title, description, this.keywords.timeConstrained) ? 1 : 0,
      isAdvanced: this.hasKeywords(title, description, this.keywords.advanced) ? 1 : 0,
      isProject: this.hasKeywords(title, description, this.keywords.project) ? 1 : 0,
      isNews: this.hasKeywords(title, description, this.keywords.news) ? 1 : 0,

      // Sentiment analysis
      titleSentiment: this.analyzeSentiment(title),

      // Video length category (normalized)
      lengthCategory: this.categorizeLengthSeconds(video.lengthSeconds),

      // Title characteristics
      hasQuestionMark: title.includes('?') ? 1 : 0,
      hasExclamation: title.includes('!') ? 1 : 0,
      hasNumbers: /\d/.test(title) ? 1 : 0,
      isAllCaps: title === title.toUpperCase() && title.length > 5 ? 1 : 0,

      // Channel characteristics
      authorName: author,
      authorId: video.authorId || '',

      // Temporal features
      publishedTimestamp: video.published || 0,
      ageInDays: this.calculateAgeInDays(video.published),

      // Recency score (newer = higher)
      recencyScore: this.calculateRecencyScore(video.published),
    }
  }

  /**
   * Check if text contains keywords from a list
   */
  hasKeywords(title, description, keywords) {
    const text = `${title} ${description}`
    return keywords.some(keyword => text.includes(keyword))
  }

  /**
   * Analyze sentiment of text (-1 to 1)
   */
  analyzeSentiment(text) {
    let score = 0
    this.sentimentWords.positive.forEach(word => {
      if (text.includes(word)) score += 1
    })
    this.sentimentWords.negative.forEach(word => {
      if (text.includes(word)) score -= 1
    })
    return score
  }

  /**
   * Categorize video length (0-1 scale)
   * Short: 0-5 min => 0.2
   * Medium: 5-15 min => 0.5
   * Long: 15-30 min => 0.7
   * Very Long: 30+ min => 1.0
   */
  categorizeLengthSeconds(lengthSeconds) {
    if (!lengthSeconds) return 0.5
    const minutes = lengthSeconds / 60
    if (minutes < 5) return 0.2
    if (minutes < 15) return 0.5
    if (minutes < 30) return 0.7
    return 1.0
  }

  /**
   * Calculate age in days
   */
  calculateAgeInDays(publishedTimestamp) {
    if (!publishedTimestamp) return 999999
    const now = Date.now()
    const ageMs = now - publishedTimestamp
    return Math.floor(ageMs / (1000 * 60 * 60 * 24))
  }

  /**
   * Calculate recency score (0-1, newer = higher)
   */
  calculateRecencyScore(publishedTimestamp) {
    const ageInDays = this.calculateAgeInDays(publishedTimestamp)
    // Exponential decay: newer videos get higher scores
    // 1 day old = 0.95, 7 days = 0.75, 30 days = 0.40, 90 days = 0.15
    return Math.max(0, 1 - (ageInDays / 90))
  }

  /**
   * Calculate views per day (trending indicator)
   */
  calculateViewsPerDay(viewCount, publishedTimestamp) {
    if (!viewCount || !publishedTimestamp) return 0
    const ageInDays = Math.max(1, this.calculateAgeInDays(publishedTimestamp))
    return viewCount / ageInDays
  }

  /**
   * Extract features for ML model (numeric array)
   * @returns {Array<number>} Feature vector
   */
  extractFeatureVector(video) {
    const features = this.extractFeatures(video)

    // Return numeric features only, normalized
    return [
      this.normalize(features.titleLength, 0, 200),
      this.normalize(features.descriptionLength, 0, 5000),
      this.normalize(Math.log10(features.viewCount + 1), 0, 10),
      this.normalize(features.lengthSeconds, 0, 3600),
      this.normalize(Math.log10(features.viewsPerDay + 1), 0, 6),
      features.isTutorial,
      features.isTechnical,
      features.isReview,
      features.isEntertainment,
      features.hasTimeConstraint,
      features.isAdvanced,
      features.isProject,
      features.isNews,
      this.normalize(features.titleSentiment, -3, 3),
      features.lengthCategory,
      features.hasQuestionMark,
      features.hasExclamation,
      features.hasNumbers,
      features.isAllCaps,
      features.recencyScore,
    ]
  }

  /**
   * Normalize value to 0-1 range
   */
  normalize(value, min, max) {
    if (max === min) return 0.5
    return Math.max(0, Math.min(1, (value - min) / (max - min)))
  }

  /**
   * Calculate similarity between two videos (0-1)
   */
  calculateSimilarity(video1Features, video2Features) {
    const vec1 = this.extractFeatureVector(video1Features)
    const vec2 = this.extractFeatureVector(video2Features)

    // Cosine similarity
    let dotProduct = 0
    let magnitude1 = 0
    let magnitude2 = 0

    for (let i = 0; i < vec1.length; i++) {
      dotProduct += vec1[i] * vec2[i]
      magnitude1 += vec1[i] * vec1[i]
      magnitude2 += vec2[i] * vec2[i]
    }

    magnitude1 = Math.sqrt(magnitude1)
    magnitude2 = Math.sqrt(magnitude2)

    if (magnitude1 === 0 || magnitude2 === 0) return 0

    return dotProduct / (magnitude1 * magnitude2)
  }
}

export default new FeatureExtractor()
