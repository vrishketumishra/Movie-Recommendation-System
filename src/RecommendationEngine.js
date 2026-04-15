// RecommendationEngine class - Hybrid recommendation logic
class RecommendationEngine {
  #catalog;
  #requestQueue;
  #interactionStack;
  #getUsers;
  #userModels;
  #analytics;
  #servedItemIds;

  constructor(catalog) {
    this.#catalog = catalog;
    this.#requestQueue = new Queue();
    this.#interactionStack = new Stack();
    this.#getUsers = () => [];
    this.#userModels = new Map();
    this.#analytics = {
      totalRequests: 0,
      totalRecommendationsServed: 0,
      avgScoreServed: 0,
      ratingEvents: 0,
      rollingPredictionError: 0
    };
    this.#servedItemIds = new Set();
  }

  // Inject user source so collaborative filtering can compare users
  setUserSource(getUsersFn) {
    if (typeof getUsersFn === 'function') {
      this.#getUsers = getUsersFn;
    }
  }

  // Request recommendations for a user (processed through queue)
  requestRecommendations(user, count = 10, options = {}) {
    if (!user) {
      throw new Error('User is required');
    }

    this.#requestQueue.enqueue({ user, count, options });
    return this.#processNextRequest();
  }

  #processNextRequest() {
    if (this.#requestQueue.isEmpty()) {
      return { recommendations: [], message: 'No requests in queue' };
    }

    const { user, count, options } = this.#requestQueue.dequeue();
    return this.#generateRecommendations(user, count, options);
  }

  #generateRecommendations(user, count, options = {}) {
    if (this.#catalog.isEmpty()) {
      return {
        recommendations: [],
        message: 'No items available in catalog',
        totalAvailable: 0
      };
    }

    const consumedIds = user.getConsumedItemIds();
    const allItems = this.#catalog.getAllItems();
    const availableItems = allItems.filter(item => !consumedIds.includes(item.getItemId()));
    const minRating = Number(options.minRating ?? 0);
    let filteredItems = availableItems.filter(item => item.getRating() >= minRating);
    if (filteredItems.length === 0) {
      filteredItems = availableItems;
    }

    if (availableItems.length === 0) {
      return {
        recommendations: [],
        message: 'All items have been consumed',
        totalAvailable: 0
      };
    }

    if (user.getPreferences().length === 0 && user.getInteractionHistory().length === 0) {
      this.#analytics.totalRequests += 1;
      const coldStartResponse = this.#handleColdStart(count);
      this.#recordServedStats(coldStartResponse.recommendations || []);
      return coldStartResponse;
    }

    const profile = this.#buildUserProfile(user);
    const neighbors = this.#findNeighbors(user);

    const scoredItems = filteredItems.map(item => {
      const content = this.#computeContentScore(item, profile);
      const collaborative = this.#computeCollaborativeScore(item, neighbors);
      const quality = this.#computeQualityScore(item, options);
      const diversity = this.#computeDiversityScore(item, profile);
      const freshness = this.#computeFreshnessScore(item, options);
      const difficultyFit = this.#computeDifficultyFitScore(item, profile, options);
      const novelty = this.#computeNoveltyScore(item, profile, options);
      const modelWeights = this.#getEffectiveWeights(user.getUserId(), collaborative.confidence > 0.2, options);

      const finalScore =
        (content.score * modelWeights.content) +
        (collaborative.score * modelWeights.collaborative) +
        (quality * modelWeights.quality) +
        (diversity * modelWeights.diversity) +
        (freshness * modelWeights.freshness) +
        (difficultyFit * modelWeights.difficultyFit) +
        (novelty * modelWeights.novelty);

      const reasons = this.#buildReasons(content, collaborative, quality, freshness, difficultyFit, novelty);

      return {
        item,
        score: finalScore,
        breakdown: {
          content: content.score,
          collaborative: collaborative.score,
          quality,
          diversity,
          freshness,
          difficultyFit,
          novelty
        },
        reasons,
        modelWeights
      };
    });

    const sorted = SortUtils.mergeSort(scoredItems, scored => scored.score, true);
    const uniqueRecommendations = this.#removeDuplicates(sorted);
    const topRecommendations = uniqueRecommendations.slice(0, count);

    const response = {
      recommendations: topRecommendations.map(r => ({
        item: r.item,
        score: Math.round(r.score * 100) / 100,
        breakdown: {
          content: Math.round(r.breakdown.content * 10) / 10,
          collaborative: Math.round(r.breakdown.collaborative * 10) / 10,
          quality: Math.round(r.breakdown.quality * 10) / 10,
          diversity: Math.round(r.breakdown.diversity * 10) / 10,
          freshness: Math.round(r.breakdown.freshness * 10) / 10,
          difficultyFit: Math.round(r.breakdown.difficultyFit * 10) / 10,
          novelty: Math.round(r.breakdown.novelty * 10) / 10
        },
        reasons: r.reasons,
        modelWeights: r.modelWeights
      })),
      totalAvailable: filteredItems.length,
      message: null
    };

    this.#recordServedStats(topRecommendations);
    this.#analytics.totalRequests += 1;
    return response;
  }

  #buildUserProfile(user) {
    const preferences = user.getPreferences().map(RecommendationEngine.#normalizeToken);
    const interactions = user.getInteractionHistory();
    const ratings = user.getRatings();

    const tokenWeights = new Map();
    const categoryWeights = new Map();
    const difficultyWeights = new Map();

    preferences.forEach(token => {
      tokenWeights.set(token, (tokenWeights.get(token) || 0) + 2.5);
      categoryWeights.set(token, (categoryWeights.get(token) || 0) + 2.0);
    });

    interactions.forEach(interaction => {
      const item = this.#catalog.getItem(interaction.itemId);
      if (!item) {
        return;
      }

      const rating = ratings.get(interaction.itemId) || 3;
      const interactionWeight = interaction.type === 'rate' ? 1.2 : 0.8;
      const interactionAgeDays = (Date.now() - interaction.timestamp) / (1000 * 60 * 60 * 24);
      const timeDecay = Math.max(0.35, Math.exp(-(interactionAgeDays / 540)));
      const preferenceWeight = interactionWeight * (rating / 3) * timeDecay;

      const categoryToken = RecommendationEngine.#normalizeToken(item.getCategory());
      categoryWeights.set(categoryToken, (categoryWeights.get(categoryToken) || 0) + preferenceWeight);

      item.getTags().forEach(tag => {
        const token = RecommendationEngine.#normalizeToken(tag);
        tokenWeights.set(token, (tokenWeights.get(token) || 0) + preferenceWeight);
      });

      const difficulty = RecommendationEngine.#normalizeToken(item.getDifficultyLevel());
      if (difficulty) {
        difficultyWeights.set(difficulty, (difficultyWeights.get(difficulty) || 0) + preferenceWeight);
      }
    });

    return { preferences, tokenWeights, categoryWeights, difficultyWeights };
  }

  #findNeighbors(targetUser) {
    const allUsers = this.#getUsers() || [];

    const scoredNeighbors = allUsers
      .filter(user => user.getUserId() !== targetUser.getUserId())
      .map(user => ({ user, similarity: this.#userSimilarity(targetUser, user) }))
      .filter(entry => entry.similarity > 0.2);

    return SortUtils.mergeSort(scoredNeighbors, entry => entry.similarity, true).slice(0, 8);
  }

  #userSimilarity(userA, userB) {
    const ratingsA = userA.getRatings();
    const ratingsB = userB.getRatings();

    const overlap = [];
    ratingsA.forEach((ratingA, itemId) => {
      if (ratingsB.has(itemId)) {
        overlap.push(Math.max(0, 1 - (Math.abs(ratingA - ratingsB.get(itemId)) / 4)));
      }
    });

    const ratingAgreement = overlap.length > 0
      ? overlap.reduce((sum, val) => sum + val, 0) / overlap.length
      : 0;

    const preferenceOverlap = RecommendationEngine.calculateSimilarity(
      userA.getPreferences(),
      userB.getPreferences()
    );

    return (ratingAgreement * 0.7) + (preferenceOverlap * 0.3);
  }

  #computeContentScore(item, profile) {
    const category = RecommendationEngine.#normalizeToken(item.getCategory());
    const tags = item.getTags().map(RecommendationEngine.#normalizeToken);

    const categoryMatch = profile.categoryWeights.has(category) ? 1 : 0;

    let tagAffinityTotal = 0;
    tags.forEach(tag => {
      tagAffinityTotal += profile.tokenWeights.get(tag) || 0;
    });
    const tagAffinity = Math.min(1, tagAffinityTotal / 6);

    const profileTokens = Array.from(profile.tokenWeights.keys());
    const similarity = RecommendationEngine.calculateSimilarity(profileTokens, [category, ...tags]);

    return {
      score: ((categoryMatch * 0.45) + (tagAffinity * 0.35) + (similarity * 0.20)) * 100,
      categoryMatch,
      tagAffinity,
      similarity
    };
  }

  #computeCollaborativeScore(item, neighbors) {
    if (neighbors.length === 0) {
      return { score: 0, confidence: 0 };
    }

    let weighted = 0;
    let totalWeight = 0;

    neighbors.forEach(({ user, similarity }) => {
      const neighborRating = user.getRatingForItem(item.getItemId());
      if (neighborRating) {
        weighted += (neighborRating / 5) * similarity;
        totalWeight += similarity;
      }
    });

    if (totalWeight === 0) {
      return { score: 0, confidence: 0 };
    }

    const confidence = Math.min(1, totalWeight / 2.5);
    return {
      score: ((weighted / totalWeight) * confidence) * 100,
      confidence
    };
  }

  #computeQualityScore(item, options = {}) {
    const popularityWeight = Number(options.popularityWeight ?? 0.35);
    const safePopularityWeight = Math.max(0, Math.min(1, popularityWeight));
    const ratingWeight = 1 - safePopularityWeight;
    const bayesianRating = this.#computeBayesianRating(item);
    return ((bayesianRating * ratingWeight) + ((item.getPopularityScore() / 100) * safePopularityWeight)) * 100;
  }

  #computeBayesianRating(item) {
    const stats = this.#catalog.getStatistics();
    const globalMean = Number(stats.averageRating || 7.5) / 10;
    const votesProxy = Number(item.getPopularityScore() || 0);
    const minimumVotes = 80;
    const itemRating = Number(item.getRating() || 0) / 10;

    return ((votesProxy / (votesProxy + minimumVotes)) * itemRating)
      + ((minimumVotes / (votesProxy + minimumVotes)) * globalMean);
  }

  #computeDiversityScore(item, profile) {
    const category = RecommendationEngine.#normalizeToken(item.getCategory());
    const hasCategoryBias = profile.categoryWeights.has(category);
    return hasCategoryBias ? 35 : 70;
  }

  #computeFreshnessScore(item, options = {}) {
    if (typeof item.getReleaseYear !== 'function') {
      return 50;
    }

    const year = Number(item.getReleaseYear());
    if (!year || year <= 0) {
      return 50;
    }

    const currentYear = new Date().getFullYear();
    const age = Math.max(0, currentYear - year);
    const baseFreshness = Math.max(15, 100 - (age * 3));
    const freshnessWeight = Number(options.freshnessWeight ?? 0.2);
    const safeWeight = Math.max(0, Math.min(1, freshnessWeight));
    return (baseFreshness * safeWeight) + (50 * (1 - safeWeight));
  }

  #computeDifficultyFitScore(item, profile, options = {}) {
    const target = RecommendationEngine.#normalizeToken(options.preferredDifficulty || 'any');
    const itemDifficulty = RecommendationEngine.#normalizeToken(item.getDifficultyLevel());

    if (target !== 'any' && itemDifficulty) {
      return target === itemDifficulty ? 100 : 25;
    }

    if (!itemDifficulty) {
      return 50;
    }

    const affinity = profile.difficultyWeights.get(itemDifficulty) || 0;
    return Math.min(100, 35 + (affinity * 18));
  }

  #computeNoveltyScore(item, profile, options = {}) {
    const noveltyWeight = Number(options.noveltyWeight ?? 0.15);
    const safeWeight = Math.max(0, Math.min(1, noveltyWeight));
    const category = RecommendationEngine.#normalizeToken(item.getCategory());
    const hasCategoryBias = profile.categoryWeights.has(category);
    const baseNovelty = hasCategoryBias ? 30 : 80;
    return (baseNovelty * safeWeight) + (50 * (1 - safeWeight));
  }

  #getEffectiveWeights(userId, hasCollaborativeSignal, options = {}) {
    const personalization = Math.max(0, Math.min(1, Number(options.personalizationWeight ?? 0.65)));
    const base = hasCollaborativeSignal
      ? {
          content: 0.31,
          collaborative: 0.24,
          quality: 0.14,
          diversity: 0.06,
          freshness: 0.10,
          difficultyFit: 0.08,
          novelty: 0.07
        }
      : {
          content: 0.45,
          collaborative: 0.02,
          quality: 0.18,
          diversity: 0.10,
          freshness: 0.12,
          difficultyFit: 0.08,
          novelty: 0.05
        };

    const model = this.#getOrCreateUserModel(userId);
    const merged = {};
    Object.keys(base).forEach(key => {
      const personalized = model.weights[key] ?? base[key];
      merged[key] = (base[key] * (1 - personalization)) + (personalized * personalization);
    });

    return RecommendationEngine.#normalizeWeights(merged);
  }

  #getOrCreateUserModel(userId) {
    if (!this.#userModels.has(userId)) {
      this.#userModels.set(userId, {
        learningRate: 0.08,
        weights: {
          content: 0.33,
          collaborative: 0.20,
          quality: 0.17,
          diversity: 0.08,
          freshness: 0.10,
          difficultyFit: 0.07,
          novelty: 0.05
        }
      });
    }
    return this.#userModels.get(userId);
  }

  static #normalizeWeights(weights) {
    const keys = Object.keys(weights);
    const safe = {};
    keys.forEach(key => {
      safe[key] = Math.max(0.01, Number(weights[key] || 0));
    });
    const sum = Object.values(safe).reduce((acc, v) => acc + v, 0);
    const normalized = {};
    keys.forEach(key => {
      normalized[key] = safe[key] / sum;
    });
    return normalized;
  }

  #buildReasons(content, collaborative, quality, freshness, difficultyFit, novelty) {
    const reasons = [];

    if (content.categoryMatch) {
      reasons.push('Matches preferred category');
    }
    if (content.tagAffinity > 0.35) {
      reasons.push('Strong tag match with your profile');
    }
    if (collaborative.confidence > 0.5) {
      reasons.push('Liked by similar users');
    }
    if (quality > 78) {
      reasons.push('High rating and popularity');
    }
    if (freshness > 75) {
      reasons.push('Recent release trend');
    }
    if (difficultyFit > 75) {
      reasons.push('Difficulty level fits your profile');
    }
    if (novelty > 70) {
      reasons.push('Novel discovery candidate');
    }

    if (reasons.length === 0) {
      reasons.push('Balanced pick for exploration');
    }

    return reasons;
  }

  #removeDuplicates(scoredItems) {
    const seen = new Set();
    return scoredItems.filter(({ item }) => {
      if (seen.has(item.getItemId())) {
        return false;
      }
      seen.add(item.getItemId());
      return true;
    });
  }

  #handleColdStart(count) {
    const items = this.#catalog.getAllItems();

    const scored = items.map(item => ({
      item,
      score: (item.getPopularityScore() * 0.6) + (item.getRating() * 10 * 0.4),
      breakdown: {
        content: 0,
        collaborative: 0,
        quality: ((item.getRating() / 10) * 0.65 + (item.getPopularityScore() / 100) * 0.35) * 100,
        diversity: 50,
        freshness: this.#computeFreshnessScore(item),
        difficultyFit: 50,
        novelty: 50
      },
      reasons: ['Popular and highly rated starter pick']
    }));

    const sorted = SortUtils.mergeSort(scored, s => s.score, true);
    const unique = this.#removeDuplicates(sorted);

    return {
      recommendations: unique.slice(0, count).map(r => ({
        item: r.item,
        score: Math.round(r.score * 100) / 100,
        breakdown: {
          content: 0,
          collaborative: 0,
          quality: Math.round(r.breakdown.quality * 10) / 10,
          diversity: 50,
          freshness: Math.round(r.breakdown.freshness * 10) / 10,
          difficultyFit: 50,
          novelty: 50
        },
        reasons: r.reasons
      })),
      message: 'Showing popular items for a new user profile',
      totalAvailable: items.length
    };
  }

  trackInteraction(user, itemId, type = 'view') {
    if (!user || !itemId) {
      throw new Error('User and Item ID are required');
    }

    const interaction = {
      userId: user.getUserId(),
      itemId,
      type,
      timestamp: Date.now()
    };

    this.#interactionStack.push(interaction);
    user.addInteraction(itemId, type);
  }

  registerExplicitRating(user, itemId, rating, options = {}) {
    if (!user || !itemId || !Number.isInteger(rating)) {
      return;
    }

    const item = this.#catalog.getItem(itemId);
    if (!item) {
      return;
    }

    const profile = this.#buildUserProfile(user);
    const neighbors = this.#findNeighbors(user);
    const modelWeights = this.#getEffectiveWeights(user.getUserId(), neighbors.length > 0, options);
    const content = this.#computeContentScore(item, profile).score / 100;
    const collaborative = this.#computeCollaborativeScore(item, neighbors).score / 100;
    const quality = this.#computeQualityScore(item, options) / 100;
    const diversity = this.#computeDiversityScore(item, profile) / 100;
    const freshness = this.#computeFreshnessScore(item, options) / 100;
    const difficultyFit = this.#computeDifficultyFitScore(item, profile, options) / 100;
    const novelty = this.#computeNoveltyScore(item, profile, options) / 100;

    const predicted =
      (content * modelWeights.content) +
      (collaborative * modelWeights.collaborative) +
      (quality * modelWeights.quality) +
      (diversity * modelWeights.diversity) +
      (freshness * modelWeights.freshness) +
      (difficultyFit * modelWeights.difficultyFit) +
      (novelty * modelWeights.novelty);

    const actual = rating / 5;
    const error = actual - predicted;
    const model = this.#getOrCreateUserModel(user.getUserId());

    model.weights.content += model.learningRate * error * (content - 0.5);
    model.weights.collaborative += model.learningRate * error * (collaborative - 0.5);
    model.weights.quality += model.learningRate * error * (quality - 0.5);
    model.weights.diversity += model.learningRate * error * (diversity - 0.5);
    model.weights.freshness += model.learningRate * error * (freshness - 0.5);
    model.weights.difficultyFit += model.learningRate * error * (difficultyFit - 0.5);
    model.weights.novelty += model.learningRate * error * (novelty - 0.5);
    model.weights = RecommendationEngine.#normalizeWeights(model.weights);

    this.#analytics.ratingEvents += 1;
    this.#analytics.rollingPredictionError = (this.#analytics.rollingPredictionError * 0.8) + (Math.abs(error) * 0.2);
  }

  #recordServedStats(topRecommendations) {
    this.#analytics.totalRecommendationsServed += topRecommendations.length;
    if (topRecommendations.length === 0) {
      return;
    }

    topRecommendations.forEach(rec => {
      if (rec.item && typeof rec.item.getItemId === 'function') {
        this.#servedItemIds.add(rec.item.getItemId());
      }
    });

    const avg = topRecommendations.reduce((sum, rec) => sum + rec.score, 0) / topRecommendations.length;
    this.#analytics.avgScoreServed = this.#analytics.avgScoreServed === 0
      ? avg
      : (this.#analytics.avgScoreServed * 0.8) + (avg * 0.2);
  }

  getAnalyticsSnapshot() {
    const personalizedUsers = this.#userModels.size;
    const catalogCount = Math.max(1, this.#catalog.getItemCount());
    return {
      totalRequests: this.#analytics.totalRequests,
      totalRecommendationsServed: this.#analytics.totalRecommendationsServed,
      avgScoreServed: Math.round(this.#analytics.avgScoreServed * 100) / 100,
      ratingEvents: this.#analytics.ratingEvents,
      rollingPredictionError: Math.round(this.#analytics.rollingPredictionError * 1000) / 1000,
      personalizedUsers,
      coverageRatio: Math.round((this.#servedItemIds.size / catalogCount) * 1000) / 10
    };
  }

  undoLastInteraction() {
    if (this.#interactionStack.isEmpty()) {
      return {
        success: false,
        message: 'No interactions to undo'
      };
    }

    const interaction = this.#interactionStack.pop();

    return {
      success: true,
      message: 'Last interaction undone successfully',
      interaction
    };
  }

  static calculateSimilarity(userPreferences, itemTags) {
    if (!userPreferences || userPreferences.length === 0 || !itemTags || itemTags.length === 0) {
      return 0;
    }

    const prefSet = new Set(userPreferences.map(RecommendationEngine.#normalizeToken));
    const tagSet = new Set(itemTags.map(RecommendationEngine.#normalizeToken));

    const intersectionSize = Array.from(prefSet).filter(token => tagSet.has(token)).length;
    const unionSize = new Set([...prefSet, ...tagSet]).size;

    return unionSize === 0 ? 0 : intersectionSize / unionSize;
  }

  static #normalizeToken(value) {
    return String(value || '').trim().toLowerCase();
  }

  getQueueSize() {
    return this.#requestQueue.size();
  }

  getStackStatus() {
    return {
      size: this.#interactionStack.size(),
      isEmpty: this.#interactionStack.isEmpty()
    };
  }

  getPendingRequests() {
    return this.#requestQueue.getAllItems();
  }

  getInteractionHistory() {
    return this.#interactionStack.getAllItems();
  }

  clear() {
    this.#requestQueue.clear();
    this.#interactionStack.clear();
    this.#userModels.clear();
    this.#servedItemIds.clear();
  }
}
