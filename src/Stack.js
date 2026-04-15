// Stack class - LIFO (Last In, First Out) data structure
// Used for undo operations in the recommendation system
class Stack {
  #items;

  constructor() {
    this.#items = [];
  }

  // Add element to top of stack
  push(element) {
    this.#items.push(element);
  }

  // Remove and return top element from stack
  pop() {
    if (this.isEmpty()) {
      throw new Error('Stack is empty - cannot pop from empty stack');
    }
    return this.#items.pop();
  }

  // View top element without removing it
  peek() {
    if (this.isEmpty()) {
      return null;
    }
    return this.#items[this.#items.length - 1];
  }

  // Check if stack is empty
  isEmpty() {
    return this.#items.length === 0;
  }

  // Get number of elements in stack
  size() {
    return this.#items.length;
  }

  // Remove all elements from stack
  clear() {
    this.#items = [];
  }

  // Get all items (for debugging/display purposes)
  getAllItems() {
    return [...this.#items];
  }

  // Convert to string representation
  toString() {
    if (this.isEmpty()) {
      return 'Stack is empty';
    }
    return this.#items.join(' <- ');
  }
}
