// Storage service for local data management
import { STORAGE_KEYS } from '../utils/constants';

class StorageService {
  constructor() {
    this.isSupported = this.checkSupport();
  }

  checkSupport() {
    try {
      return typeof Storage !== 'undefined' && window.localStorage;
    } catch (e) {
      return false;
    }
  }

  // Generic storage methods
  setItem(key, value) {
    if (!this.isSupported) {
      console.warn('LocalStorage not supported');
      return false;
    }

    try {
      const serializedValue = JSON.stringify(value);
      localStorage.setItem(key, serializedValue);
      return true;
    } catch (error) {
      console.error('Failed to save to localStorage:', error);
      return false;
    }
  }

  getItem(key, defaultValue = null) {
    if (!this.isSupported) {
      return defaultValue;
    }

    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.error('Failed to read from localStorage:', error);
      return defaultValue;
    }
  }

  removeItem(key) {
    if (!this.isSupported) {
      return false;
    }

    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error('Failed to remove from localStorage:', error);
      return false;
    }
  }

  clear() {
    if (!this.isSupported) {
      return false;
    }

    try {
      localStorage.clear();
      return true;
    } catch (error) {
      console.error('Failed to clear localStorage:', error);
      return false;
    }
  }

  // User preferences
  saveUserPreferences(preferences) {
    return this.setItem(STORAGE_KEYS.USER_PREFERENCES, preferences);
  }

  getUserPreferences() {
    return this.getItem(STORAGE_KEYS.USER_PREFERENCES, {
      similarityThreshold: 0.5,
      maxResults: 10,
      theme: 'light',
      autoCapture: false
    });
  }

  // Detection history
  saveDetectionHistory(history) {
    return this.setItem(STORAGE_KEYS.DETECTION_HISTORY, history);
  }

  getDetectionHistory() {
    return this.getItem(STORAGE_KEYS.DETECTION_HISTORY, []);
  }

  addDetectionRecord(record) {
    const history = this.getDetectionHistory();
    const newRecord = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      ...record
    };
    
    history.unshift(newRecord);
    
    // Keep only last 50 records
    if (history.length > 50) {
      history.splice(50);
    }
    
    return this.saveDetectionHistory(history);
  }

  // Similarity threshold
  saveSimilarityThreshold(threshold) {
    return this.setItem(STORAGE_KEYS.SIMILARITY_THRESHOLD, threshold);
  }

  getSimilarityThreshold(defaultThreshold = 0.5) {
    return this.getItem(STORAGE_KEYS.SIMILARITY_THRESHOLD, defaultThreshold);
  }

  // Upload history
  saveUploadHistory(history) {
    return this.setItem(STORAGE_KEYS.UPLOAD_HISTORY, history);
  }

  getUploadHistory() {
    return this.getItem(STORAGE_KEYS.UPLOAD_HISTORY, []);
  }

  // Session storage methods
  setSessionItem(key, value) {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error('Failed to save to sessionStorage:', error);
      return false;
    }
  }

  getSessionItem(key, defaultValue = null) {
    try {
      const item = sessionStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.error('Failed to read from sessionStorage:', error);
      return defaultValue;
    }
  }

  removeSessionItem(key) {
    try {
      sessionStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error('Failed to remove sessionStorage item:', error);
      return false;
    }
  }
}

export default new StorageService();
