import React, { useState } from 'react';
import apiService from '../../services/apiService';
import AlertService from '../../services/alertService';
import { Search, Upload, X, ImageIcon, Info, CheckCircle } from 'lucide-react';

const FaceSimilarity = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [uploaded, setUploaded] = useState(false);

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    
    if (file) {
      // Clear previous results when new file is selected
      setSelectedFile(file);
      setResults(null);
      setUploaded(false);
      
      // Create image preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setImagePreview(null);
    setResults(null);
    setUploaded(false);
    const fileInput = document.getElementById('similarity-file');
    if (fileInput) fileInput.value = '';
  };

  const handleFindSimilar = async () => {
    if (!selectedFile) { return; }

    setLoading(true);
    
    // Show progress modal
    AlertService.showUploadProgress('Finding Similar Faces', 'Analyzing face and searching database...');

    try {
      const response = await apiService.findSimilarFaces(selectedFile);
      
      setResults(response);
      setUploaded(true);
      
      // Show simple toast notification
      const matchCount = response.similar_faces ? response.similar_faces.length : 0;
      if (matchCount > 0) {
        AlertService.showSuccess(`${matchCount} similar face${matchCount !== 1 ? 's' : ''} found!`);
      } else {
        AlertService.showInfo('No similar faces found.');
      }
      
      // No detailed modal needed, only toast notifications

    } catch (error) {
      console.error('Similarity search failed:', error);
      AlertService.showError('Similarity search failed! Please try again with a clear face image.');
    } finally {
      setLoading(false);
      AlertService.closeProgress();
      
      // Do not auto-reset - let user keep viewing results until new image selected
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="text-center mb-6">
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center">
            <Search className="w-8 h-8 text-white" />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Find Similar Faces</h2>
        <p className="text-gray-600">Upload a face image to find visually similar matches from the database.</p>
      </div>

      <div className="space-y-6">
        {/* Image Upload Area */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Upload Face Image</h3>
          
          {!imagePreview ? (
            <div 
              className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-gray-400 transition-colors"
              onClick={() => document.getElementById('similarity-file').click()}
            >
              <Upload className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <h4 className="text-lg font-medium text-gray-900 mb-2">Drop face image here or click to browse</h4>
              <p className="text-gray-600 text-sm">Supports JPEG, JPG, PNG files up to 10MB</p>
              <input 
                type="file" 
                id="similarity-file" 
                accept="image/jpeg,image/jpg,image/png" 
                className="hidden"
                onChange={handleFileSelect}
              />
            </div>
          ) : (
            <div className="space-y-4">
              {/* Image Preview */}
              <div className="relative inline-block">
                <img 
                  src={imagePreview} 
                  alt="Selected face" 
                  className="max-w-full h-64 object-contain rounded-lg border border-gray-300"
                />
                <button
                  onClick={handleRemoveFile}
                  className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center hover:bg-red-600 transition-colors"
                  title="Remove image"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
            </div>
          )}
        </div>

        {/* Upload Prompt - Only show if file selected but not uploaded */}
        {selectedFile && !uploaded && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="text-center">
              <p className="text-blue-800 font-medium">
                {selectedFile.name} will be uploaded and processed
              </p>
              <p className="text-blue-600 text-sm mt-1">
                Click "Find Similar Faces" to start the search
              </p>
            </div>
          </div>
        )}

        {/* Search Button */}
        <div className="flex justify-center">
          <button 
            onClick={handleFindSimilar}
            disabled={!selectedFile || loading}
            className="bg-green-600 text-white py-3 px-8 rounded-lg font-medium hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                <span>Searching...</span>
              </>
            ) : (
              <>
                <Search className="w-5 h-5" />
                <span>Find Similar Faces</span>
              </>
            )}
          </button>
        </div>

        {/* Similar Faces Gallery */}
        {results && results.similar_faces && results.similar_faces.length > 0 && (
          <div className="space-y-4">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Similar Faces Found ({results.similar_faces.length})
              </h3>
            </div>
            
            {/* Images Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {results.similar_faces.map((face, index) => {
                const similarityPercent = (face.similarity_score * 100).toFixed(1);
                const similarityColor = face.similarity_score > 0.8 ? 'text-green-600' : 
                                       face.similarity_score > 0.6 ? 'text-orange-600' : 'text-red-600';
                
                return (
                  <div key={index} className="relative group">
                    <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden border-2 border-gray-200 hover:border-blue-300 transition-colors">
                      <img
                        src={face.s3_url}
                        alt={`Similar face ${index + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        loading="lazy"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                      <div className="w-full h-full bg-gray-200 items-center justify-center text-gray-500 text-sm hidden">
                        Failed to load
                      </div>
                    </div>
                    
                    {/* Similarity Score Overlay */}
                    <div className="absolute top-2 right-2 bg-white bg-opacity-90 backdrop-blur-sm rounded-full px-2 py-1 text-xs font-medium shadow-sm">
                      <span className={similarityColor}>
                        {similarityPercent}%
                      </span>
                    </div>
                    
                    {/* View Image Button */}
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <a
                        href={face.s3_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-white text-blue-600 px-3 py-1 rounded-full text-sm font-medium hover:bg-blue-50 transition-colors shadow-sm"
                      >
                        View Image
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Results Summary */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
              <div className="flex items-center justify-center mb-2">
                <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                <span className="text-green-800 font-medium">Search Complete!</span>
              </div>
              <p className="text-green-700 text-sm">
                Found {results.similar_faces.length} similar face{results.similar_faces.length !== 1 ? 's' : ''} in the database.
              </p>
            </div>
          </div>
        )}
        
        {/* Show message when no faces found */}
        {results && (!results.similar_faces || results.similar_faces.length === 0) && (
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="text-center">
              <p className="text-orange-800 font-medium">No similar faces found</p>
              <p className="text-orange-600 text-sm mt-1">
                Try uploading a different image or check if faces are clearly visible
              </p>
            </div>
          </div>
        )}
      </div>
      </div>
    </main>
  );
};

export default FaceSimilarity;
