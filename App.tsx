
import React, { useState, useEffect, useRef } from 'react';
import Layout from './components/Layout';
import { GeminiService } from './services/geminiService';
import { 
  GeneratedImage, 
  GenerationSettings, 
  AspectRatio, 
  ImageSize, 
  ModelType 
} from './types';

const App: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [editingImage, setEditingImage] = useState<string | null>(null);
  const [settings, setSettings] = useState<GenerationSettings>({
    model: 'gemini-2.5-flash-image',
    aspectRatio: '1:1',
    imageSize: '1K',
    googleSearch: false,
  });
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check for API key if Pro model is selected
  useEffect(() => {
    const checkApiKey = async () => {
      if (settings.model === 'gemini-3-pro-image-preview') {
        const hasKey = await (window as any).aistudio?.hasSelectedApiKey();
        if (!hasKey) {
          setStatusMessage("Pro model requires a paid API key. Please select one.");
        } else {
          setStatusMessage(null);
        }
      } else {
        setStatusMessage(null);
      }
    };
    checkApiKey();
  }, [settings.model]);

  const handleOpenKeySelector = async () => {
    await (window as any).aistudio?.openSelectKey();
    setStatusMessage(null);
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    
    setIsLoading(true);
    setStatusMessage(null);

    try {
      let imageUrl = '';
      if (editingImage) {
        imageUrl = await GeminiService.editImage(prompt, editingImage, 'image/png', settings);
      } else {
        imageUrl = await GeminiService.generateImage(prompt, settings);
      }

      const newImage: GeneratedImage = {
        id: Date.now().toString(),
        url: imageUrl,
        prompt: prompt,
        timestamp: Date.now(),
        model: settings.model,
        aspectRatio: settings.aspectRatio,
      };

      setImages([newImage, ...images]);
      setEditingImage(null);
      setPrompt('');
    } catch (error: any) {
      console.error(error);
      if (error.message === "API_KEY_RESET") {
        setStatusMessage("API Key error. Please re-select your key.");
        await handleOpenKeySelector();
      } else {
        setStatusMessage("Failed to generate image. " + error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setEditingImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const downloadImage = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Layout>
      {/* Sidebar Controls */}
      <aside className="w-full md:w-80 border-r border-white/5 p-6 flex flex-col gap-6 overflow-y-auto">
        <section>
          <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 block">Model Engine</label>
          <div className="grid grid-cols-1 gap-2">
            <button
              onClick={() => setSettings({ ...settings, model: 'gemini-2.5-flash-image' })}
              className={`flex flex-col p-3 rounded-xl border text-left transition-all ${
                settings.model === 'gemini-2.5-flash-image' 
                  ? 'bg-indigo-500/10 border-indigo-500/50 text-white' 
                  : 'bg-white/5 border-white/5 text-gray-400 hover:bg-white/10'
              }`}
            >
              <span className="font-semibold text-sm">Flash 2.5</span>
              <span className="text-xs opacity-60">Standard Speed & Detail</span>
            </button>
            <button
              onClick={() => setSettings({ ...settings, model: 'gemini-3-pro-image-preview' })}
              className={`flex flex-col p-3 rounded-xl border text-left transition-all ${
                settings.model === 'gemini-3-pro-image-preview' 
                  ? 'bg-purple-500/10 border-purple-500/50 text-white' 
                  : 'bg-white/5 border-white/5 text-gray-400 hover:bg-white/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">Pro 3.0</span>
                <i className="fas fa-star text-amber-400 text-[10px]"></i>
              </div>
              <span className="text-xs opacity-60">Highest Quality (Requires Key)</span>
            </button>
          </div>
        </section>

        <section>
          <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 block">Aspect Ratio</label>
          <div className="grid grid-cols-3 gap-2">
            {(['1:1', '3:4', '4:3', '9:16', '16:9'] as AspectRatio[]).map((ratio) => (
              <button
                key={ratio}
                onClick={() => setSettings({ ...settings, aspectRatio: ratio })}
                className={`py-2 px-1 rounded-lg border text-xs font-medium transition-all ${
                  settings.aspectRatio === ratio 
                    ? 'bg-white/20 border-white/40 text-white' 
                    : 'bg-white/5 border-white/5 text-gray-400 hover:bg-white/10'
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>
        </section>

        {settings.model === 'gemini-3-pro-image-preview' && (
          <>
            <section>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 block">Resolution</label>
              <div className="flex gap-2">
                {(['1K', '2K', '4K'] as ImageSize[]).map((size) => (
                  <button
                    key={size}
                    onClick={() => setSettings({ ...settings, imageSize: size })}
                    className={`flex-1 py-2 rounded-lg border text-xs font-medium transition-all ${
                      settings.imageSize === size 
                        ? 'bg-white/20 border-white/40 text-white' 
                        : 'bg-white/5 border-white/5 text-gray-400 hover:bg-white/10'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </section>
            
            <section className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
              <div>
                <span className="text-sm font-medium text-white block">Google Search</span>
                <span className="text-[10px] text-gray-400">Enhance details via web data</span>
              </div>
              <button 
                onClick={() => setSettings({...settings, googleSearch: !settings.googleSearch})}
                className={`w-10 h-6 rounded-full transition-colors relative ${settings.googleSearch ? 'bg-indigo-500' : 'bg-gray-700'}`}
              >
                <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${settings.googleSearch ? 'translate-x-4' : ''}`}></div>
              </button>
            </section>
          </>
        )}

        <div className="mt-auto pt-6 border-t border-white/5">
          <p className="text-[10px] text-gray-500 leading-relaxed italic">
            Powered by Gemini Multi-modal models. Generations may take 5-15 seconds.
          </p>
        </div>
      </aside>

      {/* Main Interaction Area */}
      <section className="flex-1 flex flex-col p-4 md:p-8 overflow-y-auto">
        <div className="max-w-4xl mx-auto w-full space-y-8">
          {/* Prompt Input Section */}
          <div className="glass-panel p-6 rounded-3xl shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-indigo-500 to-purple-600"></div>
            
            {statusMessage && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center justify-between text-red-200 text-sm">
                <div className="flex items-center gap-2">
                  <i className="fas fa-circle-exclamation"></i>
                  <span>{statusMessage}</span>
                </div>
                {statusMessage.includes("API key") && (
                  <button 
                    onClick={handleOpenKeySelector}
                    className="px-3 py-1 bg-red-500/20 hover:bg-red-500/30 rounded-lg transition-colors text-xs font-bold"
                  >
                    Select Key
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-col gap-4">
              <div className="relative">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={editingImage ? "Describe the changes you want to make to this image..." : "A futuristic neon city with flying cars at sunset, cinematic lighting, ultra-detailed..."}
                  className="w-full h-32 bg-white/5 border border-white/10 rounded-2xl p-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all resize-none text-lg leading-relaxed"
                />
                
                <div className="absolute bottom-4 right-4 flex items-center gap-2">
                   {editingImage && (
                    <button 
                      onClick={() => setEditingImage(null)}
                      className="p-2 text-red-400 hover:text-red-300 bg-red-500/10 rounded-lg text-xs font-bold flex items-center gap-2 transition-all"
                    >
                      <i className="fas fa-times"></i> Clear Ref
                    </button>
                  )}
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileUpload} 
                    className="hidden" 
                    accept="image/*"
                  />
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg text-xs font-bold flex items-center gap-2 transition-all"
                    title="Upload reference image to edit"
                  >
                    <i className="fas fa-image"></i>
                    {editingImage ? 'Change Ref' : 'Ref Image'}
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                   {editingImage && (
                    <div className="relative group/ref">
                      <img src={editingImage} className="w-12 h-12 rounded-lg object-cover border border-indigo-500/50" />
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-indigo-500 rounded-full flex items-center justify-center text-[8px]">
                        <i className="fas fa-pencil"></i>
                      </div>
                    </div>
                  )}
                  <div className="text-xs text-gray-400">
                    {prompt.length} / 500 characters
                  </div>
                </div>

                <button
                  onClick={handleGenerate}
                  disabled={isLoading || !prompt.trim()}
                  className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-700 hover:from-indigo-500 hover:to-purple-600 disabled:from-gray-700 disabled:to-gray-800 disabled:text-gray-500 text-white font-bold rounded-2xl shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-3 transition-all active:scale-95 group overflow-hidden relative"
                >
                  {isLoading ? (
                    <>
                      <i className="fas fa-spinner animate-spin"></i>
                      <span>Processing Magic...</span>
                    </>
                  ) : (
                    <>
                      <i className="fas fa-wand-sparkles group-hover:rotate-12 transition-transform"></i>
                      <span>{editingImage ? 'Apply Edit' : 'Generate Masterpiece'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Image Display Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {isLoading && !editingImage && (
              <div className="glass-panel aspect-square rounded-3xl overflow-hidden flex flex-col items-center justify-center gap-4 relative">
                <div className="shimmer absolute inset-0 opacity-20"></div>
                <div className="relative z-10 text-center px-8">
                  <div className="w-16 h-16 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mx-auto mb-4"></div>
                  <h3 className="text-lg font-bold text-white mb-2">Imagining your vision...</h3>
                  <p className="text-sm text-gray-400">Gemini is synthesizing high-resolution neural patterns</p>
                </div>
              </div>
            )}

            {images.map((img) => (
              <div key={img.id} className="group relative glass-panel rounded-3xl overflow-hidden aspect-square border border-white/10 hover:border-indigo-500/50 transition-all shadow-xl">
                <img 
                  src={img.url} 
                  alt={img.prompt} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                
                {/* Overlay Controls */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-6">
                  <p className="text-xs text-gray-300 mb-4 line-clamp-2 italic">"{img.prompt}"</p>
                  
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => downloadImage(img.url, `thk-ai-${img.id}.png`)}
                      className="flex-1 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all"
                    >
                      <i className="fas fa-download"></i> Download
                    </button>
                    <button 
                      onClick={() => {
                        setEditingImage(img.url);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="p-2 w-10 h-10 bg-indigo-600 hover:bg-indigo-500 rounded-xl flex items-center justify-center transition-all shadow-lg"
                      title="Edit this image"
                    >
                      <i className="fas fa-edit"></i>
                    </button>
                  </div>
                </div>

                {/* Badge */}
                <div className="absolute top-4 right-4 flex items-center gap-2">
                  <span className="px-2 py-1 bg-black/50 backdrop-blur-md rounded-md text-[10px] font-bold text-white border border-white/10">
                    {img.aspectRatio}
                  </span>
                  <span className={`px-2 py-1 ${img.model.includes('pro') ? 'bg-amber-500' : 'bg-indigo-500'} rounded-md text-[10px] font-bold text-white`}>
                    {img.model.includes('pro') ? 'PRO' : 'FLASH'}
                  </span>
                </div>
              </div>
            ))}

            {images.length === 0 && !isLoading && (
              <div className="col-span-full py-20 text-center">
                <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
                  <i className="fas fa-palette text-gray-600 text-3xl"></i>
                </div>
                <h2 className="text-xl font-bold text-gray-300 mb-2">No creations yet</h2>
                <p className="text-gray-500 max-w-sm mx-auto">Enter a prompt above to start generating unique AI art with THK Ai's professional studio.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default App;
