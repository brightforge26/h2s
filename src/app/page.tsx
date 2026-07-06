"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Mic, MapPin, Send, Loader2, CheckCircle, Languages, AlertCircle, Square } from "lucide-react";
import { collection, addDoc } from "firebase/firestore";
import { db } from "@/lib/firebase"; // Make sure to export db from firebase config

export default function Home() {
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  
  const [mediaSelected, setMediaSelected] = useState<"none" | "photo" | "audio">("none");
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);

  // Audio recording state
  const [isRecording, setIsRecording] = useState(false);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);

  const handleLocationRequest = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => setLocation({ lat: position.coords.latitude, lng: position.coords.longitude }),
        (err) => console.error(err)
      );
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          setAudioBase64(reader.result as string);
        };
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Could not access microphone.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      // 1. Call our Gemini API Route to analyze the multimodal input
      const res = await fetch("/api/process-submission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description,
          imageBase64: uploadedImage,
          audioBase64
        })
      });

      const aiData = await res.json();
      
      if (!res.ok) {
        throw new Error(aiData.error || "Failed to process submission via AI");
      }

      // 2. Save the complete structured record to Firebase Firestore
      const docData = {
        originalText: description,
        imagePresent: !!uploadedImage,
        audioPresent: !!audioBase64,
        location,
        timestamp: new Date().toISOString(),
        aiAnalysis: aiData.analysis,
      };
      
      try {
        await addDoc(collection(db, "submissions"), docData);
      } catch (fbErr) {
        console.warn("Firebase not configured correctly, falling back to localStorage", fbErr);
        // Fallback for demo if Firebase keys are missing
        const existing = JSON.parse(localStorage.getItem('cdip_submissions') || '[]');
        localStorage.setItem('cdip_submissions', JSON.stringify([docData, ...existing]));
      }

      setIsSubmitting(false);
      setSubmitted(true);
      setDescription("");
      setUploadedImage(null);
      setAudioBase64(null);
      setLocation(null);
      setMediaSelected("none");

    } catch (error) {
      console.error("Submission failed", error);
      alert("An error occurred during processing. Please try again.");
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-slate-900/50 backdrop-blur-xl border border-indigo-500/20 rounded-3xl p-8 text-center shadow-2xl"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring" }}
            className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6"
          >
            <CheckCircle className="w-10 h-10 text-emerald-400" />
          </motion.div>
          <h2 className="text-2xl font-bold text-white mb-2 font-outfit">Submission Received</h2>
          <p className="text-slate-300 mb-8">Your request has been logged and analyzed by our AI. It will appear on the MP dashboard shortly.</p>
          <button 
            onClick={() => setSubmitted(false)}
            className="w-full py-4 px-6 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-medium transition-colors"
          >
            Submit Another Request
          </button>
        </motion.div>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-4 md:p-8 flex items-center justify-center">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-xl w-full"
      >
        <div className="mb-10 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-500/20 text-indigo-400 mb-6">
            <Languages className="w-8 h-8" />
          </div>
          <h1 className="text-3xl md:text-5xl font-bold font-outfit text-white mb-4 tracking-tight">
            Raise Your Voice
          </h1>
          <p className="text-lg text-slate-400">
            Tell us what your community needs. We use AI to turn your feedback into action.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-slate-900/40 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-6 md:p-8 shadow-2xl">
          <div className="space-y-6">
            
            {/* Main Text Area */}
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-slate-300 mb-2">
                Describe the issue or need (in any language)
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. The roof of the primary school in Ward 4 is broken..."
                className="w-full h-32 bg-slate-950/50 border border-slate-700 rounded-2xl p-4 text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none"
              />
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setMediaSelected(mediaSelected === "photo" ? "none" : "photo")}
                className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border transition-all ${
                  mediaSelected === "photo" 
                    ? "bg-indigo-500/20 border-indigo-500 text-indigo-300" 
                    : "bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-800"
                }`}
              >
                <Camera className="w-6 h-6" />
                <span className="text-xs font-medium">Add Photo</span>
              </button>
              
              <button
                type="button"
                onClick={() => setMediaSelected(mediaSelected === "audio" ? "none" : "audio")}
                className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border transition-all ${
                  mediaSelected === "audio" 
                    ? "bg-rose-500/20 border-rose-500 text-rose-300" 
                    : "bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-800"
                }`}
              >
                <Mic className="w-6 h-6" />
                <span className="text-xs font-medium">Record Voice</span>
              </button>

              <button
                type="button"
                onClick={handleLocationRequest}
                className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border transition-all md:col-span-1 col-span-2 ${
                  location 
                    ? "bg-emerald-500/20 border-emerald-500 text-emerald-300" 
                    : "bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-800"
                }`}
              >
                <MapPin className="w-6 h-6" />
                <span className="text-xs font-medium">{location ? "Location Added" : "Share Location"}</span>
              </button>
            </div>

            {/* Dynamic File Upload / Audio Area */}
            <AnimatePresence>
              {mediaSelected !== "none" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="bg-slate-950/50 border border-slate-700 border-dashed rounded-2xl p-6 text-center mt-4">
                    {mediaSelected === "photo" ? (
                      <div className="relative">
                        {uploadedImage ? (
                          <div className="relative w-full max-w-[200px] mx-auto h-32 rounded-xl overflow-hidden">
                            <img src={uploadedImage} alt="Uploaded preview" className="object-cover w-full h-full" />
                            <button type="button" onClick={() => setUploadedImage(null)} className="absolute top-2 right-2 bg-slate-900/80 p-1 rounded-full text-white hover:bg-rose-500">
                              <AlertCircle className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <Camera className="w-8 h-8 text-slate-500 mx-auto mb-3" />
                            <p className="text-sm text-slate-400">Click to upload a photo</p>
                            <input 
                              type="file" 
                              accept="image/*" 
                              onChange={handleImageUpload}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                            />
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center">
                        {audioBase64 ? (
                          <>
                            <CheckCircle className="w-8 h-8 text-emerald-500 mb-3" />
                            <p className="text-sm text-slate-400">Audio recorded successfully!</p>
                            <button type="button" onClick={() => setAudioBase64(null)} className="mt-3 text-xs text-rose-400 hover:text-rose-300">Discard recording</button>
                          </>
                        ) : isRecording ? (
                          <>
                            <motion.div 
                              animate={{ scale: [1, 1.2, 1] }} 
                              transition={{ repeat: Infinity, duration: 1.5 }}
                              className="w-12 h-12 bg-rose-500/20 rounded-full flex items-center justify-center mb-3"
                            >
                              <Mic className="w-6 h-6 text-rose-500" />
                            </motion.div>
                            <button type="button" onClick={stopRecording} className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-rose-400 rounded-lg text-sm hover:bg-slate-700">
                              <Square className="w-4 h-4 fill-current" /> Stop Recording
                            </button>
                          </>
                        ) : (
                          <>
                            <Mic className="w-8 h-8 text-slate-500 mb-3" />
                            <p className="text-sm text-slate-400 mb-3">Record a voice note in any regional language</p>
                            <button type="button" onClick={startRecording} className="px-4 py-2 bg-indigo-500/20 text-indigo-400 rounded-lg text-sm hover:bg-indigo-500/30 transition-colors border border-indigo-500/30">
                              Start Recording
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting || (!description && !uploadedImage && !audioBase64)}
              className="w-full flex items-center justify-center gap-2 py-4 px-6 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-2xl font-semibold text-lg transition-all shadow-[0_0_20px_-5px_rgba(79,70,229,0.5)]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Processing via Gemini AI...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Submit Request
                </>
              )}
            </button>
            
            <div className="flex items-start gap-2 mt-4 text-xs text-slate-500">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <p>By submitting, you agree to share this information securely with your MP's office. Powered by Google Gemini AI.</p>
            </div>
          </div>
        </form>
      </motion.div>
    </main>
  );
}
