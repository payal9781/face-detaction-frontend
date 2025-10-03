// Application constants
export const API_BASE_URL = 'http://localhost:8000'; // Update with your API server URL

export const API_ENDPOINTS = {
  // Upload endpoints
  UPLOAD_SINGLE: '/upload/single',
  UPLOAD_BULK: '/upload/bulk',
  
  // Similarity search endpoints
  SIMILARITY_SEARCH: '/similarity/search',
  STATS: '/similarity/stats',
  
  // Health check endpoints
  HEALTH: '/health',
  ROOT: '/'
};

// Face detection and similarity constants
export const SIMILARITY_THRESHOLD = {
  DEFAULT: 0.5,
  MIN: 0.0,
  MAX: 1.0,
  HIGH_CONFIDENCE: 0.3,
  LOW_CONFIDENCE: 0.7
};

export const DEFAULT_CONFIG = {
  MAX_RESULTS: 10,
  MIN_ROWS_PER_PAGE: 5, 
  MAX_ROWS_PER_PAGE: 100,
  TIMEOUT_SECONDS: 60,
  MAX_UPLOAD_SIZE_MB: 45.0
};

// UI Constants
export const SUPPORTED_FILE_TYPES = {
  IMAGES: ['image/jpeg', 'image/jpg', 'image/png']
};

export const ERROR_MESSAGES = {
  INVALID_CONTENT_TYPE: 'Invalid file format. Please use JPG or PNG images.',
  FILE_TOO_LARGE: 'File size must be less than 45MB.',
  UPLOAD_FAILED: 'Upload failed. Please try again.',
  INVALID_IMAGE_FORMAT: 'Invalid image format. Supported formats are: JPG, PNG.',
  MISSING_FACE: 'No faces detected in the image.',
  NETWORK_ERROR: 'Network error. Please check your internet connection.'
};

export const SUCCESS_MESSAGES = {
  UPLOAD_SUCCESSFUL: 'Files uploaded successfully.',
  SIMILAR_FACES_FOUND: 'Similar faces found.',
  IMAGE_PROCESSED: 'Image processed successfully.'
};

// Camera constants (for live detection)
export const CAMERA_CONSTRAINTS = {
  video: {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    facingMode: 'user'
  }
};

// Storage keys
export const STORAGE_KEYS = {
  USER_PREFERENCES: 'face_detection_preferences',
  DETECTION_HISTORY: 'detection_history',
  SIMILARITY_THRESHOLD: 'similarity_threshold',
  UPLOAD_HISTORY: 'upload_history'
};