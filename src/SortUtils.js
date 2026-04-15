// SortUtils class - Static utility methods for sorting algorithms
// Implements Merge Sort and Quick Sort for ranking recommendations
class SortUtils {
  
  // Merge Sort implementation - O(n log n) time complexity
  // Sorts array based on a key function in ascending or descending order
  static mergeSort(arr, keyFn, descending = true) {
    // Base case: arrays with 0 or 1 element are already sorted
    if (arr.length <= 1) {
      return [...arr];
    }
    
    // Split array into two halves
    const mid = Math.floor(arr.length / 2);
    const left = this.mergeSort(arr.slice(0, mid), keyFn, descending);
    const right = this.mergeSort(arr.slice(mid), keyFn, descending);
    
    // Merge the sorted halves
    return this.merge(left, right, keyFn, descending);
  }

  // Helper method to merge two sorted arrays
  static merge(left, right, keyFn, descending) {
    const result = [];
    let i = 0;
    let j = 0;
    
    // Compare elements from both arrays and merge in sorted order
    while (i < left.length && j < right.length) {
      const leftVal = keyFn(left[i]);
      const rightVal = keyFn(right[j]);
      
      if (descending ? leftVal >= rightVal : leftVal <= rightVal) {
        result.push(left[i]);
        i++;
      } else {
        result.push(right[j]);
        j++;
      }
    }
    
    // Add remaining elements from left array
    while (i < left.length) {
      result.push(left[i]);
      i++;
    }
    
    // Add remaining elements from right array
    while (j < right.length) {
      result.push(right[j]);
      j++;
    }
    
    return result;
  }

  // Quick Sort implementation - O(n log n) average time complexity
  // Alternative sorting method for comparison
  static quickSort(arr, keyFn, descending = true) {
    // Base case: arrays with 0 or 1 element are already sorted
    if (arr.length <= 1) {
      return [...arr];
    }
    
    // Choose pivot (middle element)
    const pivotIndex = Math.floor(arr.length / 2);
    const pivot = arr[pivotIndex];
    const pivotVal = keyFn(pivot);
    
    // Partition into three arrays
    const left = [];
    const middle = [];
    const right = [];
    
    for (const item of arr) {
      const val = keyFn(item);
      if (val > pivotVal) {
        descending ? left.push(item) : right.push(item);
      } else if (val < pivotVal) {
        descending ? right.push(item) : left.push(item);
      } else {
        middle.push(item);
      }
    }
    
    // Recursively sort and combine
    return [
      ...this.quickSort(left, keyFn, descending),
      ...middle,
      ...this.quickSort(right, keyFn, descending)
    ];
  }

  // Get top N items from an array based on a key function
  static getTopN(arr, keyFn, n, descending = true) {
    const sorted = this.mergeSort(arr, keyFn, descending);
    return sorted.slice(0, n);
  }

  // Sort items by rating (convenience method)
  static sortByRating(items, descending = true) {
    return this.mergeSort(items, item => item.getRating(), descending);
  }

  // Sort items by popularity (convenience method)
  static sortByPopularity(items, descending = true) {
    return this.mergeSort(items, item => item.getPopularityScore(), descending);
  }

  // Sort items by recommendation score (convenience method)
  static sortByScore(scoredItems, descending = true) {
    return this.mergeSort(scoredItems, item => item.score, descending);
  }

  // Bubble Sort implementation - O(n^2) time complexity
  // Included for educational purposes (not recommended for large datasets)
  static bubbleSort(arr, keyFn, descending = true) {
    const sorted = [...arr];
    const n = sorted.length;
    
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < n - i - 1; j++) {
        const currentVal = keyFn(sorted[j]);
        const nextVal = keyFn(sorted[j + 1]);
        
        const shouldSwap = descending ? currentVal < nextVal : currentVal > nextVal;
        
        if (shouldSwap) {
          // Swap elements
          const temp = sorted[j];
          sorted[j] = sorted[j + 1];
          sorted[j + 1] = temp;
        }
      }
    }
    
    return sorted;
  }

  // Insertion Sort implementation - O(n^2) time complexity
  // Efficient for small datasets or nearly sorted arrays
  static insertionSort(arr, keyFn, descending = true) {
    const sorted = [...arr];
    const n = sorted.length;
    
    for (let i = 1; i < n; i++) {
      const current = sorted[i];
      const currentVal = keyFn(current);
      let j = i - 1;
      
      // Shift elements that are greater/smaller than current
      while (j >= 0 && (descending ? keyFn(sorted[j]) < currentVal : keyFn(sorted[j]) > currentVal)) {
        sorted[j + 1] = sorted[j];
        j--;
      }
      
      sorted[j + 1] = current;
    }
    
    return sorted;
  }
}
