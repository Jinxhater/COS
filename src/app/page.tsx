'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Moon, Star, Sparkles, Plus, Trash2, Volume2, VolumeX, 
  Image as ImageIcon, RefreshCw, Heart, ChevronDown, X, Send,
  CloudMoon, Orbit
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface Dream {
  id: string;
  title: string;
  description: string;
  mood: string | null;
  interpretation: string | null;
  imageUrl: string | null;
  imagePrompt: string | null;
  audioUrl: string | null;
  isFavorite: boolean;
  starredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const moodOptions = [
  { value: 'mysterious', label: 'Mysterious', emoji: '🔮', color: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
  { value: 'happy', label: 'Happy', emoji: '✨', color: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' },
  { value: 'scary', label: 'Scary', emoji: '🌑', color: 'bg-red-500/20 text-red-300 border-red-500/30' },
  { value: 'peaceful', label: 'Peaceful', emoji: '🌙', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
  { value: 'exciting', label: 'Exciting', emoji: '⚡', color: 'bg-orange-500/20 text-orange-300 border-orange-500/30' },
  { value: 'strange', label: 'Strange', emoji: '🌀', color: 'bg-pink-500/20 text-pink-300 border-pink-500/30' },
];

export default function CosmicDreamJournal() {
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedDream, setSelectedDream] = useState<Dream | null>(null);
  const [newDream, setNewDream] = useState({ title: '', description: '', mood: 'mysterious' });
  const [isCreating, setIsCreating] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [stars, setStars] = useState<Array<{ id: number; x: number; y: number; size: number; opacity: number; delay: number }>>([]);

  // Generate stars on mount
  useEffect(() => {
    const generatedStars = Array.from({ length: 150 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 3 + 1,
      opacity: Math.random() * 0.8 + 0.2,
      delay: Math.random() * 3,
    }));
    setStars(generatedStars);
  }, []);

  // Fetch dreams
  const fetchDreams = async () => {
    try {
      const res = await fetch('/api/dreams');
      const data = await res.json();
      if (data.success) {
        setDreams(data.dreams);
      }
    } catch (error) {
      toast.error('Failed to fetch dreams');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDreams();
  }, []);

  // Create dream
  const handleCreateDream = async () => {
    if (!newDream.title.trim() || !newDream.description.trim()) {
      toast.error('Please fill in title and description');
      return;
    }

    setIsCreating(true);
    try {
      const res = await fetch('/api/dreams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDream),
      });
      const data = await res.json();
      if (data.success) {
        setDreams([data.dream, ...dreams]);
        setNewDream({ title: '', description: '', mood: 'mysterious' });
        setIsCreateOpen(false);
        toast.success('Dream captured in the cosmos!');

        // Auto-generate interpretation and image
        await generateInterpretation(data.dream.id, data.dream.title, data.dream.description, data.dream.mood);
      }
    } catch (error) {
      toast.error('Failed to create dream');
    } finally {
      setIsCreating(false);
    }
  };

  // Generate interpretation
  const generateInterpretation = async (dreamId: string, title: string, description: string, mood: string | null) => {
    setProcessingId(dreamId);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000);
      
      const res = await fetch('/api/dreams/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dreamId, title, description, mood }),
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      const data = await res.json();
      
      if (data.success) {
        setDreams(prevDreams => prevDreams.map(d => 
          d.id === dreamId ? { ...d, interpretation: data.interpretation } : d
        ));
        
        // After interpretation, generate image
        await generateImage(dreamId, title, description, mood);
      } else {
        toast.error('Interpretation failed. Please try again.');
        setProcessingId(null);
      }
    } catch (error) {
      console.error('Interpretation error:', error);
      toast.error('Connection timeout. Please check your internet and try again.');
      setProcessingId(null);
    }
  };

  // Generate image
  const generateImage = async (dreamId: string, title: string, description: string, mood: string | null) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 35000);
      
      const res = await fetch('/api/dreams/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dreamId, title, description, mood }),
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      const data = await res.json();
      
      if (data.success) {
        setDreams(prevDreams => prevDreams.map(d => 
          d.id === dreamId ? { ...d, imageUrl: data.imageUrl } : d
        ));
      }
    } catch (error) {
      console.error('Image generation error:', error);
    } finally {
      setProcessingId(null);
    }
  };

  // Toggle favorite
  const toggleFavorite = async (dreamId: string, isFavorite: boolean) => {
    try {
      await fetch('/api/dreams', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: dreamId, isFavorite: !isFavorite }),
      });
      setDreams(dreams.map(d => 
        d.id === dreamId ? { ...d, isFavorite: !isFavorite } : d
      ));
    } catch (error) {
      toast.error('Failed to update dream');
    }
  };

  // Delete dream
  const deleteDream = async (dreamId: string) => {
    try {
      await fetch(`/api/dreams?id=${dreamId}`, { method: 'DELETE' });
      setDreams(dreams.filter(d => d.id !== dreamId));
      setSelectedDream(null);
      toast.success('Dream released to the cosmos');
    } catch (error) {
      toast.error('Failed to delete dream');
    }
  };

  // Generate TTS
  const generateTTS = async (dreamId: string, text: string) => {
    setProcessingId(dreamId + '-tts');
    try {
      const res = await fetch('/api/dreams/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dreamId, text }),
      });
      const data = await res.json();
      if (data.success) {
        setDreams(dreams.map(d => 
          d.id === dreamId ? { ...d, audioUrl: data.audioUrl } : d
        ));
      }
    } catch (error) {
      toast.error('Failed to generate audio');
    } finally {
      setProcessingId(null);
    }
  };

  // Play/pause audio
  const toggleAudio = (dreamId: string, audioUrl: string) => {
    if (playingAudio === dreamId) {
      audioRef.current?.pause();
      setPlayingAudio(null);
    } else {
      if (audioRef.current) {
        audioRef.current.src = audioUrl;
        audioRef.current.play();
        setPlayingAudio(dreamId);
      }
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-purple-950/30 to-slate-950 text-white relative overflow-hidden">
      {/* Animated stars background */}
      <div className="fixed inset-0 pointer-events-none">
        {stars.map((star) => (
          <motion.div
            key={star.id}
            className="absolute rounded-full bg-white"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: star.size,
              height: star.size,
            }}
            animate={{
              opacity: [star.opacity * 0.5, star.opacity, star.opacity * 0.5],
              scale: [1, 1.2, 1],
            }}
            transition={{
              duration: 3,
              delay: star.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      {/* Cosmic nebula effects */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-pink-500/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 right-0 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl" />
      </div>

      {/* Audio element */}
      <audio ref={audioRef} onEnded={() => setPlayingAudio(null)} />

      {/* Header */}
      <header className="relative z-10 border-b border-white/10 backdrop-blur-sm bg-slate-950/50">
        <div className="max-w-7xl mx-auto px-4 py-6 flex items-center justify-between">
          <motion.div 
            className="flex items-center gap-3"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <motion.div 
              className="relative"
              animate={{ rotate: [0, 5, -5, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Moon className="w-10 h-10 text-purple-400" />
              <Sparkles className="w-4 h-4 text-yellow-300 absolute -top-1 -right-1" />
            </motion.div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
                Cosmic Dream Journal
              </h1>
              <p className="text-xs text-purple-300/60">Capture your dreams among the stars</p>
            </div>
          </motion.div>

          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 border-0 shadow-lg shadow-purple-500/25">
                <Plus className="w-4 h-4 mr-2" />
                Record Dream
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-slate-900/95 border-purple-500/30 backdrop-blur-xl max-w-lg">
              <DialogHeader>
                <DialogTitle className="text-xl flex items-center gap-2 text-purple-200">
                  <Moon className="w-5 h-5 text-purple-400" />
                  Record Your Dream
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <Label htmlFor="title" className="text-purple-300/80">Dream Title</Label>
                  <Input
                    id="title"
                    value={newDream.title}
                    onChange={(e) => setNewDream({ ...newDream, title: e.target.value })}
                    placeholder="Give your dream a name..."
                    className="mt-1.5 bg-slate-800/50 border-purple-500/30 text-white placeholder:text-slate-500 focus:border-purple-400"
                  />
                </div>
                <div>
                  <Label htmlFor="description" className="text-purple-300/80">Dream Description</Label>
                  <Textarea
                    id="description"
                    value={newDream.description}
                    onChange={(e) => setNewDream({ ...newDream, description: e.target.value })}
                    placeholder="Describe your dream in detail... What did you see, feel, experience?"
                    className="mt-1.5 bg-slate-800/50 border-purple-500/30 text-white placeholder:text-slate-500 focus:border-purple-400 min-h-32"
                  />
                </div>
                <div>
                  <Label className="text-purple-300/80">Dream Mood</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {moodOptions.map((mood) => (
                      <Badge
                        key={mood.value}
                        variant={newDream.mood === mood.value ? 'default' : 'outline'}
                        className={`cursor-pointer transition-all ${
                          newDream.mood === mood.value 
                            ? 'bg-purple-600 text-white border-purple-400' 
                            : mood.color
                        }`}
                        onClick={() => setNewDream({ ...newDream, mood: mood.value })}
                      >
                        {mood.emoji} {mood.label}
                      </Badge>
                    ))}
                  </div>
                </div>
                <Button 
                  onClick={handleCreateDream}
                  disabled={isCreating}
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500"
                >
                  {isCreating ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Capturing Dream...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Capture in Cosmos
                    </>
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 py-8">
        {/* Stats */}
        <motion.div 
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          {[
            { label: 'Total Dreams', value: dreams.length, icon: Moon, color: 'from-purple-500 to-pink-500' },
            { label: 'Starred Dreams', value: dreams.filter(d => d.isFavorite).length, icon: Star, color: 'from-yellow-500 to-orange-500' },
            { label: 'With Images', value: dreams.filter(d => d.imageUrl).length, icon: ImageIcon, color: 'from-cyan-500 to-purple-500' },
            { label: 'Interpreted', value: dreams.filter(d => d.interpretation).length, icon: Sparkles, color: 'from-pink-500 to-purple-500' },
          ].map((stat, i) => (
            <Card key={i} className="bg-slate-900/50 border-purple-500/20 backdrop-blur-sm">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg bg-gradient-to-br ${stat.color}`}>
                    <stat.icon className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-white">{stat.value}</p>
                    <p className="text-xs text-purple-300/60">{stat.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </motion.div>

        {/* Dreams Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            >
              <Star className="w-12 h-12 text-purple-400" />
            </motion.div>
          </div>
        ) : dreams.length === 0 ? (
          <motion.div 
            className="text-center py-20"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            >
              <CloudMoon className="w-24 h-24 text-purple-400/50 mx-auto mb-6" />
            </motion.div>
            <h2 className="text-2xl font-semibold text-purple-200 mb-2">Your cosmic canvas awaits</h2>
            <p className="text-purple-300/60 mb-6">Record your first dream and watch it come to life among the stars</p>
            <Button 
              onClick={() => setIsCreateOpen(true)}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500"
            >
              <Plus className="w-4 h-4 mr-2" />
              Record Your First Dream
            </Button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {dreams.map((dream, index) => (
                <motion.div
                  key={dream.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: index * 0.05 }}
                  layout
                >
                  <Card 
                    className={`bg-slate-900/70 border-purple-500/20 backdrop-blur-sm overflow-hidden cursor-pointer hover:border-purple-400/50 transition-all hover:shadow-lg hover:shadow-purple-500/10 ${
                      processingId === dream.id ? 'animate-pulse' : ''
                    }`}
                    onClick={() => setSelectedDream(dream)}
                  >
                    {/* Dream Image or Placeholder */}
                    <div className="relative h-48 bg-gradient-to-br from-slate-800 to-purple-900/30">
                      {dream.imageUrl ? (
                        <img 
                          src={dream.imageUrl} 
                          alt={dream.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <motion.div
                            animate={{ rotate: 360, scale: [1, 1.2, 1] }}
                            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                          >
                            {processingId === dream.id ? (
                              <RefreshCw className="w-12 h-12 text-purple-400/50 animate-spin" />
                            ) : (
                              <Orbit className="w-12 h-12 text-purple-400/50" />
                            )}
                          </motion.div>
                        </div>
                      )}
                      
                      {/* Mood Badge */}
                      <div className="absolute top-3 left-3">
                        <Badge className={`${
                          moodOptions.find(m => m.value === dream.mood)?.color || 'bg-purple-500/20'
                        } backdrop-blur-sm`}>
                          {moodOptions.find(m => m.value === dream.mood)?.emoji}{' '}
                          {moodOptions.find(m => m.value === dream.mood)?.label || 'Mysterious'}
                        </Badge>
                      </div>

                      {/* Favorite Button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(dream.id, dream.isFavorite);
                        }}
                        className="absolute top-3 right-3 p-2 rounded-full bg-slate-900/50 backdrop-blur-sm hover:bg-slate-800/70 transition-colors"
                      >
                        <Heart 
                          className={`w-4 h-4 ${
                            dream.isFavorite ? 'text-pink-500 fill-pink-500' : 'text-white/60'
                          }`} 
                        />
                      </button>
                    </div>

                    <CardContent className="p-4">
                      <h3 className="font-semibold text-lg text-white mb-1 line-clamp-1">{dream.title}</h3>
                      <p className="text-sm text-purple-300/60 mb-3 line-clamp-2">{dream.description}</p>
                      
                      <div className="flex items-center justify-between text-xs text-purple-300/40">
                        <span>{formatDate(dream.createdAt)}</span>
                        <div className="flex items-center gap-2">
                          {dream.interpretation && (
                            <Sparkles className="w-3 h-3 text-yellow-400" title="Interpreted" />
                          )}
                          {dream.audioUrl && (
                            <Volume2 className="w-3 h-3 text-cyan-400" title="Audio available" />
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>

      {/* Dream Detail Modal */}
      <Dialog open={!!selectedDream} onOpenChange={() => setSelectedDream(null)}>
        <DialogContent className="bg-slate-900/95 border-purple-500/30 backdrop-blur-xl max-w-3xl max-h-[90vh] overflow-y-auto">
          {selectedDream && (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl flex items-center gap-3 text-purple-200">
                  <Moon className="w-6 h-6 text-purple-400" />
                  {selectedDream.title}
                </DialogTitle>
              </DialogHeader>

              <div className="mt-4 space-y-6">
                {/* Dream Image */}
                {selectedDream.imageUrl && (
                  <motion.div 
                    className="relative rounded-lg overflow-hidden"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                  >
                    <img 
                      src={selectedDream.imageUrl} 
                      alt={selectedDream.title}
                      className="w-full h-64 object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent" />
                  </motion.div>
                )}

                {/* Dream Details */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2 text-sm">
                    <Badge className={moodOptions.find(m => m.value === selectedDream.mood)?.color || 'bg-purple-500/20'}>
                      {moodOptions.find(m => m.value === selectedDream.mood)?.emoji}{' '}
                      {moodOptions.find(m => m.value === selectedDream.mood)?.label || 'Mysterious'}
                    </Badge>
                  </div>
                  <div className="text-right text-sm text-purple-300/60">
                    {formatDate(selectedDream.createdAt)}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <h4 className="text-sm font-medium text-purple-300/80 mb-2 flex items-center gap-2">
                    <Star className="w-4 h-4" />
                    Dream Description
                  </h4>
                  <p className="text-white/90 leading-relaxed">{selectedDream.description}</p>
                </div>

                {/* Interpretation */}
                {selectedDream.interpretation ? (
                  <div className="bg-purple-500/10 rounded-lg p-4 border border-purple-500/20">
                    <h4 className="text-sm font-medium text-purple-300 mb-3 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-yellow-400" />
                      Dream Interpretation
                    </h4>
                    <p className="text-white/90 leading-relaxed text-sm">{selectedDream.interpretation}</p>
                    
                    {/* TTS Controls */}
                    <div className="mt-4 flex items-center gap-2">
                      {selectedDream.audioUrl ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleAudio(selectedDream.id, selectedDream.audioUrl!)}
                          className="border-purple-500/30 text-purple-300 hover:bg-purple-500/20"
                        >
                          {playingAudio === selectedDream.id ? (
                            <>
                              <VolumeX className="w-4 h-4 mr-2" />
                              Stop
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-4 h-4 mr-2" />
                              Listen
                            </>
                          )}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => generateTTS(selectedDream.id, selectedDream.interpretation!)}
                          disabled={processingId === selectedDream.id + '-tts'}
                          className="border-purple-500/30 text-purple-300 hover:bg-purple-500/20"
                        >
                          {processingId === selectedDream.id + '-tts' ? (
                            <>
                              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                              Generating...
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-4 h-4 mr-2" />
                              Generate Audio
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                ) : processingId === selectedDream.id ? (
                  <div className="flex items-center justify-center py-8 text-purple-300/60">
                    <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                    Interpreting your dream...
                  </div>
                ) : null}

                {/* Actions */}
                <div className="flex justify-between pt-4 border-t border-purple-500/20">
                  <Button
                    variant="outline"
                    onClick={() => {
                      generateInterpretation(selectedDream.id, selectedDream.title, selectedDream.description, selectedDream.mood);
                    }}
                    className="border-purple-500/30 text-purple-300 hover:bg-purple-500/20"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Re-interpret
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => deleteDream(selectedDream.id)}
                    className="bg-red-500/20 text-red-300 hover:bg-red-500/30 border-red-500/30"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete Dream
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Footer */}
      <footer className="relative z-10 mt-auto border-t border-white/10 backdrop-blur-sm bg-slate-950/50 py-6">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm text-purple-300/40">
          <p>Cosmic Dream Journal ✨ Where dreams become stars</p>
        </div>
      </footer>
    </div>
  );
}
