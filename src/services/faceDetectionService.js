// Face detection service using the Face Detection API
import apiService from './api';
import { SUCCESS_MESSAGES, ERROR_MESSAGES, SIMILARITY_THRESHOLD, DEFAULT_CONFIG } from '../utils/constants';

class FaceDetectionService {
  constructor() {
    this.isInitialized = false;
    this.stats = null;
  }

  async initialize() {
    try {
      // Health check to initialize service
      await apiService.rootCheck();
      await this.loadStats();
      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Failed to initialize service:', error);
      return false;
    }
  }

  async uploadImage(imageFile, isBulk = false) {
    try {
      let response;
      
      if (isBulk) {
        response = await apiService.uploadBulkImages([imageFile]);
      } else {
        response = await apiService.uploadSingleImage(imageFile);
      }
      
      if (response.processed) {
        return { success: true, data: response, message: SUCCESS_MESSAGES.UPLOAD_SUCCESSFUL };
      } else {
        return { success: false, error: response.error || ERROR_MESSAGES.UPLOAD_FAILED };
      }
    } catch (error) {
      console.error('Upload error:', error);
      return { success: false, error: ERROR_MESSAGES.UPLOAD_FAILED };
    }
  }

  async uploadMultiple(batchOrFileList, fileList = null) {
    try {
      const files = fileList || (Array.isArray(batchOrFileList) ? batchOrFileList : [...batchOrFileList]);
      
      const response = await apiService.uploadBulkImages(files);
      
      return {
        success: true,
        data: response,
        uploaded_count: files.length,
        message: SUCCESS_MESSAGES.UPLOAD_SUCCESSFUL
      };
    } catch (error) {
      console.error('Bulk upload error:', error);
      return { success: false, error: ERROR_MESSAGES.UPLOAD_FAILED };
    }
  }

  async searchSimilar(targetImage, optsOrThreshold = SIMILARITY_THRESHOLD.DEFAULT) {
    try {
      const opts = typeof optsOrThreshold === 'object' ? optsOrThreshold : { threshold: optsOrThreshold };
      
      const params = {};
      if (typeof opts.threshold === 'number') params.threshold = opts.threshold;
      if (typeof opts.max_results === 'number') params.max_results = opts.max_results;

      const response = await apiService.searchSimilarFaces(targetImage, params.threshold, params.max_results);
      
      return {
        success: true,
        data: response,
        message: SUCCESS_MESSAGES.SIMILAR_FACES_FOUND
      };
    } catch (error) {
      console.error('Similarity search error:', error);
      return { success: false, error: ERROR_MESSAGES.UPLOAD_FAILED };
    }
  }

  async loadStats() {
    try {
      const stats = await apiService.getDatabaseStats();
      this.stats = stats;
      return stats;
    } catch (error) {
      console.error('Stats fetch error:', error);
      return {};
    }
  }

  isHealthy() {
    return this.isInitialized;
  }
}

export default new FaceDetectionService();