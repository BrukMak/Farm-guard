# 🤖 Farm Guard AI Chatbot Setup

## 📋 Requirements

To enable the chatbot feature, you need a **Google Gemini API key**.

## 🔑 Getting Your Gemini API Key

1. **Go to Google AI Studio**: https://aistudio.google.com/app/apikey
2. **Sign in** with your Google account
3. **Click "Create API Key"**
4. **Copy the generated API key**

## ⚙️ Configuration

### Backend Setup

1. **Navigate to the backend directory**:
   ```bash
   cd backend
   ```

2. **Set the environment variable**:
   
   **On macOS/Linux**:
   ```bash
   export GEMINI_API_KEY="your-api-key-here"
   ```
   
   **On Windows**:
   ```cmd
   set GEMINI_API_KEY=your-api-key-here
   ```
   
   **Or create a `.env` file** in the `backend/` directory:
   ```
   GEMINI_API_KEY=your-api-key-here
   ```

3. **Install the new dependency**:
   ```bash
   pip install google-generativeai
   ```

4. **Restart the backend**:
   ```bash
   python main.py
   ```

## 🧪 Testing

1. **Check chat health**: Visit http://localhost:8000/chat/health
2. **You should see**: `"chat_available": true`

## 💰 Pricing

**Google Gemini 2.0 Flash** is very affordable:
- **Input**: $0.15 per 1M tokens
- **Output**: $0.60 per 1M tokens
- **Free tier**: 15 requests per minute

A typical farming chat conversation costs less than **$0.01**.

## ✨ Features

Once configured, farmers can:
- 🔍 **Ask questions about detected diseases**
- 🌱 **Get treatment recommendations**  
- 🛡️ **Learn prevention strategies**
- 🌾 **Receive personalized farming advice**
- ☀️ **Get seasonal farming tips**

## 🚨 Troubleshooting

**Chat button shows "Offline"**:
- Check if `GEMINI_API_KEY` is set correctly
- Restart the backend server
- Verify API key is valid at Google AI Studio

**Chat responses are slow**:
- Normal for first request (model initialization)
- Subsequent responses should be faster

**Error messages in chat**:
- Check backend logs for detailed error information
- Ensure internet connection is stable 