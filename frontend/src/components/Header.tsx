import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="bg-white shadow-lg border-b border-gray-200">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="text-4xl">🌾</div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-800">
                Crop Disease Detection
              </h1>
              <p className="text-gray-600 text-sm md:text-base">
                AI-powered disease identification for farmers
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-2 px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span>Ready</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header; 