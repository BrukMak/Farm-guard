# 🌾 Crop Disease Detection - Full Stack Application

A modern, full-stack web application for AI-powered crop disease detection using React + TypeScript frontend and FastAPI backend.

## 🏗️ Project Structure

```
UN Hackathon/
├── backend/                 # FastAPI backend
│   ├── main.py             # Main FastAPI application
│   └── requirements.txt    # Python dependencies
├── frontend/               # React TypeScript frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── services/       # API services
│   │   ├── types/          # TypeScript definitions
│   │   └── App.tsx         # Main App component
│   ├── public/
│   ├── package.json        # Node.js dependencies
│   └── tailwind.config.js  # Tailwind CSS config
└── README.md
```

## 🚀 Quick Start

### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Create virtual environment:**
   ```bash
   python3 -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install Python dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Start the FastAPI server:**
   ```bash
   python main.py
   ```
   
   Backend will be available at: `http://localhost:8000`

### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install Node.js dependencies:**
   ```bash
   npm install
   ```

3. **Start the React development server:**
   ```bash
   npm start
   ```
   
   Frontend will be available at: `http://localhost:3000`

## 🌟 Features

### Frontend (React + TypeScript + Tailwind CSS)
- **Modern UI/UX**: Beautiful, responsive design with Tailwind CSS
- **Drag & Drop Upload**: Intuitive image upload interface
- **Real-time Status**: Live backend connectivity indicator
- **Mobile Responsive**: Works perfectly on phones and tablets
- **TypeScript**: Type-safe development with full IntelliSense
- **Component Architecture**: Modular, reusable React components

### Backend (FastAPI + TensorFlow)
- **High Performance**: FastAPI for maximum speed and efficiency
- **AI Model**: MobileNetV2-based disease classification
- **RESTful API**: Clean, documented API endpoints
- **CORS Enabled**: Cross-origin requests supported
- **Health Monitoring**: System health and model status endpoints
- **Error Handling**: Robust error handling and validation

### AI Capabilities
- **20+ Diseases**: Supports detection of 20+ common crop diseases
- **Confidence Scoring**: Provides confidence levels for predictions
- **Top-3 Results**: Shows top 3 most likely diseases
- **Transfer Learning**: Uses pre-trained MobileNetV2 for feature extraction

## 📱 User Experience

### Upload Flow
1. **Drag & Drop**: Drag image files directly onto the upload area
2. **Click to Browse**: Traditional file picker interface
3. **Image Preview**: See uploaded image before analysis
4. **Real-time Analysis**: Get results in 2-5 seconds

### Results Display
- **Primary Prediction**: Main disease classification with confidence
- **Confidence Visualization**: Progress bar showing certainty level
- **Top Predictions**: Ranked list of possible diseases
- **Actionable Advice**: Next steps and recommendations
- **Model Information**: Technical details about the AI model

## 🛠️ API Endpoints

### Core Endpoints
- `GET /` - API information and status
- `POST /predict` - Upload image for disease detection
- `GET /health` - System health check
- `GET /diseases` - List supported diseases
- `GET /docs` - Interactive API documentation

### Example Usage
```bash
# Health check
curl http://localhost:8000/health

# Disease prediction
curl -X POST "http://localhost:8000/predict" \
     -H "Content-Type: multipart/form-data" \
     -F "file=@crop_image.jpg"
```

## 🎯 Supported Diseases

The model can detect these crop conditions:
- Healthy crops
- Bacterial Blight
- Brown Spot
- Leaf Blast
- Tungro
- Hispa
- Late Blight
- Early Blight
- Septoria Leaf Spot
- Yellow Leaf Curl Virus
- Mosaic Virus
- Leaf Mold
- Target Spot
- Powdery Mildew
- Anthracnose
- Rust
- Scab
- Black Rot
- Fire Blight

## 🔧 Development

### Backend Development
```bash
cd backend
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Development
```bash
cd frontend
npm install
npm start
```

### Building for Production
```bash
# Frontend
cd frontend
npm run build

# Backend
cd backend
pip install -r requirements.txt
python main.py
```

## 📊 Performance

- **Prediction Time**: 2-5 seconds per image
- **Model Size**: ~50MB (MobileNetV2 base)
- **Memory Usage**: ~200MB RAM
- **Supported Formats**: JPEG, PNG, WebP
- **Max File Size**: 10MB per image

## 🌍 Use Cases

- **Farmers**: Quick disease identification in the field
- **Agricultural Extension Workers**: Professional crop assessment
- **Agricultural Students**: Learning tool for disease identification
- **Researchers**: Disease pattern analysis and monitoring
- **Mobile Apps**: Integration into larger farming applications

## 🔮 Future Features

- **User Authentication**: Login and history tracking
- **Disease Database**: Detailed information about each disease
- **Treatment Recommendations**: Specific treatment suggestions
- **Weather Integration**: Environmental factor analysis
- **Multi-language Support**: Localization for global use
- **Offline Mode**: Local model for areas with poor connectivity

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is open-source and available for educational and research purposes.

## 🆘 Troubleshooting

### Backend Issues
- **Model loading fails**: Check TensorFlow installation
- **Port already in use**: Change port in `main.py`
- **Import errors**: Verify virtual environment activation

### Frontend Issues
- **Build fails**: Ensure Node.js 16+ is installed
- **API connection fails**: Check backend URL in `services/api.ts`
- **Styling issues**: Verify Tailwind CSS configuration

### Performance Issues
- **Slow predictions**: Check available RAM and CPU
- **Large file uploads**: Compress images before upload
- **Network timeouts**: Check internet connectivity

---

**Built with ❤️ for farmers and agricultural professionals worldwide 🌾** # Farm-guard
