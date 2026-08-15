import React, { useEffect, useRef, useState } from 'react';

export default function CustomCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const requestRef = useRef(null);
  const [isHovering, setIsHovering] = useState(false);

  useEffect(() => {
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let isVisible = false;

    const onMouseMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (!isVisible) {
        dot.style.opacity = 1;
        ring.style.opacity = 1;
        isVisible = true;
      }

      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
    };

    const onMouseLeave = () => {
      dot.style.opacity = 0;
      ring.style.opacity = 0;
      isVisible = false;
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseleave', onMouseLeave);

    const animate = () => {
      // Smooth fluid trailing lerp (balanced between tight-centered and loose-float)
      ringX += (mouseX - ringX) * 0.15;
      ringY += (mouseY - ringY) * 0.1;

      if (ring) {
        ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      }

      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);

    // Event delegation for dynamic React elements
    const handleMouseOver = (e) => {
      const interactable = e.target.closest('.interactive, button, a, input, textarea');
      if (interactable) setIsHovering(true);
    };

    const handleMouseOut = (e) => {
      const interactable = e.target.closest('.interactive, button, a, input, textarea');
      if (interactable) setIsHovering(false);
    };

    document.addEventListener('mouseover', handleMouseOver);
    document.addEventListener('mouseout', handleMouseOut);

    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseout', handleMouseOut);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  return (
    <>
      <div
        ref={ringRef}
        className={`fixed top-0 left-0 pointer-events-none rounded-full border-2 transition-[width,height,background-color,border-color,box-shadow,opacity] duration-200 ease-out flex items-center justify-center
          ${isHovering ? 'w-10 h-10 border-white bg-white/20 shadow-[0_0_20px_rgba(255,255,255,0.7),_inset_0_0_10px_rgba(255,255,255,0.3)]' : 'w-7 h-7 border-white/40 bg-transparent'}
        `}
        style={{ zIndex: 2147483646, opacity: 0, transform: 'translate3d(-100px, -100px, 0) translate(-50%, -50%)' }}
      >
      </div>

      <div
        ref={dotRef}
        className={`fixed top-0 left-0 pointer-events-none rounded-full transition-[width,height,background-color,box-shadow,opacity] duration-200 ease-out
          ${isHovering ? 'w-2.5 h-2.5 bg-white shadow-[0_0_12px_rgba(255,255,255,1)]' : 'w-2 h-2 bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]'}
        `}
        style={{ zIndex: 2147483647, opacity: 0, transform: 'translate3d(-100px, -100px, 0) translate(-50%, -50%)' }}
      ></div>
    </>
  );
}
