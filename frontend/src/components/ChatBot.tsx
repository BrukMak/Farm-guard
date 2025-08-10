import React, { useState, useRef, useEffect } from 'react';
import { ChatHistoryItem, ChatResponse, PredictionResult } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

interface ChatBotProps {
  predictionResult?: PredictionResult;
  isVisible: boolean;
  onClose: () => void;
}

const ChatBot: React.FC<ChatBotProps> = ({ predictionResult, isVisible, onClose }) => {
  const [messages, setMessages] = useState<ChatHistoryItem[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatEnabled, setChatEnabled] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMethod, setRecordingMethod] = useState<'server' | 'server-en'>('server-en');
  const [recognition, setRecognition] = useState<any>(null);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [showLanguageChoice, setShowLanguageChoice] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Check if speech synthesis is supported
    if ('speechSynthesis' in window) {
      setSpeechSupported(true);
      
      // Debug: Log available voices
      const logVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        console.log('Available voices:', voices.map(v => ({
          name: v.name,
          lang: v.lang,
          default: v.default
        })));
        
        // Check for Amharic or similar voices
        const amharicVoices = voices.filter(v => 
          v.lang.includes('am') || 
          v.lang.includes('eth') ||
          v.name.toLowerCase().includes('amharic')
        );
        console.log('Amharic voices found:', amharicVoices);
      };
      
      if (window.speechSynthesis.getVoices().length > 0) {
        logVoices();
      } else {
        window.speechSynthesis.onvoiceschanged = () => {
          logVoices();
          window.speechSynthesis.onvoiceschanged = null;
        };
      }
    }

    // No Web Speech API setup needed - using server-side speech recognition only
  }, []);

  useEffect(() => {
    if (isVisible) {
      checkChatHealth();
      if (predictionResult && messages.length === 0) {
        // Add welcome message with context
        const welcomeMessage: ChatHistoryItem = {
          id: Date.now().toString(),
          type: 'assistant',
          content: `🛡️ **Farm Guard AI** here! I see you just analyzed an image and detected **${predictionResult.predicted_disease}**. 

I'm here to help you with:
• Treatment recommendations for this condition
• Prevention strategies 
• Organic vs chemical treatment options
• General farming questions

🌍 **Language Support**: You can ask me in English or Amharic (አማርኛ)

What would you like to know?`,
          timestamp: new Date(),
          context: predictionResult
        };
        setMessages([welcomeMessage]);
      } else if (messages.length === 0) {
        // Add general welcome message
        const welcomeMessage: ChatHistoryItem = {
          id: Date.now().toString(),
          type: 'assistant',
          content: `🛡️ **Farm Guard AI** ready to help! 

I'm your agricultural expert assistant. Ask me about:
• Crop disease identification & treatment
• Farming best practices  
• Soil health & nutrition
• Pest management
• Seasonal farming advice

🌍 **Language Support**: You can chat with me in English or Amharic (አማርኛ)

How can I assist your farming today?`,
          timestamp: new Date()
        };
        setMessages([welcomeMessage]);
      }
    }
  }, [isVisible, predictionResult]);

  const checkChatHealth = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/chat/health`);
      const data = await response.json();
      setChatEnabled(data.chat_available);
    } catch (error) {
      console.error('Failed to check chat health:', error);
      setChatEnabled(false);
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading || !chatEnabled) return;

    const userMessage: ChatHistoryItem = {
      id: Date.now().toString(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: inputMessage,
          prediction_context: predictionResult
        }),
      });

      const chatResponse: ChatResponse = await response.json();

      if (chatResponse.success) {
        const assistantMessage: ChatHistoryItem = {
          id: (Date.now() + 1).toString(),
          type: 'assistant',
          content: chatResponse.response,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, assistantMessage]);
      } else {
        throw new Error(chatResponse.error || 'Failed to get response');
      }
    } catch (error) {
      const errorMessage: ChatHistoryItem = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: '🚫 Sorry, I\'m having trouble right now. Please try again later or check your internet connection.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatMessage = (content: string) => {
    // Simple markdown-like formatting for bold text
    return content.split('**').map((part, index) => 
      index % 2 === 1 ? <strong key={index}>{part}</strong> : part
    );
  };

  const speakMessage = async (messageId: string, content: string) => {
    if (!speechSupported) return;
    
    // Stop any currently speaking message
    if (speakingMessageId) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
    }

    // Clean the content for speech (remove markdown and emojis for better speech)
    let cleanContent = content
      .replace(/\*\*(.*?)\*\*/g, '$1') // Remove bold markdown
      .replace(/🛡️|🌾|🔍|🌱|☀️|📱|🟢|🔴|🌍|•/g, '') // Remove emojis
      .replace(/Farm Guard AI:/g, '') // Remove "Farm Guard AI:" prefix
      .trim();

    // Detect language
    const isAmharic = /[\u1200-\u137F]/.test(content); // Amharic Unicode range
    
    setSpeakingMessageId(messageId);

    // For now, use browser TTS for both languages
    // Cloud TTS can be enabled later with proper authentication
    const lang = isAmharic ? 'am-ET' : 'en-US';
    fallbackToWebSpeech(cleanContent, lang, messageId);
  };

  const fallbackToWebSpeech = (text: string, lang: string, messageId: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Wait for voices to load
    const setVoiceAndSpeak = () => {
      const voices = window.speechSynthesis.getVoices();
      
      if (lang === 'am-ET') {
        // Try to find the best voice for Amharic
        const amharicVoice = voices.find(voice => 
          voice.lang.includes('am') || 
          voice.lang.includes('eth') ||
          voice.name.toLowerCase().includes('amharic') ||
          voice.name.toLowerCase().includes('ethiopia')
        );
        
        if (amharicVoice) {
          utterance.voice = amharicVoice;
          console.log('Using Amharic voice:', amharicVoice.name);
        } else {
          // Fallback: try Arabic or other similar languages
          const fallbackVoice = voices.find(voice => 
            voice.lang.includes('ar') || 
            voice.lang.includes('he') ||
            voice.lang.includes('fa')
          );
          if (fallbackVoice) {
            utterance.voice = fallbackVoice;
            console.log('Using fallback voice:', fallbackVoice.name);
          }
        }
      } else {
        // English voice selection
        const englishVoice = voices.find(voice => 
          voice.lang.startsWith('en') && voice.default
        ) || voices.find(voice => voice.lang.startsWith('en'));
        
        if (englishVoice) {
          utterance.voice = englishVoice;
        }
      }
      
      utterance.lang = lang;
      utterance.rate = 0.8; // Slower for better pronunciation
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      utterance.onstart = () => {
        setSpeakingMessageId(messageId);
      };

      utterance.onend = () => {
        setSpeakingMessageId(null);
      };

      utterance.onerror = (event) => {
        console.error('Speech synthesis error:', event);
        setSpeakingMessageId(null);
      };

      window.speechSynthesis.speak(utterance);
    };

    // Check if voices are already loaded
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      setVoiceAndSpeak();
    } else {
      // Wait for voices to load
      window.speechSynthesis.onvoiceschanged = () => {
        setVoiceAndSpeak();
        window.speechSynthesis.onvoiceschanged = null; // Remove listener
      };
    }
  };

  const stopSpeaking = () => {
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
    }
  };

  const startRecording = async (method: 'server' | 'server-en' = recordingMethod) => {
    if (isRecording) return;

    try {
      setIsRecording(true);
      setRecordingMethod(method);
      console.log(`Starting ${method} recording...`);
      
      // Get microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Use MediaRecorder for server-side processing
      console.log('Using MediaRecorder for server-side speech recognition');
      
      // Try different MIME types for better compatibility
      let mimeType = 'audio/webm';
      if (!MediaRecorder.isTypeSupported('audio/webm')) {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          mimeType = 'audio/webm;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
          mimeType = 'audio/mp4';
        } else {
          mimeType = '';
        }
      }
      
      console.log('Using MIME type:', mimeType);
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
      const audioChunks: Blob[] = [];
      
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.push(event.data);
          console.log('Audio chunk received:', event.data.size, 'bytes');
        }
      };
      
      recorder.onstop = async () => {
        console.log('Recording stopped, processing', audioChunks.length, 'chunks');
        if (audioChunks.length > 0) {
          const audioBlob = new Blob(audioChunks, { type: recorder.mimeType });
          console.log('Created audio blob:', audioBlob.size, 'bytes');
          await processAudioBlob(audioBlob, method);
        } else {
          console.warn('No audio data recorded');
          alert('No audio was recorded. Please try again.');
        }
        stream.getTracks().forEach(track => track.stop());
        setIsRecording(false);
      };
      
      recorder.onerror = (event) => {
        console.error('MediaRecorder error:', event);
        setIsRecording(false);
        stream.getTracks().forEach(track => track.stop());
      };
      
      setMediaRecorder(recorder);
      recorder.start(1000); // Record in 1-second chunks
      
      // Auto-stop after 8 seconds (longer for better transcription)
      setTimeout(() => {
        if (recorder.state === 'recording') {
          console.log('Auto-stopping recording after 8 seconds');
          recorder.stop();
        }
      }, 8000);
      
    } catch (error) {
      console.error('Error starting recording:', error);
      setIsRecording(false);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (!isRecording) return;
    console.log('Manually stopping recording...', 'Method:', recordingMethod);
    
    // No web method to stop - using server-side only
    
    if ((recordingMethod === 'server' || recordingMethod === 'server-en') && mediaRecorder && mediaRecorder.state === 'recording') {
      console.log('Stopping MediaRecorder');
      try {
        mediaRecorder.stop();
      } catch (error) {
        console.error('Error stopping mediaRecorder:', error);
      }
    }
    
    // Always reset recording state
    setIsRecording(false);
  };

  const processAudioBlob = async (audioBlob: Blob, method: 'server' | 'server-en') => {
    try {
      console.log('Processing audio blob:', audioBlob.size, 'bytes, type:', audioBlob.type, 'method:', method);
      
      // Convert to WAV format if needed
      let processedBlob = audioBlob;
      
      if (!audioBlob.type.includes('wav')) {
        console.log('Converting audio to WAV format...');
        try {
          processedBlob = await convertToWav(audioBlob);
          console.log('Converted to WAV:', processedBlob.size, 'bytes');
        } catch (conversionError) {
          console.warn('WAV conversion failed, sending original:', conversionError);
          // Continue with original blob
        }
      }
      
      // Convert blob to base64
      const arrayBuffer = await processedBlob.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      let binary = '';
      for (let i = 0; i < uint8Array.length; i++) {
        binary += String.fromCharCode(uint8Array[i]);
      }
      const base64Audio = btoa(binary);
      console.log('Base64 audio length:', base64Audio.length);
      
      // Determine language based on method
      const language = method === 'server-en' ? 'en' : 'am';
      
      // Send to backend for transcription
      const response = await fetch(`${API_BASE_URL}/stt`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          audio_data: base64Audio,
          language: language
        }),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const sttResponse = await response.json();
      console.log('STT response:', sttResponse);
      
      if (sttResponse.success && sttResponse.text) {
        setInputMessage(sttResponse.text);
        console.log('Transcribed text:', sttResponse.text);
      } else {
        console.error('STT failed:', sttResponse.error);
        alert(`Could not understand ${language === 'am' ? 'Amharic' : 'English'} speech: ${sttResponse.error || 'Unknown error'}`);
      }
      
    } catch (error) {
      console.error('Error processing audio:', error);
      alert('Error processing speech. Please try again.');
    }
  };

  const convertToWav = async (audioBlob: Blob): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const fileReader = new FileReader();
      
      fileReader.onload = async () => {
        try {
          const arrayBuffer = fileReader.result as ArrayBuffer;
          const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
          
          // Convert to WAV
          const wavBlob = audioBufferToWav(audioBuffer);
          resolve(wavBlob);
        } catch (error) {
          reject(error);
        }
      };
      
      fileReader.onerror = reject;
      fileReader.readAsArrayBuffer(audioBlob);
    });
  };

  const audioBufferToWav = (buffer: AudioBuffer): Blob => {
    const numChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = 16;
    
    const bytesPerSample = bitDepth / 8;
    const blockAlign = numChannels * bytesPerSample;
    
    const samples = new Float32Array(buffer.length * numChannels);
    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < buffer.length; i++) {
        samples[i * numChannels + channel] = channelData[i];
      }
    }
    
    const dataLength = samples.length * bytesPerSample;
    const arrayBuffer = new ArrayBuffer(44 + dataLength);
    const view = new DataView(arrayBuffer);
    
    // WAV header
    const writeString = (offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };
    
    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataLength, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, format, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);
    writeString(36, 'data');
    view.setUint32(40, dataLength, true);
    
    // Convert samples to 16-bit PCM
    let offset = 44;
    for (let i = 0; i < samples.length; i++) {
      const sample = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(offset, sample * 0x7FFF, true);
      offset += 2;
    }
    
    return new Blob([arrayBuffer], { type: 'audio/wav' });
  };

  useEffect(() => {
    // Cleanup speech when chat is closed
    if (!isVisible && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
    }
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl h-[600px] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-600 to-green-600 text-white p-4 rounded-t-xl flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="text-2xl">🛡️</div>
            <div>
              <h3 className="text-lg font-semibold">Farm Guard AI Assistant</h3>
              <p className="text-sm opacity-90">
                {chatEnabled ? '🟢 Online' : '🔴 Offline'} • Expert Agricultural Guidance
              </p>
              <p className="text-xs opacity-75">
                🌍 Supports English & Amharic (አማርኛ)
                {speechSupported && ' • 🔊 Text-to-Speech'}
                {('mediaDevices' in navigator) && ' • 🎤 Voice Input'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 transition-colors duration-200 text-xl font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-white hover:bg-opacity-20"
          >
            ×
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] p-3 rounded-lg ${
                  message.type === 'user'
                    ? 'bg-teal-600 text-white'
                    : 'bg-white border border-gray-200 text-gray-800'
                }`}
              >
                <div className="text-sm">
                  {formatMessage(message.content)}
                </div>
                <div className={`flex items-center justify-between mt-1 ${
                  message.type === 'user' ? 'text-teal-100' : 'text-gray-500'
                }`}>
                  <span className="text-xs">
                    {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  
                  {/* Speech button for assistant messages */}
                  {message.type === 'assistant' && speechSupported && (
                    <button
                      onClick={() => {
                        if (speakingMessageId === message.id) {
                          stopSpeaking();
                        } else {
                          speakMessage(message.id, message.content);
                        }
                      }}
                      className={`ml-2 text-xs px-2 py-1 rounded transition-colors duration-200 ${
                        speakingMessageId === message.id
                          ? 'bg-red-100 text-red-600 hover:bg-red-200'
                          : 'bg-teal-100 text-teal-600 hover:bg-teal-200'
                      }`}
                      title={speakingMessageId === message.id ? 'Stop speaking' : 'Read aloud'}
                    >
                      {speakingMessageId === message.id ? '⏹️ Stop' : '🔊 Listen'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-200 text-gray-800 p-3 rounded-lg">
                <div className="flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-teal-600"></div>
                  <span className="text-sm">Farm Guard AI is thinking...</span>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-4 border-t border-gray-200">
          {!chatEnabled ? (
            <div className="text-center p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-700">
                🔧 Chat service is currently unavailable. Administrator needs to configure GEMINI_API_KEY.
              </p>
            </div>
          ) : (
            <>
              {/* Recording Status */}
              {isRecording && (
                <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center space-x-2 text-red-700">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                    <span className="text-sm font-medium">
                                          Recording in {recordingMethod === 'server-en' ? 'English' : 'Amharic'}... 
                    (Server Processing)
                    </span>
                  </div>
                </div>
              )}

              <div className="flex space-x-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={`Type or speak in ${recordingMethod === 'server-en' ? 'English' : 'Amharic'}...`}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none"
                disabled={isLoading || isRecording}
              />
              
              {/* Language Choice Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setShowLanguageChoice(!showLanguageChoice)}
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-all duration-200 text-sm font-medium"
                  disabled={isLoading || isRecording}
                  title="Choose speech language"
                >
                  {recordingMethod === 'server-en' ? '🇺🇸 EN' : '🇪🇹 አማ'}
                </button>
                
                {showLanguageChoice && (
                  <div className="absolute bottom-full right-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                    <button
                      onClick={() => {
                        setRecordingMethod('server-en');
                        setShowLanguageChoice(false);
                      }}
                      className={`block w-full text-left px-3 py-2 text-sm hover:bg-gray-100 ${
                        recordingMethod === 'server-en' ? 'bg-teal-50 text-teal-700' : 'text-gray-700'
                      }`}
                    >
                      🇺🇸 English
                    </button>
                    <button
                      onClick={() => {
                        setRecordingMethod('server');
                        setShowLanguageChoice(false);
                      }}
                      className={`block w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded-b-lg ${
                        recordingMethod === 'server' ? 'bg-teal-50 text-teal-700' : 'text-gray-700'
                      }`}
                    >
                      🇪🇹 አማርኛ
                    </button>
                  </div>
                )}
              </div>

              {/* Microphone Button */}
              <button
                onClick={isRecording ? stopRecording : () => startRecording()}
                className={`px-3 py-2 rounded-lg transition-all duration-200 font-medium ${
                  isRecording 
                    ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse' 
                    : 'bg-gradient-to-r from-teal-500 to-green-500 hover:from-teal-600 hover:to-green-600 text-white'
                }`}
                title={isRecording ? 'Stop recording' : `Record in ${recordingMethod === 'server-en' ? 'English' : 'Amharic'}`}
                disabled={isLoading}
              >
                {isRecording ? '⏹️' : '🎤'}
              </button>
              
              <button
                onClick={sendMessage}
                disabled={!inputMessage.trim() || isLoading || isRecording}
                className="bg-gradient-to-r from-teal-600 to-green-600 hover:from-teal-700 hover:to-green-700 disabled:from-gray-400 disabled:to-gray-400 text-white px-6 py-2 rounded-lg transition-all duration-200 font-medium"
              >
                {isLoading ? '⏳' : '📤'}
              </button>
            </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatBot; 