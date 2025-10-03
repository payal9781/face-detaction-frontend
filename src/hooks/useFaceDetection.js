// Custom hook for face detection and similarity search
import { useState, useEffect, useCallback } from 'react';
import faceDetectionService from '../services/faceDetectionService';
import storageService from '../services/storageService';

export const useFaceDetection = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [similarFaces, setSimilarFaces] = useState([]);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const initialize = async () => {
      try {
        const initialized = await faceDetectionService.initialize();
        setIsInitialized(initialized);
        
        if (initialized) {
          const stats = await faceDetectionService.loadStats();
          setStats(stats);
        }
      } catch (err) {
        setError('Failed to initialize face detection service');
      }
    };

    initialize();
  }, []);

  const uploadImage = useCallback(async (imageFile, isBulk = false) => {
    if (!isInitialized) {
      setError('Service not initialized');
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      const result = await faceDetectionService.uploadImage(imageFile, isBulk);
      
      if (result.success) {
        setUploadResult(result.data);
        storageService.addDetectionRecord({
          type: 'upload',
          filename: result.data.filename,
          processed: result.data.processed
        });
      } else {
        setError(result.error);
      }
      
      return result;
    } catch (err) {
      const errorMessage = err.message || 'Upload failed';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsUploading(false);
    }
  }, [isInitialized]);

  const searchSimilarFaces = useCallback(async (imageFile, threshold = null, maxResults = null) => {
    if (!isInitialized) {
      setError('Service not initialized');
      return;
    }

    setIsSearching(true);
    setError(null);

    try {
      // Get saved preferences if not provided
      const userPrefs = storageService.getUserPreferences();
      const searchThreshold = threshold !== null ? threshold : userPrefs.similarityThreshold;
      const searchMaxResults = maxResults !== null ? maxResults : userPrefs.maxResults;

      const result = await faceDetectionService.searchSimilar(
        imageFile, 
        { threshold: searchThreshold, max_results: searchMaxResults }
      );
      
      if (result.success) {
        setSimilarFaces(result.data.similar_faces || []);
        storageService.addDetectionRecord({
          type: 'search',
          matchesFound: result.data.total_matches,
          searchTime: result.data.search_time
        });
      } else {
        setError(result.error);
      }      
      
      return result;
    } catch (err) {
      const errorMessage = err.message || 'Similarity search failed';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsSearching(false);
    }
  }, [isInitialized]);

  const uploadMultipleFiles = useCallback(async (files) => {
    if (!isInitialized) {
      setError('Service not initialized');
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      const result = await faceDetectionService.uploadMultiple(files);
      
      if (result.success) {
        setUploadResult(result.data);
        storageService.addDetectionRecord({
          type: 'bulk_upload',
          filesCount: result.uploaded_count,
          successfulUploads: result.data.successful_uploads
        });
      } else {
        setError(result.error);
      }
      
      return result;
    } catch (err) {
      const errorMessage = err.message || 'Bulk upload failed';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsUploading(false);
    }
  }, [isInitialized]);

  const refreshStats = useCallback(async () => {
    try {
      const stats = await faceDetectionService.loadStats();
      setStats(stats);
      return stats;
    } catch (err) {
      console.error('Failed to refresh stats:', err);
      return null;
    }
  }, []);

  return {
    // State
    isInitialized,
    isUploading,
    isSearching,
    uploadResult,
    similarFaces,
    error,
    stats,
    
    // Actions
    uploadImage,
    uploadMultipleFiles,
    searchSimilarFaces,
    refreshStats,
    
    // Utilities
    clearError: () => setError(null),
    clearResults: () => {
      setUploadResult(null);
      setSimilarFaces([]);
    }
  };
};
