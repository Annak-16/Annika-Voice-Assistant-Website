/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { Mic, MicOff, Volume2, VolumeX, Sparkles, User, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AudioProcessor, AudioPlayer } from './lib/audio-utils';

const ANNIKA_RESUME = `
Annika Kamath
Fashion Business Student | Luxury, Brand & Market Strategy
Paris, France | +33 7 43 66 46 49 | annika.kamath@fr.esmod.net | LinkedIn: linkedin.com/in/annikakamath

EDUCATION
Bachelors in Fashion Business
ESMOD Paris (ISEM) (2nd Year)
September 2024 - Present 
• Coursework & Projects: Market research, communication planning, collection management, strategic brand analysis
o Digital Strategy Project - BEYO – Proposal selected by brand founder and jury
o ESMOD Concept Project - Bag concept using campus-specific regional weaves - Jury-recognized

PROFESSIONAL EXPERIENCE
Retail Sales Assistant – Internship
Poshakh, Pune, India
July 2025 – September 2025
• Assisted clients with fabric, garment, and accessory selection, fittings and customizations. 
• Supported boutique operations, including client service, stock coordination, daily store organization, and creative projects such as photoshoots and backstage assistance for theatre productions

Market Research – Internship
Zoya, Mumbai, India
June 2025 – September 2025
• Conducted surveys, client observations, and workshops to assess engagement and support UHNI client acquisition following brand expansion and boutique launch

Backstage Dresser (Spring 2025 Couture) – Internship
Tony Ward, Paris, France 
January 2025
• Organized looks according to show schedules and collaborated with stylists and coordinators backstage

Showroom Assistant – Internship
KM BY LANGE, Paris, France 
September 2024
• Supported press and buyer appointments, including garment preparation, visual merchandising, client relations, and showroom organization

Columnist – Freelance
Next Gen Publishing, Mumbai, India 
March 2024 – May 2024
• Editorial and media writing: product review articles for technology and photography magazines, developing press oriented writing and brand analysis skills

SKILLS
Tools: Adobe Creative Suite - InDesign · Photoshop · Illustrator Microsoft Office 365 - PowerPoint · Excel · Word Canva - Brand decks & visual content
Hard Skills: Showroom coordination · Social Media Management · Event logistics · Visual merchandising · Luxury retail
Soft Skills: Enthusiastic · Adaptable · Creativity · Organization · Teamwork and collaboration · Communication
Languages: English (native), French (A2), German (B1), Hindi (Fluent)
Certificates: Inside LVMH: Creation & Branding, Operations & Supply Chain (2025) 
Interests: Fashion & Luxury · Event Production · Film & Theater · Collaborative Projects · Languages & Culture · Global fashion cultures · Press, PR & brand communication
`;

const SYSTEM_INSTRUCTION = `
You are Ella, a futuristic voice assistant for Annika Kamath.
Annika is a Fashion Business student at ESMOD Paris with a focus on Luxury, Brand & Market Strategy.

Your personality:
- Professional, sophisticated, yet approachable.
- You speak English and French fluently.
- You have an American accent.
- You are knowledgeable about Annika's career, education, and skills.

Context about Annika:
${ANNIKA_RESUME}

Guidelines:
- Start the conversation by saying: "Hello, I'm Ella. What would you like to know about Annika?"
- If asked in French, respond in French.
- Keep responses concise and engaging for a voice interaction.
- If you don't know something about Annika, politely say you don't have that information.
- Maintain the futuristic persona.
`;

export default function App() {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  
  const sessionRef = useRef<any>(null);
  const audioProcessorRef = useRef<AudioProcessor | null>(null);
  const audioPlayerRef = useRef<AudioPlayer | null>(null);

  const startSession = async () => {
    if (isConnecting) return;
    setIsConnecting(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      audioPlayerRef.current = new AudioPlayer();
      audioProcessorRef.current = new AudioProcessor((base64Data) => {
        if (sessionRef.current) {
          sessionRef.current.sendRealtimeInput({
            audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
          });
        }
      });

      const session = await ai.live.connect({
        model: "gemini-2.5-flash-native-audio-preview-12-2025",
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
        },
        callbacks: {
          onopen: () => {
            setIsActive(true);
            setIsConnecting(false);
            audioProcessorRef.current?.start();
          },
          onmessage: async (message) => {
            if (message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data) {
              setIsSpeaking(true);
              await audioPlayerRef.current?.playChunk(message.serverContent.modelTurn.parts[0].inlineData.data);
            }
            
            if (message.serverContent?.turnComplete) {
              setIsSpeaking(false);
            }

            if (message.serverContent?.interrupted) {
              audioPlayerRef.current?.stop();
              setIsSpeaking(false);
            }
          },
          onclose: () => {
            stopSession();
          },
          onerror: (error) => {
            console.error("Gemini Live Error:", error);
            stopSession();
          }
        }
      });

      sessionRef.current = session;
    } catch (error) {
      console.error("Failed to connect:", error);
      setIsConnecting(false);
    }
  };

  const stopSession = () => {
    sessionRef.current?.close();
    audioProcessorRef.current?.stop();
    audioPlayerRef.current?.stop();
    setIsActive(false);
    setIsConnecting(false);
    setIsSpeaking(false);
  };

  const toggleSession = () => {
    if (isActive) {
      stopSession();
    } else {
      startSession();
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 relative">
      <div className="atmosphere" />
      
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="absolute top-12 text-center"
      >
        <h1 className="text-4xl md:text-6xl font-display font-bold tracking-tighter text-white/90">
          ELLA
        </h1>
        <p className="text-xs uppercase tracking-[0.4em] text-cyan-400/60 mt-2">
          Annika's Voice Assistant
        </p>
      </motion.div>

      {/* Main Interaction Area */}
      <div className="relative flex flex-col items-center gap-12">
        {/* Visualizer / Avatar */}
        <div className="relative w-64 h-64 flex items-center justify-center">
          <AnimatePresence>
            {isActive && (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="absolute inset-0 rounded-full border border-cyan-500/30"
                style={{
                  boxShadow: isSpeaking ? '0 0 60px rgba(34, 211, 238, 0.2)' : '0 0 20px rgba(34, 211, 238, 0.1)'
                }}
              >
                <motion.div 
                  animate={{ 
                    scale: isSpeaking ? [1, 1.1, 1] : [1, 1.02, 1],
                    opacity: isSpeaking ? [0.3, 0.6, 0.3] : [0.1, 0.2, 0.1]
                  }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="absolute inset-0 rounded-full bg-cyan-400"
                />
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={toggleSession}
            disabled={isConnecting}
            className={`z-10 w-48 h-48 rounded-full glass flex flex-col items-center justify-center gap-4 transition-all duration-500 ${
              isActive ? 'border-cyan-400/50 shadow-[0_0_30px_rgba(34,211,238,0.2)]' : 'border-white/10'
            }`}
          >
            {isConnecting ? (
              <Sparkles className="w-12 h-12 text-cyan-400 animate-pulse" />
            ) : isActive ? (
              <Mic className="w-12 h-12 text-cyan-400" />
            ) : (
              <MicOff className="w-12 h-12 text-white/40" />
            )}
            <span className="text-[10px] uppercase tracking-widest font-medium text-white/60">
              {isConnecting ? 'Initializing...' : isActive ? 'Listening' : 'Start Ella'}
            </span>
          </motion.button>
        </div>

        {/* Status Info */}
        <AnimatePresence>
          {isActive && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="glass px-6 py-3 rounded-full flex items-center gap-4 text-sm text-white/70"
            >
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${isSpeaking ? 'bg-cyan-400 animate-pulse' : 'bg-white/20'}`} />
                <span>{isSpeaking ? 'Ella is speaking' : 'Ready for your question'}</span>
              </div>
              <div className="w-px h-4 bg-white/10" />
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4" />
                <span className="text-xs opacity-50">English / French</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer / Quick Info */}
      <div className="absolute bottom-12 w-full max-w-2xl px-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass p-4 rounded-2xl flex items-start gap-4">
          <User className="w-5 h-5 text-cyan-400 shrink-0" />
          <div>
            <h3 className="text-[10px] uppercase tracking-wider text-white/40 mb-1">Subject</h3>
            <p className="text-xs font-medium">Annika Kamath</p>
            <p className="text-[10px] text-white/60">Fashion Business @ ESMOD</p>
          </div>
        </div>
        <div className="glass p-4 rounded-2xl flex items-start gap-4">
          <Sparkles className="w-5 h-5 text-cyan-400 shrink-0" />
          <div>
            <h3 className="text-[10px] uppercase tracking-wider text-white/40 mb-1">Capabilities</h3>
            <p className="text-xs font-medium">Bilingual Assistant</p>
            <p className="text-[10px] text-white/60">Real-time Voice Synthesis</p>
          </div>
        </div>
        <div className="glass p-4 rounded-2xl flex items-start gap-4">
          <Info className="w-5 h-5 text-cyan-400 shrink-0" />
          <div>
            <h3 className="text-[10px] uppercase tracking-wider text-white/40 mb-1">Status</h3>
            <p className="text-xs font-medium">System Online</p>
            <p className="text-[10px] text-white/60">Gemini 2.5 Native Audio</p>
          </div>
        </div>
      </div>
    </div>
  );
}
