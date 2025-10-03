// Media service for camera and file handling
import { CAMERA_CONSTRAINTS } from '../utils/constants';

class MediaService {
  constructor() {
    this.stream = null;
    this.videoElement = null;
  }

  async initializeCamera(videoElement) {
    try {
      if (!videoElement) {
        throw new Error('Video element is required');
      }

      this.videoElement = videoElement;
      this.stream = await navigator.mediaDevices.getUserMedia(CAMERA_CONSTRAINTS);
      
      videoElement.srcObject = this.stream;
      
      return new Promise((resolve, reject) => {
        videoElement.onloadedmetadata = () => {
          videoElement.play();
          resolve(true);
        };
        videoElement.onerror = reject;
      });
    } catch (error) {
      console.error('Camera initialization failed:', error);
      throw new Error('Unable to access camera. Please check permissions.');
    }
  }

  stopCamera() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    
    if (this.videoElement) {
      this.videoElement.srcObject = null;
      this.videoElement = null;
    }
  }

  captureFrame() {
    if (!this.videoElement) {
      throw new Error('Video element not initialized');
    }

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    
    canvas.width = this.videoElement.videoWidth;
    canvas.height = this.videoElement.videoHeight;
    
    context.drawImage(this.videoElement, 0, 0);
    
    return canvas.toDataURL('image/jpeg', 0.8);
  }

  captureFrameAsFile(filename = 'captured_image.jpg') {
    if (!this.videoElement) {
      throw new Error('Video element not initialized');
    }

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    
    canvas.width = this.videoElement.videoWidth;
    canvas.height = this.videoElement.videoHeight;
    
    context.drawImage(this.videoElement, 0, 0);
    
    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        resolve(new File([blob], filename, { type: 'image/jpeg' }));
      }, 'image/jpeg', 0.8);
    });
  }

  validateImageFile(file) {
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    const maxSize = 45 * 1024 * 1024; // 45MB
    
    if (!validTypes.includes(file.type)) {
      throw new Error('Invalid file format. Please use JPG or PNG images.');
    }
    
    if (file.size > maxSize) {
      throw new Error('File size must be less than 45MB.');
    }
    
    return true;
  }

  async createImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const reader = new FileReader();
      
      reader.onload = (e) => {
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = e.target.result;
      };
      
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  getCameraStream() {
    return this.stream;
  }

  isCameraActive() {
    return this.stream !== null && this.stream.active;
  }
}

export default new MediaService();
