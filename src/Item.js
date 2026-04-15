// Base Item class
class Item {
  #itemId;
  #title;
  #category;
  #tags;
  #rating;
  #popularityScore;

  constructor(itemId, title, category, tags = [], rating = 0, popularity = 0) {
    this.#itemId = itemId;
    this.#title = title;
    this.#category = category;
    this.#tags = [...tags];
    this.#rating = rating;
    this.#popularityScore = popularity;
  }

  // Getters for all fields (encapsulation)
  getItemId() {
    return this.#itemId;
  }

  getTitle() {
    return this.#title;
  }

  getCategory() {
    return this.#category;
  }

  getTags() {
    return [...this.#tags];
  }

  getRating() {
    return this.#rating;
  }

  getPopularityScore() {
    return this.#popularityScore;
  }

  // Optional field for item types that support difficulty.
  getDifficultyLevel() {
    return null;
  }

  // Polymorphic method - to be overridden by subclasses
  calculateRecommendationScore(user) {
    // Base implementation returns 0
    // Subclasses should override this with specific scoring logic
    return 0;
  }

  // Convert to JSON representation
  toJSON() {
    return {
      itemId: this.#itemId,
      title: this.#title,
      category: this.#category,
      tags: this.#tags,
      rating: this.#rating,
      popularityScore: this.#popularityScore
    };
  }
}

// MovieItem subclass - demonstrates inheritance
class MovieItem extends Item {
  #duration;
  #releaseYear;
  #director;

  constructor(itemId, title, category, tags = [], rating = 0, popularity = 0, 
              duration = 0, releaseYear = 0, director = 'Unknown') {
    super(itemId, title, category, tags, rating, popularity);
    this.#duration = duration;
    this.#releaseYear = releaseYear;
    this.#director = director;
  }

  // Override polymorphic method for movie-specific scoring
  calculateRecommendationScore(user) {
    let score = 0;
    
    // Category match (major weight)
    if (user.getPreferences().includes(this.getCategory())) {
      score += 50;
    }
    
    // Rating contribution (out of 10, scaled to 100)
    score += this.getRating() * 10;
    
    // Popularity contribution
    score += this.getPopularityScore() * 0.5;
    
    // Tag matching bonus
    const userPreferences = user.getPreferences();
    const matchingTags = this.getTags().filter(tag => 
      userPreferences.includes(tag)
    );
    score += matchingTags.length * 15;
    
    return score;
  }

  // Additional getters for movie-specific fields
  getDuration() {
    return this.#duration;
  }

  getReleaseYear() {
    return this.#releaseYear;
  }

  getDirector() {
    return this.#director;
  }

  // Override toJSON to include movie-specific fields
  toJSON() {
    const base = super.toJSON();
    return {
      ...base,
      duration: this.#duration,
      releaseYear: this.#releaseYear,
      director: this.#director
    };
  }
}

class CourseItem extends Item {
  #difficultyLevel;
  #durationHours;
  #provider;

  constructor(itemId, title, category, tags = [], rating = 0, popularity = 0, difficultyLevel = 'Intermediate', durationHours = 0, provider = 'Unknown') {
    super(itemId, title, category, tags, rating, popularity);
    this.#difficultyLevel = difficultyLevel;
    this.#durationHours = durationHours;
    this.#provider = provider;
  }

  calculateRecommendationScore(user) {
    let score = (this.getRating() * 9) + (this.getPopularityScore() * 0.55);
    const prefs = user.getPreferences().map(v => String(v).toLowerCase());
    const category = this.getCategory().toLowerCase();
    const tags = this.getTags().map(v => String(v).toLowerCase());

    if (prefs.includes(category)) {
      score += 45;
    }

    const tagMatches = tags.filter(tag => prefs.includes(tag)).length;
    score += tagMatches * 12;
    return score;
  }

  getDifficultyLevel() {
    return this.#difficultyLevel;
  }

  getDurationHours() {
    return this.#durationHours;
  }

  getProvider() {
    return this.#provider;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      difficultyLevel: this.#difficultyLevel,
      durationHours: this.#durationHours,
      provider: this.#provider
    };
  }
}

class ProductItem extends Item {
  #difficultyLevel;
  #brand;

  constructor(itemId, title, category, tags = [], rating = 0, popularity = 0, difficultyLevel = 'Beginner', brand = 'Generic') {
    super(itemId, title, category, tags, rating, popularity);
    this.#difficultyLevel = difficultyLevel;
    this.#brand = brand;
  }

  calculateRecommendationScore(user) {
    let score = (this.getRating() * 8.5) + (this.getPopularityScore() * 0.6);
    const prefs = user.getPreferences().map(v => String(v).toLowerCase());
    const category = this.getCategory().toLowerCase();
    const tags = this.getTags().map(v => String(v).toLowerCase());

    if (prefs.includes(category)) {
      score += 40;
    }

    const tagMatches = tags.filter(tag => prefs.includes(tag)).length;
    score += tagMatches * 10;
    return score;
  }

  getDifficultyLevel() {
    return this.#difficultyLevel;
  }

  getBrand() {
    return this.#brand;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      difficultyLevel: this.#difficultyLevel,
      brand: this.#brand
    };
  }
}

class ItemFactory {
  static #toArray(value) {
    if (Array.isArray(value)) {
      return value.map(v => String(v).trim()).filter(Boolean);
    }
    if (typeof value === 'string') {
      return value
        .split(/[|,]/)
        .map(v => v.trim())
        .filter(Boolean);
    }
    return [];
  }

  static createFromRecord(record) {
    if (!record || typeof record !== 'object') {
      throw new Error('Invalid dataset record');
    }

    const itemId = String(record.itemId || record.id || '').trim();
    const title = String(record.title || record.name || '').trim();
    const category = String(record.category || 'General').trim();
    const tags = this.#toArray(record.tags);
    const rating = Number(record.rating ?? 0);
    const popularity = Number(record.popularityScore ?? record.popularity ?? 0);
    const difficultyLevel = String(record.difficultyLevel ?? record.difficulty ?? 'Intermediate').trim();
    const type = String(record.type || record.itemType || 'movie').toLowerCase();

    if (!itemId || !title) {
      throw new Error('Each record requires itemId and title');
    }

    if (type === 'course') {
      return new CourseItem(
        itemId,
        title,
        category,
        tags,
        rating,
        popularity,
        difficultyLevel,
        Number(record.durationHours ?? 0),
        String(record.provider ?? 'Unknown')
      );
    }

    if (type === 'product') {
      return new ProductItem(
        itemId,
        title,
        category,
        tags,
        rating,
        popularity,
        difficultyLevel,
        String(record.brand ?? 'Generic')
      );
    }

    return new MovieItem(
      itemId,
      title,
      category,
      tags,
      rating,
      popularity,
      Number(record.duration ?? 0),
      Number(record.releaseYear ?? 0),
      String(record.director ?? 'Unknown')
    );
  }
}
