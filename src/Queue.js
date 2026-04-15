// Queue class - FIFO (First In, First Out) data structure
// Used for processing recommendation requests sequentially
class Queue {
  #items;
  #front;
  #rear;

  constructor() {
    this.#items = [];
    this.#front = 0;
    this.#rear = -1;
  }

  // Add element to the rear of the queue
  enqueue(element) {
    this.#items.push(element);
    this.#rear++;
  }

  // Remove and return element from the front of the queue
  dequeue() {
    if (this.isEmpty()) {
      throw new Error('Queue is empty - cannot dequeue from empty queue');
    }
    const item = this.#items[this.#front];
    this.#front++;
    return item;
  }

  // View front element without removing it
  peek() {
    if (this.isEmpty()) {
      return null;
    }
    return this.#items[this.#front];
  }

  // Check if queue is empty
  isEmpty() {
    return this.#front > this.#rear;
  }

  // Get number of elements in queue
  size() {
    if (this.isEmpty()) {
      return 0;
    }
    return this.#rear - this.#front + 1;
  }

  // Remove all elements from queue
  clear() {
    this.#items = [];
    this.#front = 0;
    this.#rear = -1;
  }

  // Get all items (for debugging/display purposes)
  getAllItems() {
    if (this.isEmpty()) {
      return [];
    }
    return this.#items.slice(this.#front, this.#rear + 1);
  }

  // Convert to string representation
  toString() {
    if (this.isEmpty()) {
      return 'Queue is empty';
    }
    return this.getAllItems().join(' -> ');
  }
}
