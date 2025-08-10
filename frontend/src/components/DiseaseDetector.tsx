import React, { useState } from 'react';

const DiseaseDetector: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    
    // Create image preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Introduction */}
      <div className="text-center space-y-6">
        <div className="space-y-4">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 leading-tight">
            🌾 Upload Your Crop Image
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Take a clear photo of your crop leaves and get instant AI-powered disease analysis. 
            Our Farm Guard system can identify <span className="font-semibold text-teal-600">20+ common crop diseases</span> with professional insights.
          </p>
        </div>
        
        {/* Quick Stats */}
        <div className="flex flex-wrap justify-center gap-6 text-sm">
          <div className="flex items-center space-x-2 text-gray-600">
            <span className="text-teal-500">⚡</span>
            <span>Instant Analysis</span>
          </div>
          <div className="flex items-center space-x-2 text-gray-600">
            <span className="text-green-500">🎯</span>
            <span>20+ Diseases</span>
          </div>
          <div className="flex items-center space-x-2 text-gray-600">
            <span className="text-blue-500">📱</span>
            <span>Mobile Friendly</span>
          </div>
        </div>
      </div>

      {/* Upload Section */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        {!imagePreview ? (
          <>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              📸 Upload Crop Image
            </h3>
            
            <div
              className="border-2 border-dashed border-teal-300 rounded-lg p-8 text-center cursor-pointer hover:border-teal-500 hover:bg-teal-50 transition-all duration-300"
              onClick={() => document.getElementById('file-input')?.click()}
            >
              <div className="space-y-4">
                <div className="text-6xl">🌾</div>
                <div>
                  <p className="text-xl font-medium text-gray-700 mb-2">
                    Upload your crop photo
                  </p>
                  <p className="text-gray-500">
                    Drag and drop an image here, or click to browse
                  </p>
                </div>
                <div className="text-sm text-gray-400">
                  Supports: JPEG, PNG, WebP • Max size: 10MB
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Compact Upload Area (after image selected) */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">
                🖼️ Selected Image
              </h3>
              <button
                onClick={() => document.getElementById('file-input')?.click()}
                className="text-sm text-teal-600 hover:text-teal-700 font-medium transition-colors duration-200"
              >
                📝 Change Photo
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Image Preview - Larger on mobile, smaller on desktop */}
              <div className="md:col-span-2">
                <div className="relative group">
                  <img
                    src={imagePreview}
                    alt="Selected crop"
                    className="w-full h-64 md:h-80 object-cover rounded-lg shadow-md transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all duration-300 rounded-lg"></div>
                </div>
              </div>
              
              {/* Action Panel */}
              <div className="space-y-4">
                <div className="bg-gradient-to-br from-teal-50 to-green-50 p-4 rounded-lg border border-teal-200">
                  <h4 className="text-sm font-semibold text-teal-800 mb-2">
                    ✅ Image Ready
                  </h4>
                  <p className="text-xs text-gray-600 mb-3">
                    Your crop image has been uploaded successfully. Click analyze to detect potential diseases.
                  </p>
                  
                  <button className="w-full bg-gradient-to-r from-teal-600 to-green-600 hover:from-teal-700 hover:to-green-700 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl">
                    🔍 Analyze Disease
                  </button>
                </div>
                
                <button 
                  onClick={() => {
                    setSelectedFile(null);
                    setImagePreview(null);
                  }}
                  className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2 px-4 rounded-lg transition-colors duration-200 text-sm"
                >
                  🔄 Start Over
                </button>
                
                {/* Quick Stats */}
                <div className="bg-gray-50 p-3 rounded-lg text-xs text-gray-600">
                  <div className="flex justify-between mb-1">
                    <span>File:</span>
                    <span className="font-medium">{selectedFile?.name.length && selectedFile.name.length > 15 ? `${selectedFile.name.substring(0, 15)}...` : selectedFile?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Size:</span>
                    <span className="font-medium">{selectedFile ? (selectedFile.size / 1024 / 1024).toFixed(1) : '0'}MB</span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        <input
          id="file-input"
          type="file"
          accept="image/*"
          onChange={handleFileInput}
          className="hidden"
        />
      </div>

      {/* Tips Section */}
      <div className="bg-gradient-to-br from-teal-50 via-green-50 to-emerald-50 rounded-xl shadow-lg p-6 border border-teal-200">
        <div className="flex items-center space-x-2 mb-4">
          <div className="text-2xl">🛡️</div>
          <h3 className="text-lg font-semibold text-teal-800">
            Farm Guard Pro Tips
          </h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div className="flex items-start space-x-3 p-3 bg-white bg-opacity-50 rounded-lg">
              <span className="text-xl">☀️</span>
              <div>
                <h4 className="font-medium text-gray-800">Good Lighting</h4>
                <p className="text-sm text-gray-600">Take photos in natural daylight for best results</p>
              </div>
            </div>
            
            <div className="flex items-start space-x-3 p-3 bg-white bg-opacity-50 rounded-lg">
              <span className="text-xl">🎯</span>
              <div>
                <h4 className="font-medium text-gray-800">Focus on Symptoms</h4>
                <p className="text-sm text-gray-600">Target affected leaves or diseased plant parts</p>
              </div>
            </div>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-start space-x-3 p-3 bg-white bg-opacity-50 rounded-lg">
              <span className="text-xl">📸</span>
              <div>
                <h4 className="font-medium text-gray-800">Clear & Sharp</h4>
                <p className="text-sm text-gray-600">Ensure images are crisp and not blurry</p>
              </div>
            </div>
            
            <div className="flex items-start space-x-3 p-3 bg-white bg-opacity-50 rounded-lg">
              <span className="text-xl">🍃</span>
              <div>
                <h4 className="font-medium text-gray-800">Multiple Angles</h4>
                <p className="text-sm text-gray-600">Include several leaves showing symptoms</p>
              </div>
            </div>
          </div>
        </div>
        
        <div className="mt-4 p-3 bg-white bg-opacity-60 rounded-lg border border-teal-300">
          <p className="text-sm text-teal-700 text-center">
            <strong>📱 Mobile Tip:</strong> Hold your phone steady and tap to focus before taking the photo
          </p>
        </div>
      </div>
    </div>
  );
};

export default DiseaseDetector; 