// API Service - Base configuration and utilities
import { API_BASE_URL } from '../../utils/constants';

class ApiService {
  constructor() {
    this.baseURL = API_BASE_URL;
    this.timeout = 60000; // 60 seconds
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    
    const config = {
      timeout: this.timeout,
      ...options,
      headers: {
        'Accept': 'application/json',
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error(`API request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  async uploadFile(endpoint, file, extraOptions = {}) {
    const formData = new FormData();
    
    if (file instanceof File) {
      formData.append('file', file);
    } else if (Array.isArray(file)) {
      file.forEach(f => formData.append('files', f));
    }

    return this.request(endpoint, {
      method: 'POST',
      body: formData,
      ...extraOptions,
    });
  }

  // Health check endpoints
  async rootCheck() {
    return this.request('/');
  }

  async healthCheck() {
    return this.request('/health');
  }

  // Upload endpoints
  async uploadSingleImage(file) {
    if (!file || !(file instanceof File)) {
      throw new Error('Invalid file provided');
    }
    return this.uploadFile('/upload/single', file);
  }

  async uploadBulkImages(files) {
    if (!Array.isArray(files) || files.length === 0) {
      throw new Error('Invalid files array provided');
    }
    return this.uploadFile('/upload/bulk', files);
  }

  // Similarity search endpoint
  async searchSimilarFaces(file, threshold = 0.5, maxResults = 10) {
    if (!file || !(file instanceof File)) {
      throw new Error('Invalid file provided');
    }

    const endpoint = `/similarity/search?threshold=${threshold}&max_results=${maxResults}`;
    return this.uploadFile(endpoint, file);
  }

  // Database stats endpoint
  async getDatabaseStats() {
    return this.request('/similarity/stats');
  }
}

export default new ApiService();
