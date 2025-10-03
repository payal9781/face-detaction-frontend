const BASE_URL = 'https://faceapi.itfuturz.in';

class ApiService {
  constructor() {
    this.baseURL = BASE_URL;
  }

  // Upload batch of images
  async uploadBatch(files, batchNumber, totalBatches) {
    try {
      const formData = new FormData();
      
      // Add files to FormData as files array (matching API documentation)
      files.forEach(file => {
        formData.append('files', file);
      });
      
      const response = await fetch(`${this.baseURL}/upload/bulk`, {
        method: 'POST',
        body: formData,
        // Note: Don't set Content-Type header, let browser set it with boundary for FormData
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Batch Error Response:', errorText);
        throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Upload batch error:', error);
      throw new Error(`Upload batch failed: ${error.message}`);
    }
  }

  // Legacy method for single file uploads (ZIP files)
  async uploadBulk(formData) {
    try {                                                                                                                                                                                                                                                                                                                                                                                   
      // Log the FormData to debug (remove in production)
      console.log('Sending FormData with files:', Array.from(formData.keys()));
                                                                                                                                                        
      const response = await fetch(`${this.baseURL}/upload/bulk`, {
        method: 'POST',
        body: formData,
        // Note: Don't set Content-Type header, let browser set it with boundary for FormData
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Upload error:', error);
      throw new Error(`Upload failed: ${error.message}`);
    }
  }

  // New method for single image upload
async uploadSingle(file) {
  try {
    const formData = new FormData();
    // Append as 'files' to match bulk API expectation
    formData.append('files', file);
    const response = await fetch(`${this.baseURL}/upload/single`, {
      method: 'POST',
      body: formData,
      // Note: Don't set Content-Type header, let browser set it with boundary for FormData
    });
    if (!response.ok) {
      const errorText = await response.text();
      console.error('API Single Error Response:', errorText);
      throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
    }
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Upload single error:', error);
    throw new Error(`Upload single failed: ${error.message}`);
  }
}

  // Upload from Google Drive
  async uploadFromGoogleDrive(folderUrl) {
    try {
      const response = await fetch(`${this.baseURL}/upload/google-drive`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          drive_url: folderUrl
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Google Drive upload error:', error);
      throw new Error(`Google Drive upload failed: ${error.message}`);
    }
  }

  // Find similar faces
  async findSimilarFaces(imageFile) {
    try {
      const formData = new FormData();
      formData.append('file', imageFile);
      
      // Set fixed parameters as specified
      const url = new URL(`${this.baseURL}/similarity/search`);
      url.searchParams.append('threshold', '0.75'); // 70-80 range (using 75 as middle)
      url.searchParams.append('max_results', '1000');
      
      const response = await fetch(url.toString(), {
        method: 'POST',
        body: formData,
        // Note: Don't set Content-Type header, let browser set it with boundary for FormData
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Similarity Search Error Response:', errorText);
        throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Similarity search error:', error);
      throw new Error(`Similarity search failed: ${error.message}`);
    }
  }

  // Check API health
  async checkHealth() {
    try {
      const response = await fetch(`${this.baseURL}/health`);
      if (!response.ok) {
        throw new Error(`API unhealthy: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Health check error:', error);
      throw new Error(`API connection failed: ${error.message}`);
    }
  }
}

export default new ApiService();
