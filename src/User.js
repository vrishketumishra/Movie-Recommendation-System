class User {
  #userId;
  #name;
  #preferences;
  #interactionHistory;
  #ratings;
  #activityScore;

  constructor(userId, name, preferences = []) {
    this.#userId = userId;
    this.#name = name;
    this.#preferences = [...preferences];
    this.#interactionHistory = [];
    this.#ratings = new Map();
    this.#activityScore = 0;
  }

  // Getters (encapsulation - no direct setters)
  getUserId() {
    return this.#userId;
  }

  getName() {
    return this.#name;
  }

  getPreferences() {
    return [...this.#preferences];
  }

  getInteractionHistory() {
    return [...this.#interactionHistory];
  }

  getRatings() {
    return new Map(this.#ratings);
  }

  getActivityScore() {
    return this.#activityScore;
  }

  // Methods to update user state
  addPreference(category) {
    if (!category || typeof category !== 'string') {
      throw new Error('Invalid preference category');
    }
    
    // Prevent duplicate preferences
    if (!this.#preferences.includes(category)) {
      this.#preferences.push(category);
      this.#activityScore += 5;
    }
  }

  removePreference(category) {
    const index = this.#preferences.indexOf(category);
    if (index > -1) {
      this.#preferences.splice(index, 1);
    }
  }

  addInteraction(itemId, type = 'view') {
    if (!itemId) {
      throw new Error('Item ID is required');
    }

    // Check for duplicate interactions
    const alreadyInteracted = this.#interactionHistory.some(
      interaction => interaction.itemId === itemId && interaction.type === type
    );

    if (!alreadyInteracted) {
      this.#interactionHistory.push({
        itemId,
        type,
        timestamp: Date.now()
      });
      
      // Update activity score based on interaction type
      const scorePoints = type === 'rate' ? 10 : 5;
      this.#activityScore += scorePoints;
    }
  }

  addRating(itemId, rating) {
    if (!itemId) {
      throw new Error('Item ID is required');
    }

    // Validate rating (1-5 scale)
    if (rating < 1 || rating > 5 || !Number.isInteger(rating)) {
      throw new Error('Rating must be an integer between 1 and 5');
    }

    this.#ratings.set(itemId, rating);
    this.#activityScore += 15;
  }

  updateActivityScore(points) {
    if (points > 0) {
      this.#activityScore += points;
    }
  }

  // Get all item IDs that user has interacted with
  getConsumedItemIds() {
    return this.#interactionHistory.map(interaction => interaction.itemId);
  }

  // Check if user has interacted with a specific item
  hasInteractedWith(itemId) {
    return this.#interactionHistory.some(
      interaction => interaction.itemId === itemId
    );
  }

  // Get rating for a specific item
  getRatingForItem(itemId) {
    return this.#ratings.get(itemId) || null;
  }

  // Get user profile summary
  getProfileSummary() {
    return {
      userId: this.#userId,
      name: this.#name,
      preferences: this.#preferences,
      totalInteractions: this.#interactionHistory.length,
      totalRatings: this.#ratings.size,
      activityScore: this.#activityScore
    };
  }
}
