// CatalogManager class - Manages item catalog with CRUD operations
class CatalogManager {
  #items;

  constructor() {
    this.#items = [];
  }

  // Add item to catalog
  addItem(item) {
    // Validate item type
    if (!(item instanceof Item)) {
      throw new Error('Invalid item type - must be an instance of Item');
    }
    
    // Check for duplicate IDs
    if (this.#items.some(i => i.getItemId() === item.getItemId())) {
      throw new Error(`Item with ID '${item.getItemId()}' already exists`);
    }
    
    this.#items.push(item);
  }

  // Remove item from catalog by ID
  removeItem(itemId) {
    const index = this.#items.findIndex(i => i.getItemId() === itemId);
    if (index === -1) {
      return false;
    }
    this.#items.splice(index, 1);
    return true;
  }

  // Get item by ID
  getItem(itemId) {
    return this.#items.find(i => i.getItemId() === itemId) || null;
  }

  // Get all items in catalog
  getAllItems() {
    return [...this.#items];
  }

  // Get items by category
  getItemsByCategory(category) {
    return this.#items.filter(i => i.getCategory() === category);
  }

  // Get items by tag
  getItemsByTag(tag) {
    return this.#items.filter(i => i.getTags().includes(tag));
  }

  // Get items by multiple tags (OR logic)
  getItemsByTags(tags) {
    return this.#items.filter(item => {
      const itemTags = item.getTags();
      return tags.some(tag => itemTags.includes(tag));
    });
  }

  // Get item count
  getItemCount() {
    return this.#items.length;
  }

  // Check if catalog is empty
  isEmpty() {
    return this.#items.length === 0;
  }

  // Get trending items (highest popularity)
  getTrendingItems(limit = 10) {
    if (this.isEmpty()) {
      return [];
    }
    return SortUtils.getTopN(
      this.#items,
      item => item.getPopularityScore(),
      limit
    );
  }

  // Get top rated items
  getTopRatedItems(limit = 10) {
    if (this.isEmpty()) {
      return [];
    }
    return SortUtils.getTopN(
      this.#items,
      item => item.getRating(),
      limit
    );
  }

  // Get recently added items (last N items)
  getRecentItems(limit = 10) {
    const allItems = this.getAllItems();
    return allItems.slice(-limit);
  }

  // Get all unique categories in catalog
  getAllCategories() {
    const categories = new Set();
    this.#items.forEach(item => categories.add(item.getCategory()));
    return Array.from(categories);
  }

  // Get all unique tags in catalog
  getAllTags() {
    const tags = new Set();
    this.#items.forEach(item => {
      item.getTags().forEach(tag => tags.add(tag));
    });
    return Array.from(tags);
  }

  // Search items by title (case-insensitive)
  searchByTitle(searchTerm) {
    const term = searchTerm.toLowerCase();
    return this.#items.filter(item =>
      item.getTitle().toLowerCase().includes(term)
    );
  }

  // Get catalog statistics
  getStatistics() {
    if (this.isEmpty()) {
      return {
        totalItems: 0,
        categories: [],
        averageRating: 0,
        averagePopularity: 0
      };
    }

    const totalRating = this.#items.reduce((sum, item) => sum + item.getRating(), 0);
    const totalPopularity = this.#items.reduce((sum, item) => sum + item.getPopularityScore(), 0);

    return {
      totalItems: this.#items.length,
      categories: this.getAllCategories(),
      averageRating: (totalRating / this.#items.length).toFixed(2),
      averagePopularity: (totalPopularity / this.#items.length).toFixed(2)
    };
  }

  // Clear all items from catalog
  clear() {
    this.#items = [];
  }

  // Import dataset records and convert to item subclasses through factory.
  importFromRecords(records, replace = true) {
    if (!Array.isArray(records)) {
      throw new Error('Dataset must be an array of records');
    }

    if (replace) {
      this.clear();
    }

    const rejected = [];
    let imported = 0;

    records.forEach((record, index) => {
      try {
        const item = ItemFactory.createFromRecord(record);
        this.addItem(item);
        imported++;
      } catch (error) {
        rejected.push({
          index,
          reason: error.message
        });
      }
    });

    return {
      imported,
      rejected,
      total: records.length
    };
  }
}
