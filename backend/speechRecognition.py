import tkinter as tk
import speech_recognition as sr
import threading
import pyaudio
import wave

# Create a recognizer instance
r = sr.Recognizer()

# Variables to store the audio segments and transcription
audio_segments = []
transcription = ""

# Function to perform speech recognition
def perform_speech_recognition():
    global audio_segments, transcription

    # Update the status label to display "Transcribing"
    status_label.config(text="Transcribing...")

    audio_data = b''.join(audio_segments)
    with wave.open("temp.wav", 'wb') as audio_file:
        audio_file.setnchannels(1)
        audio_file.setsampwidth(p.get_sample_size(pyaudio.paInt16))
        audio_file.setframerate(16000)
        audio_file.writeframes(audio_data)
``
    try:
        # Recognize speech using the Google Speech Recognition API
        audio = sr.AudioFile("temp.wav")
        with audio as source:
            audio_data = r.record(source)
        transcription = r.recognize_google(audio_data, language="am-ET")
        print("Transcription:", transcription)
        transcription_label.config(text="Transcription: " + transcription)

    except sr.UnknownValueError:
        print("Speech recognition could not understand audio.")
        transcription_label.config(text="Speech recognition could not understand audio.")

    except sr.RequestError as e:
        print("Could not request results from Google Speech Recognition service; {0}".format(e))
        transcription_label.config(text="Could not request results from Google Speech Recognition service.")

    # Enable the Start button and clear the status label
    start_button.config(state=tk.NORMAL)
    status_label.config(text="")

# Audio recording function
def record_audio():
    global audio_segments, p

    # Clear the previous audio recording
    audio_segments.clear()

    print("Recording started...")

    # Create a new PyAudio instance
    p = pyaudio.PyAudio()

    # Set the microphone as the audio source
    stream = p.open(format=pyaudio.paInt16, channels=1, rate=16000, input=True, frames_per_buffer=1024)

    # Start recording and append audio segments for three seconds
    for _ in range(0, int(16000 / 1024 * 3)):
        audio_segment = stream.read(1024)
        audio_segments.append(audio_segment)

    # Stop and close the audio stream
    stream.stop_stream()
    stream.close()
    p.terminate()

    # Create a new thread for speech recognition
    t = threading.Thread(target=perform_speech_recognition)
    t.start()

# Start button click event handler
def start_recording():
    # Clear the previous transcription
    transcription_label.config(text="Transcription: ")

    # Disable the Start button and update the status label
    start_button.config(state=tk.DISABLED)
    status_label.config(text="Listening...")

    # Create a new thread for audio recording
    t = threading.Thread(target=record_audio)
    t.start()

# Create the main window
window = tk.Tk()
window.title("Speech Recognition")
window.geometry("400x200")

# Start button
start_button = tk.Button(window, text="Start", command=start_recording)
start_button.pack(pady=10)

# Transcription label
transcription_label = tk.Label(window, text="Transcription: ")
transcription_label.pack(pady=10)

# Status label
status_label = tk.Label(window, text="")
status_label.pack()

# Start the tkinter event loop
window.mainloop()