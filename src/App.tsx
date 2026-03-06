import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

import { 
  Upload, 
  Play, 
  Loader2, 
  CheckCircle2, 
  AlertCircle, 
  Video, 
  Image as ImageIcon,
  Sparkles,
  ChevronRight,
  ArrowRight,
  Leaf,
  BarChart3,
  Calendar,
  Package,
  LogOut,
  Settings as SettingsIcon,
  Search,
  LayoutDashboard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// --- Utility ---
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
interface VideoGenerationResult {
  uri: string;
  aspectRatio: '16:9' | '9:16';
}

// --- Components ---

const Navbar = () => (
  <nav className="fixed top-0 left-0 right-0 z-50 px-6 py-4 flex justify-between items-center glass">
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
        <Leaf className="text-white w-5 h-5" />
      </div>
      <span className="font-bold text-xl tracking-tight text-emerald-950">Mogitech Shamba</span>
    </div>
    <div className="hidden md:flex items-center gap-8 text-sm font-medium text-emerald-900/70">
      <a href="#features" className="hover:text-emerald-600 transition-colors">Features</a>
      <a href="#animate" className="hover:text-emerald-600 transition-colors font-semibold text-emerald-600">Animate Farm</a>
      <a href="#about" className="hover:text-emerald-600 transition-colors">About</a>
    </div>
    <div className="flex items-center gap-4">
      <button className="bg-emerald-600 text-white px-5 py-2 rounded-full text-sm font-semibold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200">
        Get Started
      </button>
    </div>
  </nav>
);

const FeatureCard = ({ icon: Icon, title, description }: { icon: any, title: string, description: string }) => (
  <div className="p-8 rounded-3xl bg-white border border-emerald-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
    <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mb-6">
      <Icon className="text-emerald-600 w-6 h-6" />
    </div>
    <h3 className="text-xl font-bold text-emerald-950 mb-3">{title}</h3>
    <p className="text-emerald-900/60 leading-relaxed">{description}</p>
  </div>
);

const VeoGenerator = () => {
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio) {
        const selected = await window.aistudio.hasSelectedApiKey();
        setHasKey(selected);
      }
    };
    checkKey();
  }, []);

  const handleOpenKeyDialog = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      setHasKey(true);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setVideoUrl(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const generateVideo = async () => {
    if (!image) return;
    setIsGenerating(true);
    setError(null);
    setStatus('Initializing Veo...');

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const base64Data = image.split(',')[1];
      const mimeType = image.split(';')[0].split(':')[1];

      setStatus('Submitting to Veo 3.1 Fast...');
      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: 'A cinematic, high-quality commercial drone shot of a lush, modern farm with vibrant crops and clear blue skies. The scene should feel professional and inspiring.',
        image: {
          imageBytes: base64Data,
          mimeType: mimeType,
        },
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: aspectRatio
        }
      });

      setStatus('Generating your farm commercial... (this may take a minute)');
      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        setStatus('Finalizing video...');
        const response = await fetch(downloadLink, {
          method: 'GET',
          headers: {
            'x-goog-api-key': process.env.GEMINI_API_KEY || '',
          },
        });
        const blob = await response.blob();
        setVideoUrl(URL.createObjectURL(blob));
        setStatus('Complete!');
      } else {
        throw new Error('Failed to get video download link');
      }
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("Requested entity was not found")) {
        setHasKey(false);
        setError("API Key session expired. Please select your key again.");
      } else {
        setError(err.message || 'An error occurred during video generation.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  if (hasKey === false) {
    return (
      <div className="p-12 rounded-[2rem] bg-emerald-950 text-white text-center">
        <AlertCircle className="w-12 h-12 text-emerald-400 mx-auto mb-6" />
        <h3 className="text-2xl font-bold mb-4">Veo Requires a Paid API Key</h3>
        <p className="text-emerald-200/70 mb-8 max-w-md mx-auto">
          To use the "Animate Farm" feature, you need to select a paid Google Cloud project API key.
        </p>
        <button 
          onClick={handleOpenKeyDialog}
          className="bg-emerald-500 hover:bg-emerald-400 text-emerald-950 px-8 py-3 rounded-full font-bold transition-all"
        >
          Select API Key
        </button>
        <p className="mt-4 text-xs text-emerald-400/50">
          <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="underline">
            Learn about Gemini API billing
          </a>
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto p-8 md:p-12 rounded-[2.5rem] bg-white border border-emerald-100 shadow-2xl overflow-hidden relative">
      <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-50" />
      
      <div className="relative z-10 grid md:grid-cols-2 gap-12 items-center">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-6">
            <Sparkles className="w-3 h-3" />
            Powered by Veo 3.1
          </div>
          <h2 className="text-4xl font-bold text-emerald-950 mb-6 leading-tight">
            Bring Your Farm <br />
            <span className="text-emerald-600 italic font-serif">to Life</span>
          </h2>
          <p className="text-emerald-900/60 mb-8 leading-relaxed">
            Upload a photo of your farm, crops, or livestock and our AI will generate a cinematic commercial-grade animation. Perfect for showcasing your progress.
          </p>

          <div className="space-y-6">
            <div className="flex gap-4">
              <button 
                onClick={() => setAspectRatio('16:9')}
                className={cn(
                  "flex-1 py-3 rounded-2xl border-2 transition-all text-sm font-semibold",
                  aspectRatio === '16:9' ? "bg-emerald-600 border-emerald-600 text-white" : "border-emerald-100 text-emerald-900/40 hover:border-emerald-200"
                )}
              >
                Landscape (16:9)
              </button>
              <button 
                onClick={() => setAspectRatio('9:16')}
                className={cn(
                  "flex-1 py-3 rounded-2xl border-2 transition-all text-sm font-semibold",
                  aspectRatio === '9:16' ? "bg-emerald-600 border-emerald-600 text-white" : "border-emerald-100 text-emerald-900/40 hover:border-emerald-200"
                )}
              >
                Portrait (9:16)
              </button>
            </div>

            {!image ? (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="group cursor-pointer border-2 border-dashed border-emerald-200 rounded-3xl p-12 text-center hover:border-emerald-400 hover:bg-emerald-50/50 transition-all"
              >
                <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                  <Upload className="text-emerald-600 w-8 h-8" />
                </div>
                <p className="text-emerald-950 font-bold mb-1">Click to upload photo</p>
                <p className="text-emerald-900/40 text-sm">PNG, JPG or WEBP</p>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handleFileChange} 
                />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative rounded-3xl overflow-hidden aspect-video bg-emerald-50 border border-emerald-100">
                  <img src={image} alt="Preview" className="w-full h-full object-cover" />
                  <button 
                    onClick={() => setImage(null)}
                    className="absolute top-4 right-4 bg-black/50 text-white p-2 rounded-full hover:bg-black/70 transition-colors"
                  >
                    <LogOut className="w-4 h-4 rotate-180" />
                  </button>
                </div>
                {!videoUrl && !isGenerating && (
                  <button 
                    onClick={generateVideo}
                    className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-200 flex items-center justify-center gap-2"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    Animate Now
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="bg-emerald-50 rounded-[2rem] aspect-[4/5] flex flex-col items-center justify-center p-8 border border-emerald-100 relative overflow-hidden">
          <AnimatePresence mode="wait">
            {isGenerating ? (
              <motion.div 
                key="generating"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="text-center"
              >
                <div className="relative mb-8">
                  <Loader2 className="w-16 h-16 text-emerald-600 animate-spin mx-auto" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Video className="w-6 h-6 text-emerald-600" />
                  </div>
                </div>
                <h3 className="text-xl font-bold text-emerald-950 mb-2">Generating Magic</h3>
                <p className="text-emerald-900/60 text-sm max-w-[200px] mx-auto animate-pulse">
                  {status}
                </p>
              </motion.div>
            ) : videoUrl ? (
              <motion.div 
                key="video"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full h-full flex flex-col"
              >
                <div className="flex-1 rounded-2xl overflow-hidden bg-black shadow-2xl relative group">
                  <video 
                    src={videoUrl} 
                    controls 
                    autoPlay 
                    loop 
                    className="w-full h-full object-contain"
                  />
                  <div className="absolute top-4 left-4 bg-emerald-600 text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">
                    Generated
                  </div>
                </div>
                <button 
                  onClick={() => { setVideoUrl(null); setImage(null); }}
                  className="mt-6 text-emerald-600 font-bold text-sm hover:underline flex items-center justify-center gap-2"
                >
                  Create Another
                  <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>
            ) : error ? (
              <motion.div 
                key="error"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center p-6"
              >
                <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-emerald-950 mb-2">Oops!</h3>
                <p className="text-red-500/80 text-sm mb-6">{error}</p>
                <button 
                  onClick={() => { setError(null); setIsGenerating(false); }}
                  className="text-emerald-600 font-bold text-sm hover:underline"
                >
                  Try Again
                </button>
              </motion.div>
            ) : (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center"
              >
                <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm border border-emerald-100">
                  <Video className="text-emerald-200 w-10 h-10" />
                </div>
                <p className="text-emerald-900/30 font-medium max-w-[180px]">
                  Your animated commercial will appear here
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <div className="min-h-screen commercial-gradient selection:bg-emerald-100 selection:text-emerald-900">
      <Navbar />

      {/* Hero Section */}
      <header className="pt-32 pb-20 px-6 overflow-hidden">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-100 text-emerald-700 text-sm font-bold mb-8">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Next-Gen Farm ERP v1.0
            </div>
            <h1 className="text-6xl md:text-8xl font-bold text-emerald-950 leading-[0.9] tracking-tighter mb-8">
              FARMING <br />
              <span className="text-emerald-600 italic font-serif">REIMAGINED.</span>
            </h1>
            <p className="text-xl text-emerald-900/60 max-w-lg mb-12 leading-relaxed">
              Mogitech Shamba is the all-in-one platform designed to modernize your agricultural operations. From financial tracking to crop cycles, manage everything in one place.
            </p>
            <div className="flex flex-wrap gap-4">
              <button className="bg-emerald-950 text-white px-8 py-4 rounded-2xl font-bold hover:bg-emerald-900 transition-all flex items-center gap-2 group">
                Explore Dashboard
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button className="bg-white border border-emerald-100 text-emerald-950 px-8 py-4 rounded-2xl font-bold hover:bg-emerald-50 transition-all">
                Watch Demo
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.8, rotate: 5 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="relative"
          >
            <div className="relative z-10 rounded-[2.5rem] overflow-hidden shadow-2xl border-8 border-white/50 bg-white">
              <img 
                src="https://ais-pre-wjgj3kn7rgc6kyjoxlzrt6-401625493395.europe-west2.run.app/image.png" 
                alt="Mogitech Shamba Dashboard" 
                className="w-full h-auto"
                onError={(e) => {
                  // Fallback if the image doesn't load
                  (e.target as HTMLImageElement).src = "https://picsum.photos/seed/farm/1200/800";
                }}
              />
            </div>
            {/* Decorative elements */}
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-emerald-200/30 rounded-full blur-3xl" />
            <div className="absolute -bottom-12 -left-12 w-64 h-64 bg-orange-200/20 rounded-full blur-3xl" />
          </motion.div>
        </div>
      </header>

      {/* Features Grid */}
      <section id="features" className="py-24 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold text-emerald-950 mb-6">Built for Modern Farmers</h2>
            <p className="text-emerald-900/60 max-w-2xl mx-auto text-lg">
              Powerful tools to help you grow more, waste less, and manage your farm with precision.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <FeatureCard 
              icon={LayoutDashboard} 
              title="Smart Dashboard" 
              description="Real-time overview of your farm's health, revenue, and expenses at a glance."
            />
            <FeatureCard 
              icon={BarChart3} 
              title="Financials" 
              description="Track every KES. Detailed reports on revenue vs expenses for better planning."
            />
            <FeatureCard 
              icon={Calendar} 
              title="Task Management" 
              description="Never miss a harvest. Schedule and assign critical farm operations with ease."
            />
            <FeatureCard 
              icon={Package} 
              title="Inventory Alerts" 
              description="Automated alerts for low supplies. Know exactly when to reorder fertilizers or feed."
            />
          </div>
        </div>
      </section>

      {/* Veo Section */}
      <section id="animate" className="py-32 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-emerald-950/5 pointer-events-none" />
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-6xl font-bold text-emerald-950 mb-6 tracking-tight">
              The Commercial <span className="text-emerald-600 italic font-serif">Studio</span>
            </h2>
            <p className="text-emerald-900/60 max-w-2xl mx-auto text-lg">
              Use our built-in AI to create stunning promotional videos of your farm. 
              Just upload a photo and let Veo do the rest.
            </p>
          </div>
          
          <VeoGenerator />
        </div>
      </section>

      {/* About / CTA */}
      <section id="about" className="py-24 px-6">
        <div className="max-w-5xl mx-auto rounded-[3rem] bg-emerald-950 p-12 md:p-20 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
             <div className="absolute top-0 left-0 w-64 h-64 bg-emerald-400 rounded-full blur-[100px]" />
             <div className="absolute bottom-0 right-0 w-64 h-64 bg-emerald-600 rounded-full blur-[100px]" />
          </div>
          
          <h2 className="text-4xl md:text-6xl font-bold text-white mb-8 relative z-10">
            Ready to scale your <br /> farm operations?
          </h2>
          <p className="text-emerald-200/60 text-xl mb-12 max-w-2xl mx-auto relative z-10">
            Join thousands of farmers who are modernizing their business with Mogitech Shamba. Start your 14-day free trial today.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 relative z-10">
            <button className="w-full sm:w-auto bg-emerald-500 text-emerald-950 px-10 py-5 rounded-2xl font-bold text-lg hover:bg-emerald-400 transition-all shadow-xl shadow-emerald-900/20">
              Start Free Trial
            </button>
            <button className="w-full sm:w-auto bg-white/10 text-white border border-white/20 px-10 py-5 rounded-2xl font-bold text-lg hover:bg-white/20 transition-all">
              Contact Sales
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-emerald-100">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-emerald-600 rounded flex items-center justify-center">
              <Leaf className="text-white w-4 h-4" />
            </div>
            <span className="font-bold text-emerald-950">Mogitech Shamba</span>
          </div>
          <div className="flex gap-8 text-sm text-emerald-900/40">
            <a href="#" className="hover:text-emerald-600">Privacy Policy</a>
            <a href="#" className="hover:text-emerald-600">Terms of Service</a>
            <a href="#" className="hover:text-emerald-600">Documentation</a>
          </div>
          <p className="text-sm text-emerald-900/30">
            © 2026 Mogitech Global. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
