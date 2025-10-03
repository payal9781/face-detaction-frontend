import React, { useState } from 'react';
import apiService from '../../services/apiService';
import AlertService from '../../services/alertService';
import JSZip from 'jszip';
import { Images, Archive, Upload as UploadIcon, ChevronLeft, Cloud } from 'lucide-react';

const Upload = () => {
  const [activeTab, setActiveTab] = useState('multiple');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [selectedSingleFile, setSelectedSingleFile] = useState(null);
  const [zipFileName, setZipFileName] = useState('');
  const [selectedZipFile, setSelectedZipFile] = useState(null);
  const [driveUrl, setDriveUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState(null);
  const [batchInfo, setBatchInfo] = useState({ current: 0, total: 0 });

  const handleFileSelect = (event) => {
    const files = Array.from(event.target.files);
    // Clear previous selections and set new files
    setSelectedFiles(files);
    setResults(null); // Clear previous upload results
  };

  const handleSingleFileSelect = (event) => {
    const file = event.target.files[0];
    setSelectedSingleFile(file);
    setResults(null); // Clear previous upload results
  };
  
  const handleUploadSingle = async () => {
    if (!selectedSingleFile) return;
    setLoading(true);
    setProgress(0);
    // Show progress modal
    AlertService.showUploadProgress('Uploading Single Image', 'Processing image...');
    try {
      // Simulate progress update
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);
  
      const response = await apiService.uploadSingle(selectedSingleFile);
      clearInterval(progressInterval);
      setProgress(100);
  
      // Assume response has similar structure to bulk: { results: [{ embedding_stored, filename, s3_url, ... }] }
      const result = response.results && response.results.length > 0 ? response.results[0] : null;
      const isSuccess = result ? result.embedding_stored === true : false;
  
      if (isSuccess) {
        AlertService.showSuccess('Single image with detected face uploaded successfully!');
      } else {
        AlertService.showWarning('Image had no detectable face. It was not processed.');
      }
  
      // Show detailed results modal
      setTimeout(() => {
        AlertService.showUploadResults({
          total_files: 1,
          successful_uploads: isSuccess ? 1 : 0,
          failed_uploads: isSuccess ? 0 : 1,
          processing_time: 0.5, // Rough estimate
          results: result ? [{
            filename: result.filename,
            name: result.filename,
            status: isSuccess ? 'success' : 'error',
            s3link: result.s3_url,
            processingStatus: result.processed ? 'Processed' : 'Failed',
            embeddingStatus: isSuccess ? 'Embedding Stored' : 'No Face Detected',
            error: result.error
          }] : [{
            name: selectedSingleFile.name,
            status: 'error',
            s3link: '#',
            size: `${(selectedSingleFile.size / 1024 / 1024).toFixed(2)}MB`
          }]
        });
      }, 1000);
  
      // Set results for the results table
      setResults({
        summary: isSuccess ? 'Single image processed successfully' : 'Single image failed processing',
        processingTime: '< 1 min',
        files: result ? [{
          name: result.filename,
          status: isSuccess ? 'success' : 'error',
          s3link: result.s3_url || '#',
          size: `${(selectedSingleFile.size / 1024 / 1024).toFixed(2)}MB`
        }] : [{
          name: selectedSingleFile.name,
          status: 'error',
          s3link: '#',
          size: `${(selectedSingleFile.size / 1024 / 1024).toFixed(2)}MB`
        }]
      });
    } catch (error) {
      console.error('Single upload failed:', error);
      AlertService.showError('Single image upload failed! Please try again.');
      setResults({
        summary: 'Single upload failed',
        processingTime: '< 1 min',
        files: [{
          name: selectedSingleFile ? selectedSingleFile.name : 'Unknown',
          status: 'error',
          s3link: '#',
          size: '0MB'
        }]
      });
    } finally {
      setLoading(false);
      AlertService.closeProgress();
    }
  };

  const handleZipSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedZipFile(file);
      setZipFileName(file.name);
    }
  };

  // Helper function to create batches of files
  const createBatches = (files, batchSize = 20) => {
    const batches = [];
    for (let i = 0; i < files.length; i += batchSize) {
      batches.push(files.slice(i, i + batchSize));
    }
    return batches;
  };

  const handleUploadMultiple = async () => {
    if (selectedFiles.length === 0) return;

    setLoading(true);
    setProgress(0);
    
    // Show initial progress modal
    const progressModal = AlertService.showUploadProgress(
      'Uploading Images',
      `Processing ${selectedFiles.length} files in batches...`
    );
    
    // Create batches of files (20 files per batch for optimal performance)
    const batches = createBatches(selectedFiles, 20);
    setBatchInfo({ current: 0, total: batches.length });

    try {
      const allProcessedFiles = [];
      let totalSuccessCount = 0;
      let totalErrorCount = 0;

      // Process each batch
      for (let i = 0; i < batches.length; i++) {
        setBatchInfo({ current: i + 1, total: batches.length });

        try {
          const response = await apiService.uploadBatch(batches[i], i + 1, batches.length);
          
          // Process API response - API returns detailed results for each file
          if (response && response.results && response.results.length > 0) {
            // Count based on embedding_stored (actual success criteria)
            const successfulInBatch = response.results.filter(result => result.embedding_stored === true).length;
            const failedInBatch = response.results.filter(result => result.embedding_stored === false).length;
            
            totalSuccessCount += successfulInBatch;
            totalErrorCount += failedInBatch;
            
            // Map API results to UI format
            const mappedResults = response.results.map(result => ({
              filename: result.filename,
              name: result.filename,
              status: result.embedding_stored ? 'success' : 'error',
              s3link: result.s3_url,
              processingStatus: result.processed ? 'Processed' : 'Failed',
              embeddingStatus: result.embedding_stored ? 'Embedding Stored' : 'No Face Detected',
              error: result.error
            }));
            
            allProcessedFiles.push(...mappedResults);
          }
          
        } catch (error) {
          console.error(`Batch ${i + 1} failed:`, error);
          // Add failed files to error count
          totalErrorCount += batches[i].length;
          
          // Add error entries for this batch
          allProcessedFiles.push(...batches[i].map(file => ({
            name: file.name,
            status: 'error',
            s3link: '#',
            size: `${(file.size / 1024 / 1024).toFixed(2)}MB`
          })));
        }

        // Update overall progress
        setProgress(Math.round(((i + 1) / batches.length) * 100));
        
        // Small delay between batches to prevent overwhelming the server
        if (i < batches.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
      
      // Show appropriate toast notification based on face detection results
      if (totalSuccessCount > 0) {
        AlertService.showSuccess(`${totalSuccessCount} file${totalSuccessCount !== 1 ? 's' : ''} with detected faces uploaded successfully!`);
      }
      
      // Show warning if most files failed face detection
      if (totalErrorCount > totalSuccessCount && totalErrorCount > 0) {
        AlertService.showWarning(`${totalErrorCount} files had no detectable faces. Only ${totalSuccessCount} were successfully processed.`);
      }

      // Show detailed results modal
      setTimeout(() => {
        AlertService.showUploadResults({
          total_files: totalSuccessCount + totalErrorCount,
          successful_uploads: totalSuccessCount,
          failed_uploads: totalErrorCount,
          processing_time: batches.length * 0.5, // Rough estimate
          results: allProcessedFiles
        });
      }, 1000);

      // Set results for the results table (if needed in UI)
      setResults({
        summary: `Processed ${totalSuccessCount} files successfully${totalErrorCount > 0 ? `, ${totalErrorCount} failed` : ''}`,
        processingTime: `< ${batches.length} min`,
        files: allProcessedFiles
      });

    } catch (error) {
      console.error('Batch upload failed:', error);
      AlertService.showError('Upload failed! Please try again.');
      
      setResults({
        summary: 'Upload failed',
        processingTime: '< 1 min',
        files: selectedFiles.map(file => ({
          name: file.name,
          status: 'error',
          s3link: '#',
          size: `${(file.size / 1024 / 1024).toFixed(2)}MB`
        }))
      });
    } finally {
      setLoading(false);
      setBatchInfo({ current: 0, total: 0 });
      AlertService.closeProgress();
    }
  };
  

  const handleUploadZip = async () => {
    if (!zipFileName) return;

    setLoading(true);
    setProgress(0);
    
    // Show progress modal
    AlertService.showUploadProgress('Uploading ZIP File', 'Processing ZIP archive...');

    try {
      const fileInput = document.getElementById('zip-file');
      const file = fileInput.files[0];
      
      if (!file) {
        throw new Error('No ZIP file selected');
      }

      // Create FormData with files array for ZIP upload
      const formData = new FormData();
      formData.append('files', file); // Append ZIP file as part of files array

      // Simulate progress update
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const response = await apiService.uploadBulk(formData);
      
      clearInterval(progressInterval);
      setProgress(100);
      
      // Show success notification
      const successfulFiles = response.successful_uploads || 1;
      AlertService.showSuccess(`ZIP file uploaded successfully! ${successfulFiles} files processed.`);
      
      // Show detailed results modal
      setTimeout(() => {
        AlertService.showUploadResults({
          total_files: response.total_files || successfulFiles,
          successful_uploads: response.successful_uploads || successfulFiles,
          failed_uploads: response.failed_uploads || 0,
          processing_time: response.processing_time || 1,
          results: response.results || [{
            filename: zipFileName,
            name: zipFileName,
            status: 'success',
            s3link: response.zip_url || '#'
          }]
        });
      }, 1000);
      
      // Process the response
      setResults({
        summary: `Successfully processed ZIP file with ${response.total_files || successfulFiles} files`,
        processingTime: '< 1 min',
        files: response.results || [{
          name: zipFileName,
          status: 'success',
          s3link: response.zip_url || '#',
          size: `${(file.size / 1024 / 1024).toFixed(2)}MB`
        }]
      });

    } catch (error) {
      console.error('ZIP upload failed:', error);
      AlertService.showError('ZIP file upload failed! Please try again.');
      
      setResults({
        summary: 'ZIP upload failed',
        processingTime: '< 1 min',
        files: [{
          name: zipFileName,
          status: 'error',
          s3link: '#',
          size: '0MB'
        }]
      });
    } finally {
      setLoading(false);
      AlertService.closeProgress();
    }
  };

  const handleUploadDrive = async () => {
    if (!driveUrl) return;

    setLoading(true);
    setProgress(0);
    
    // Show progress modal
    AlertService.showUploadProgress('Processing Google Drive', 'Fetching files from Google Drive folder...');

    try {
      // Simulate progress update
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const response = await apiService.uploadFromGoogleDrive(driveUrl);
      
      clearInterval(progressInterval);
      setProgress(100);
      
      // Show success notification
      const successfulFiles = response.successful_uploads || response.file_count || 0;
      AlertService.showSuccess(`Google Drive folder processed! ${successfulFiles} files uploaded.`);
      
      // Show detailed results modal
      setTimeout(() => {
        AlertService.showUploadResults({
          total_files: response.total_files || successfulFiles,
          successful_uploads: response.successful_uploads || successfulFiles,
          failed_uploads: response.failed_uploads || 0,
          processing_time: response.processing_time || 2,
          results: response.results || response.drive_files || [{
            filename: 'Google Drive Folder',
            name: 'Google Drive Folder',
            status: 'success',
            s3link: response.folder_url || driveUrl
          }]
        });
      }, 1000);
      
      // Process the response
      setResults({
        summary: `Successfully processed Google Drive folder with ${response.total_files || successfulFiles} files`,
        processingTime: '< 1 min',
        files: response.results || response.drive_files || [{
          name: 'Google Drive Folder',
          status: 'success',
          s3link: response.folder_url || driveUrl,
          size: 'Unknown'
        }]
      });

    } catch (error) {
      console.error('Google Drive upload failed:', error);
      AlertService.showError('Google Drive upload failed! Please check the folder URL.');
      
      setResults({
        summary: 'Google Drive upload failed',
        processingTime: '< 1 min',
        files: [{
          name: 'Google Drive Folder',
          status: 'error',
          s3link: '#',
          size: 'Unknown'
        }]
      });
    } finally {
      setLoading(false);
      AlertService.closeProgress();
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Tab Navigation */}
      <div id="tab-navigation" className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6" role="tablist">
            <button 
              onClick={() => setActiveTab('multiple')}
              className={`py-4 px-2 text-sm font-medium border-b-2 border-transparent hover:text-blue-600 hover:border-gray-300 focus:outline-none focus:text-blue-600 focus:border-blue-600 ${
                activeTab === 'multiple' ? 'text-blue-600 border-blue-600' : 'text-gray-500'
              }`}
              data-tab="multiple"
            >
              <Images className="w-4 h-4 inline mr-2" />
              Multiple Images
            </button>
            <button
  onClick={() => setActiveTab('single')}
  className={`py-4 px-2 text-sm font-medium border-b-2 border-transparent hover:text-blue-600 hover:border-gray-300 focus:outline-none focus:text-blue-600 focus:border-blue-600 ${
    activeTab === 'single' ? 'text-blue-600 border-blue-600' : 'text-gray-500'
  }`}
  data-tab="single"
>
  <UploadIcon className="w-4 h-4 inline mr-2" />
  Single Image
</button>
            <button 
              onClick={() => setActiveTab('zip')}
              className={`py-4 px-2 text-sm font-medium border-b-2 border-transparent hover:text-blue-600 hover:border-gray-300 focus:outline-none focus:text-blue-600 focus:border-blue-600 ${
                activeTab === 'zip' ? 'text-blue-600 border-blue-600' : 'text-gray-500'
              }`}
              data-tab="zip"
            >
              <Archive className="w-4 h-4 inline mr-2" />
              ZIP File
            </button>
            <button 
              onClick={() => setActiveTab('drive')}
              className={`py-4 px-2 text-sm font-medium border-b-2 border-transparent hover:text-border-gray-300 focus:outline-none focus:text-blue-600 focus:border-blue-600 ${
                activeTab === 'drive' ? 'text-blue-600 border-blue-600' : 'text-gray-500'
              }`}
              data-tab="drive"
            >
              <Cloud className="w-4 h-4 inline mr-2" />
              Google Drive Folder
            </button>
          </nav>
        </div>

        {/* Multiple Images Tab */}
        <div id="multiple-tab" className={`p-6 ${activeTab === 'multiple' ? 'block' : 'hidden'}`}>
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Upload Multiple Images</h3>
              <p className="text-gray-600 text-sm">Select multiple JPEG, JPG, or PNG files for face detection processing.</p>
            </div>
            
            <div 
              className="file-drop-zone border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-gray-400 transition-colors"
              onClick={() => document.getElementById('multiple-files').click()}
            >
              <UploadIcon className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <h4 className="text-lg font-medium text-gray-900 mb-2">Drop files here or click to browse</h4>
              <p className="text-gray-600 text-sm">Supports JPEG, JPG, PNG files up to 10MB each</p>
              <input 
                type="file" 
                id="multiple-files" 
                multiple 
                accept=".jpg,.jpeg,.png" 
                className="hidden"
                onChange={handleFileSelect}
              />
            </div>

            {selectedFiles.length > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center">
                  <svg className="w-5 h-5 text-blue-600 mr-2" fill="currentColor" viewBox="0 0 512 512">
                    <path d="M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM216 336h24V272H216c-13.3 0-24-10.7-24-24s10.7-24 24-24h48c13.3 0 24 10.7 24 24v88h8c13.3 0 24 10.7 24 24s-10.7 24-24 24H216c-13.2 0-24-10.7-24-24s10.7-24 24-24zm40-208a32 32 0 1 1 0 64 32 32 0 1 1 0-64z"/>
                  </svg>
                  <span className="text-blue-800 font-medium">
                    {selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''} selected
                  </span>
                </div>
                <p className="text-blue-700 text-sm mt-1">
                  Files will be uploaded
                </p>
              </div>
            )}

            <button 
              onClick={handleUploadMultiple}
              disabled={selectedFiles.length === 0}
              className="w-full bg-green-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2 disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              <UploadIcon className="w-5 h-5 inline mr-2" />
              Upload Images
            </button>
          </div>
        </div>

        {/* Single Image Tab */}
<div id="single-tab" className={`p-6 ${activeTab === 'single' ? 'block' : 'hidden'}`}>
  <div className="space-y-6">
    <div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">Upload Single Image</h3>
      <p className="text-gray-600 text-sm">Select a single JPEG, JPG, or PNG file for face detection processing.</p>
    </div>
    <div
      className="file-drop-zone border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-gray-400 transition-colors"
      onClick={() => document.getElementById('single-file').click()}
    >
      <UploadIcon className="w-12 h-12 mx-auto text-gray-400 mb-4" />
      <h4 className="text-lg font-medium text-gray-900 mb-2">Drop file here or click to browse</h4>
      <p className="text-gray-600 text-sm">Supports JPEG, JPG, PNG files up to 10MB</p>
      <input
        type="file"
        id="single-file"
        accept=".jpg,.jpeg,.png"
        className="hidden"
        onChange={handleSingleFileSelect}
      />
    </div>
    {selectedSingleFile && (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center">
          <svg className="w-5 h-5 text-blue-600 mr-2" fill="currentColor" viewBox="0 0 512 512">
            <path d="M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM216 336h24V272H216c-13.3 0-24-10.7-24-24s10.7-24 24-24h48c13.3 0 24 10.7 24 24v88h8c13.3 0 24 10.7 24 24s-10.7 24-24 24H216c-13.2 0-24-10.7-24-24s10.7-24 24-24zm40-208a32 32 0 1 1 0 64 32 32 0 1 1 0-64z"/>
          </svg>
          <span className="text-blue-800 font-medium">
            File selected: {selectedSingleFile.name}
          </span>
        </div>
        <p className="text-blue-700 text-sm mt-1">
          File will be uploaded
        </p>
      </div>
    )}
    <button
      onClick={handleUploadSingle}
      disabled={!selectedSingleFile}
      className="w-full bg-green-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2 disabled:bg-gray-300 disabled:cursor-not-allowed"
    >
      <UploadIcon className="w-5 h-5 inline mr-2" />
      Upload Single Image
    </button>
  </div>
</div>

        {/* ZIP File Tab */}
        <div id="zip-tab" className={`p-6 ${activeTab === 'zip' ? 'block' : 'hidden'}`}>
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Upload ZIP Archive</h3>
              <p className="text-gray-600 text-sm">Upload a ZIP file containing images. Valid images will be automatically extracted.</p>
            </div>
            
            <div 
              className="file-drop-zone border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-gray-400 transition-colors"
              onClick={() => document.getElementById('zip-file').click()}
            >
              <svg className="w-12 h-12 mx-auto text-gray-400 mb-4" fill="currentColor" viewBox="0 0 384 512">
                <path d="M64 0C28.7 0 0 28.7 0 64V448c0 35.3 28.7 64 64 64H320c35.3 0 64-28.7 64-64V160H256c-17.7 0-32-14.3-32-32V0H64z"/>
              </svg>
              <h4 className="text-lg font-medium text-gray-900 mb-2">Drop ZIP file here or click to browse</h4>
              <p className="text-gray-600 text-sm">ZIP archive up to 50MB containing JPEG, JPG, PNG files</p>
              <input 
                type="file" 
                id="zip-file" 
                accept=".zip" 
                className="hidden"
                onChange={handleZipSelect}
              />
            </div>

            {zipFileName && (
              <div id="zip-info" className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center">
                  <svg className="w-5 h-5 text-blue-600 mr-2" fill="currentColor" viewBox="0 0 512 512">
                    <path d="M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM216 336h24V272H216c-13.3 0-24-10.7-24-24s10.7-24 24-24h48c13.3 0 24 10.7 24 24v88h8c13.3 0 24 10.7 24 24s-10.7 24-24 24H216c-13.2 0-24-10.7-24-24s10.7-24 24-24zm40-208a32 32 0 1 1 0 64 32 32 0 1 1 0-64z"/>
                  </svg>
                  <span className="text-blue-800 font-medium">ZIP file selected:</span>
                </div>
                <p className="text-blue-700 text-sm mt-1">{zipFileName}</p>
              </div>
            )}

            <button 
              onClick={handleUploadZip}
              disabled={!zipFileName}
              className="w-full bg-green-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2 disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              <UploadIcon className="w-5 h-5 inline mr-2" />
              Upload ZIP Archive
            </button>
          </div>
        </div>

        {/* Google Drive Tab */}
        <div id="drive-tab" className={`p-6 ${activeTab === 'drive' ? 'block' : 'hidden'}`}>
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Google Drive Folder</h3>
              <p className="text-gray-600 text-sm">Enter a public Google Drive folder URL to process all images in the folder.</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <label htmlFor="drive-url" className="block text-sm font-medium text-gray-700 mb-2">Google Drive Folder URL</label>
                <div className="relative">
                  <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 512 512">
                    <path d="M339 314.9L175.4 32h161.2l163.6 282.9H339zm-137.5 23.6L120.9 480h310.5L512 338.5H201.5zM154.1 67.4L0 338.5 80.6 480 237 208.8 154.1 67.4z"/>
                  </svg>
                  <input 
                    type="url" 
                    id="drive-url" 
                    placeholder="https://drive.google.com/drive/folders/..."
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600 focus:border-blue-600"
                    value={driveUrl}
                    onChange={(e) => setDriveUrl(e.target.value)}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">Make sure the folder is publicly accessible</p>
              </div>
              
              <div id="url-validation" className="hidden"></div>
            </div>

            <button 
              onClick={handleUploadDrive}
              disabled={!driveUrl}
              className="w-full bg-green-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-600 focus:ring-offset-2 disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              <svg className="w-5 h-5 inline mr-2" fill="currentColor" viewBox="0 0 640 512">
                <path d="M144 480C64.5 480 0 415.5 0 336c0-62.8 40.2-116.2 96.2-135.9c-.1-2.7-.2-5.4-.2-8.1c0-88.4 71-160 160-160c59.3 0 111 32.2 138.7 80.2C409.9 102 428.3 96 448 96c53 0 96 43 96 96c0 12.2-2.3 23.8-6.4 34.6C596 238.4 640 290.1 640 352c0 70.7-57.3 128-128 128H144zm79-217c-9.4 9.4-9.4 24.6 0 33.9s24.6 9.4 33.9 0l39-39V392c0 13.3 10.7 24 24 24s24-10.7 24-24V257.9l39 39c9.4 9.4 24.6 9.4 33.9 0s9.4-24.6 0-33.9l-80-80c-9.4-9.4-24.6-9.4-33.9 0l-80 80z"/>
              </svg>
              Fetch and Upload Images
            </button>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div id="loading-section" className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
          <div className="flex flex-col items-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <h3 className="text-lg font-semibold text-gray-900">Processing Images...</h3>
            <p className="text-gray-600">Please wait while we upload and process your images.</p>
            
            <div className="w-full max-w-md bg-gray-200 rounded-full h-2">
              <div id="progress-bar" className="bg-green-600 h-2 rounded-full transition-all duration-300" style={{width: `${progress}%`}}></div>
            </div>
            <p className="text-sm text-gray-500">{progress}% complete</p>
          </div>
        </div>
      )}

      {/* Results Section */}
      {results && (
        <div id="results-section" className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Upload Results</h3>
                <p className="text-gray-600 text-sm mt-1">{results.summary}</p>
              </div>
             
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">File Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">S3 Link</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Size</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {results.files.map((file, index) => (
                  <tr key={index}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{file.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        file.status === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {file.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600">
                      <a href={file.s3link} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        View File
                      </a>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{file.size}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div className="p-6 border-t border-gray-200">
            <button 
              onClick={() => {
                setLoading(false);
                setResults(null);
                setSelectedFiles([]);
                setZipFileName('');
                setDriveUrl('');
                setProgress(0);
              }}
              className="bg-gray-100 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-300"
            >
              <ChevronLeft className="w-4 h-4 inline mr-2" />
              Upload More Images
            </button>
          </div>
        </div>
      )}
    </main>
  );
};

export default Upload;