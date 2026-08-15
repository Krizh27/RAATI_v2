import React, { useRef } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

export default function Interactive3DCard({ onClick, resumeAnalysis }) {
  const cardRef = useRef(null);
  const containerRef = useRef(null);
  
  const defaultShadow = '0 30px 60px -15px rgba(0,0,0,0.6), 0 0 40px rgba(139,92,246,0.1)';

  useGSAP(() => {
    // Set initial 3D posture safely
    gsap.set(cardRef.current, {
      transformPerspective: 1200,
      rotationX: 10,
      rotationY: -12,
      rotationZ: -2,
      z: 10,
      boxShadow: defaultShadow,
      transformStyle: 'preserve-3d'
    });
  }, { scope: containerRef });

  const handlePointerMove = (e) => {
    if (!cardRef.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    
    let clientX = e.clientX;
    let clientY = e.clientY;
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;
    
    const normalizedX = (x / rect.width) * 2 - 1;
    const normalizedY = (y / rect.height) * 2 - 1;
    
    const maxRotation = 16;
    const rotY = -12 + (normalizedX * maxRotation);
    const rotX = 10 - (normalizedY * maxRotation);
    
    const shadowX = -normalizedX * 35;
    const shadowY = -normalizedY * 35 + 35;

    // Use gsap.to with overwrite: 'auto' so it seamlessly interrupts/resumes without killing tweens
    gsap.to(cardRef.current, {
      rotationX: rotX,
      rotationY: rotY,
      z: 35,
      boxShadow: `${shadowX}px ${shadowY}px 65px -10px rgba(0,0,0,0.7), 0 0 50px rgba(139,92,246,0.25)`,
      duration: 0.35,
      ease: 'power2.out',
      overwrite: 'auto'
    });
  };

  const handlePointerLeave = () => {
    if (!cardRef.current) return;
    
    gsap.to(cardRef.current, {
      rotationX: 10,
      rotationY: -12,
      rotationZ: -2,
      z: 10,
      boxShadow: defaultShadow,
      duration: 0.7,
      ease: 'power3.out',
      overwrite: 'auto'
    });
  };

  return (
    <div 
      ref={containerRef} 
      className="relative w-full h-[440px] flex items-center justify-center hero-visual z-20 touch-none"
      style={{ perspective: '1200px' }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div 
        ref={cardRef}
        onClick={onClick}
        className="relative w-[320px] p-6 bg-gradient-to-br from-white/15 via-white/5 to-white/10 backdrop-blur-2xl border border-white/25 rounded-3xl group cursor-pointer shadow-[0_30px_60px_-15px_rgba(0,0,0,0.8)] flex flex-col transition-colors hover:border-white/40"
        style={{ transformStyle: 'preserve-3d', willChange: 'transform, box-shadow' }}
      >
        <div className="mb-5" style={{ transform: 'translateZ(40px)', transformStyle: 'preserve-3d' }}>
          <h3 className="font-hero text-3xl text-white tracking-tight drop-shadow-md">RESUME</h3>
          <p className="font-sans text-zinc-300 text-[13px] font-medium mt-0.5">AI Assessed Candidate</p>
        </div>
        
        <div className="mb-4 relative border-t border-white/20 pt-4" style={{ transform: 'translateZ(30px)', transformStyle: 'preserve-3d' }}>
          <div className="absolute top-[-4px] left-[10px] w-2 h-2 bg-primary rounded-full shadow-[0_0_10px_#8B5CF6]"></div>
          <p className="text-[10px] font-bold font-mono text-zinc-400 mb-1.5 tracking-widest uppercase">Verified Skills</p>
          <p className="text-[13px] text-zinc-200 font-semibold tracking-wide">
            React • Node.js • RAG • System Design
          </p>
        </div>
        
        <div className="mb-4 border-t border-white/20 pt-4" style={{ transform: 'translateZ(20px)', transformStyle: 'preserve-3d' }}>
          <p className="text-[10px] font-bold font-mono text-zinc-400 mb-2 tracking-widest uppercase">Experience Check</p>
          <div className="bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-[12px] font-bold text-white tracking-wide transition-colors hover:bg-white/10">
            RAG-Grounded Answers
          </div>
        </div>
        
        <div className="border-t border-white/20 pt-4" style={{ transform: 'translateZ(25px)', transformStyle: 'preserve-3d' }}>
          <p className="text-[10px] font-bold font-mono text-zinc-400 mb-2 tracking-widest uppercase">Performance</p>
          <div className="bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-[12px] font-bold text-white tracking-wide transition-colors hover:bg-white/10">
            Detailed Feedback Report
          </div>
        </div>

        {/* Floating Score Badge */}
        <div 
          className="absolute -top-3 -right-3 bg-black/60 backdrop-blur-2xl rounded-2xl border border-white/15 p-3.5 shadow-[0_20px_40px_rgba(0,0,0,0.8)] group-hover:border-primary/50 transition-all duration-300"
          style={{ transform: 'translateZ(50px)' }}
        >
          <div className="text-[9px] font-bold font-mono text-zinc-400 uppercase tracking-widest mb-0.5">Resume Score</div>
          <div className="text-2xl font-extrabold text-primary tracking-tight drop-shadow-[0_0_15px_rgba(139,92,246,0.6)]">
            {resumeAnalysis?.scores?.overall || 94}<span className="text-lg">%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
