import Swal from 'sweetalert2';
import { CheckCircle, XCircle, AlertTriangle, Info, CircleCheck, X as XIcon } from 'lucide-react';

class AlertService {
  // Success toast notification
  static showSuccess(message) {
    Swal.fire({
      title: 'Success!',
      text: message,
      icon: 'success',
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
      background: '#10b981',
      color: '#ffffff',
      iconColor: '#ffffff'
    });
  }

  // Error toast notification
  static showError(message) {
    Swal.fire({
      title: 'Error!',
      text: message,
      icon: 'error',
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 5000,
      timerProgressBar: true,
      background: '#ef4444',
      color: '#ffffff',
      iconColor: '#ffffff'
    });
  }

  // Warning toast notification
  static showWarning(message) {
    Swal.fire({
      title: 'Warning!',
      text: message,
      icon: 'warning',
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 4000,
      timerProgressBar: true,
      background: '#f59e0b',
      color: '#ffffff',
      iconColor: '#ffffff'
    });
  }

  // Info toast notification
  static showInfo(message) {
    Swal.fire({
      title: 'Info',
      text: message,
      icon: 'info',
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
      background: '#3b82f6',
      color: '#ffffff',
      iconColor: '#ffffff'
    });
  }

  // Upload progress modal
  static showUploadProgress(title, message) {
    return Swal.fire({
      title: title,
      text: message,
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => {
        Swal.showLoading();
      }
    });
  }

  // Close progress modal
  static closeProgress() {
    Swal.close();
  }

  // Success modal with custom content
  static showSuccessModal(title, message, confirmButtonText = 'OK') {
    return Swal.fire({
      title: title,
      text: message,
      icon: 'success',
      confirmButtonText: confirmButtonText,
      confirmButtonColor: '#10b981'
    });
  }

  // Error modal with custom content
  static showErrorModal(title, message, confirmButtonText = 'OK') {
    return Swal.fire({
      title: title,
      text: message,
      icon: 'error',
      confirmButtonText: confirmButtonText,
      confirmButtonColor: '#ef4444'
    });
  }

  // Confirmation dialog
  static showConfirm(title, message, confirmButtonText = 'Yes', cancelButtonText = 'No') {
    return Swal.fire({
      title: title,
      text: message,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: confirmButtonText,
      cancelButtonText: cancelButtonText,
      confirmButtonColor: '#10b981',
      cancelButtonColor: '#6b7280'
    });
  }

  // Results modal with summary information only
  static showUploadResults(results) {
    const totalFiles = results.total_files || 0;
    const successful = results.successful_uploads || 0;
    const failed = results.failed_uploads || 0;

    let html = `
      <div class="text-center space-y-4">
        <div class="grid grid-cols-3 gap-4 text-sm">
          <div class="text-center">
            <div class="font-semibold text-gray-800">Total Files</div>
            <div class="text-xl font-bold text-gray-900 mt-1">${totalFiles}</div>
          </div>
          <div class="text-center">
            <div class="font-semibold text-green-600">Faces Detected</div>
            <div class="text-xl font-bold text-green-600 mt-1">${successful}</div>
          </div>
          <div class="text-center">
            <div class="font-semibold text-orange-600">No Face Found</div>
            <div class="text-xl font-bold text-orange-600 mt-1">${failed}</div>
          </div>
        </div>
      </div>
    `;

    return Swal.fire({
      title: 'Upload Complete',
      html: html,
      icon: successful > failed ? 'success' : failed > 0 ? 'warning' : 'info',
      confirmButtonText: 'OK',
      confirmButtonColor: '#3b82f6',
      width: '500px'
      });
    }

  // Similarity results modal with image gallery
  static showSimilarityResults(results) {
    const queryImage = results.query_image || 'Unknown';
    const matchCount = results.total_matches || 0;
    const threshold = results.threshold || 0.75;

    let html = `
      <div class="text-left space-y-4">
        <div class="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span class="font-semibold">Query Image:</span>
            <span class="ml-2 text-blue-600">${queryImage}</span>
          </div>
          <div>
            <span class="font-semibold">Threshold:</span>
            <span class="ml-2">${(threshold * 100).toFixed(0)}%</span>
          </div>
          <div>
            <span class="font-semibold">Results Found:</span>
            <span class="ml-2 text-green-600 font-bold">${matchCount}</span>
          </div>
          <div>
            <span class="font-semibold">Threshold Range:</span>
            <span class="ml-2">75%</span>
          </div>
        </div>
    `;

    // Show top matches
    if (results.similar_faces && results.similar_faces.length > 0) {
      html += `
        <div class="mt-4">
          <h4 class="font-semibold mb-3">Similar Faces Found:</h4>
          <div class="grid grid-cols-1 gap-2 max-h-96 overflow-y-auto bg-gray-50 p-3 rounded">
      `;
      
      results.similar_faces.slice(0, 10).forEach((face, index) => {
        const similarity = face.similarity_score || face.score || 0;
        const similarityPercent = (similarity * 100).toFixed(1);
        const similarityColor = similarity > 0.8 ? 'text-green-600' : similarity > 0.7 ? 'text-orange-600' : 'text-red-600';
        
        html += `
          <div class="flex justify-between items-center text-xs bg-white p-2 rounded shadow-sm">
            <div class="flex-1">
              <span class="font-medium">${index + 1}. ${face.filename || face.name || 'Face ' + (index + 1)}</span>
              ${face.s3_url ? `
                <br>
                <a href="${face.s3_url}" target="_blank" class="text-blue-600 hover:underline text-xs">
                  View Image
                </a>
              ` : ''}
            </div>
            <div class="text-right ml-2">
              <span class="${similarityColor} font-bold text-sm">
                ${similarityPercent}% match
              </span>
            </div>
          </div>
        `;
      });
      
      if (results.similar_faces.length > 10) {
        html += `
          <div class="text-center text-xs text-gray-500 mt-2">
            Showing top 10 results out of ${results.similar_faces.length} matches
          </div>
        `;
      }
      
      html += `
          </div>
        </div>
      `;
    }

    html += `
      </div>
    `;

    return Swal.fire({
      title: 'Similarity Search Results',
      html: html,
      icon: matchCount > 0 ? 'success' : 'info',
      confirmButtonText: 'OK',
      confirmButtonColor: '#3b82f6',
      width: '700px'
    });
  }
}

export default AlertService;
