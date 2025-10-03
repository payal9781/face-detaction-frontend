// Custom hook for camera and media stream handling
import { useState, useEffect, useCallback, useRef } from 'react';
import mediaService from '../services/mediaService';
import { ERROR_MESSAGES } from '../utils/constants';

export const useMediaStream = () => {
  const [isStreamActive, setIsStreamActive] = useState(false);
  const [streamError, setStreamError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const videoRef = useRef(null);

  const startCamera = useCallback(async (videoElement = null) => {
    const targetVideo = videoElement || videoRef.current;
    
    if (!targetVideo) {
      setStreamError('Video element not available');
      return false;
    }

    setIsLoading(true);
    setStreamError(null);

    try {
      const success = await mediaService.initializeCamera(targetVideo);
      
      if (success) {
        setIsStreamActive(true);
        setStreamError(null);
        return true;
      } else {
        setStreamError('Failed to initialize camera');
        return false;
      }
    } catch (error) {
      const errorMessage = error.message || ERROR_MESSAGES.NETWORK_ERROR;
      setStreamError(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    mediaService.stopCamera();
    setIsStreamActive(false);
    setStreamError(null);
  }, []);

  const captureFrame = useCallback(() => {
    if (!isStreamActive) {
      throw new Error('Camera stream not active');
    }
    
    return mediaService.captureFrame();
  }, [isStreamActive]);

  const captureFrameAsFile = useCallback(async (filename) => {
    if (!isStreamActive) {
      throw new Error('Camera stream not active');
    }
    
    return await mediaService.captureFrameAsFile(filename);
  }, [isStreamActive]);

  const validateAndProcessFiles = useCallback((files) => {
    if (!files || files.length === 0) {
      throw new Error('No files provided');
    }

    const fileArray = Array.isArray(files) ? files : [files];
    const validatedFiles = [];

    for (const file of fileArray) {
      try {
        mediaService.validateImageFile(file);
        validatedFiles.push(file);
      } catch (error) {
        console.warn(`File validation failed for ${file.name}:`, error.message);
      }
    }

    if (validatedFiles.length === 0) {
      throw new Error('No valid files found');
    }

    return validatedFiles;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (isStreamActive) {
        stopCamera();
      }
    };
  }, [isStreamActive, stopCamera]);

  return {
    // State
    isStreamActive,
    streamError,
    isLoading,
    videoRef,
    
    // Actions
    startCamera,
    stopCamera,
    captureFrame,
    captureFrameAsFile,
    validateAndProcessFiles,
    
    // Utilities
    clearError: () => setStreamError(null),
    isSupported: mediaService.isSupported
  };
};
