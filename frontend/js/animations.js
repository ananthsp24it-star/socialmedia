/* ═══════════════════════════════════════════════════════════════
   NEXUS ANIMATION ENGINE — AOS Scroll Reveal + Parallax
   ═══════════════════════════════════════════════════════════════ */

const NexusAnimations = {
    observers: [],
    parallaxElements: [],
    counterElements: [],
    typingElements: [],
    tiltElements: [],
    
    /* ─── Initialize All Animations ─── */
    init() {
        this.initAOS();
        this.initParallax();
        this.initCounters();
        this.initTyping();
        this.initTilt();
        this.initSmoothScroll();
        this.initStagger();
        
        // Add magnetic interactions to main interactive targets
        this.addMagneticEffect('.nx-btn-primary, .nx-btn-secondary, .nx-nav-item, .nx-story-item, .nx-action-btn, .social-icon-btn');
        
        // Run ThreeBG globally
        this.loadThreeBG();
    },
    
    loadThreeBG() {
        if (typeof ThreeBG === 'undefined') {
            const script = document.createElement('script');
            script.src = 'js/three-bg.js';
            script.onload = () => {
                if (typeof ThreeBG !== 'undefined') {
                    ThreeBG.init('three-canvas-container');
                }
            };
            document.head.appendChild(script);
        } else {
            ThreeBG.init('three-canvas-container');
        }
    },
    
    showOTPPrompt(onSuccess) {
        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: fixed; inset: 0; z-index: 9999;
            background: rgba(10, 10, 15, 0.95);
            display: flex; align-items: center; justify-content: center;
            backdrop-filter: blur(20px); transition: opacity 0.3s ease;
        `;
        overlay.innerHTML = `
            <div style="background: var(--bg-elevated); border: 1px solid var(--border-default); border-radius: var(--radius-xl); padding: 40px; width: 400px; max-width:90%; text-align:center; box-shadow: var(--shadow-xl);">
                <i class="ph ph-shield-check" style="font-size: 60px; color: var(--accent-primary); display:block; margin-bottom:20px;"></i>
                <h3 style="font-family: var(--font-display); font-size:24px; font-weight:700; margin-bottom:10px; color: white;">Verify Your Identity</h3>
                <p style="font-size: var(--text-sm); color: var(--text-secondary); margin-bottom: 25px; line-height: 1.5;">We've sent a 6-digit OTP code to your registered device. Enter <strong style="color:var(--accent-secondary);">123456</strong> to proceed.</p>
                <div style="display:flex; justify-content:center; gap:10px; margin-bottom: 30px;">
                    <input type="text" maxlength="6" id="otp-input" placeholder="••••••" style="width: 180px; height: 50px; text-align:center; font-size:24px; letter-spacing:8px; font-weight:700; background:var(--surface-2); border:1px solid var(--border-default); border-radius:var(--radius-md); color:white; outline:none; transition:border 0.2s;" oninput="this.style.borderColor = this.value.length === 6 ? 'var(--status-success)' : 'var(--border-default)'">
                </div>
                <div style="display:flex; gap:15px;">
                    <button class="nx-btn nx-btn-secondary w-full" id="otp-cancel">Cancel</button>
                    <button class="nx-btn nx-btn-primary w-full" id="otp-verify">Verify OTP</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);
        
        const input = overlay.querySelector('#otp-input');
        input.focus();
        
        overlay.querySelector('#otp-cancel').onclick = () => {
            overlay.remove();
        };
        
        const verifyOtp = () => {
            if (input.value.trim() === '123456') {
                overlay.remove();
                if (onSuccess) onSuccess();
            } else {
                alert('Invalid OTP code. Please enter 123456.');
            }
        };
        
        overlay.querySelector('#otp-verify').onclick = verifyOtp;
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') verifyOtp();
        });
    },
    
    /* ═══════════════════════════════════
       AOS — Animate On Scroll
       ═══════════════════════════════════ */
    initAOS() {
        const elements = document.querySelectorAll('[data-aos]');
        if (elements.length === 0) return;
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const delay = entry.target.getAttribute('data-aos-delay') || 0;
                    setTimeout(() => {
                        entry.target.classList.add('aos-animate');
                    }, parseInt(delay));
                    
                    // Only trigger once unless data-aos-once is false
                    if (entry.target.getAttribute('data-aos-once') !== 'false') {
                        observer.unobserve(entry.target);
                    }
                } else {
                    if (entry.target.getAttribute('data-aos-once') === 'false') {
                        entry.target.classList.remove('aos-animate');
                    }
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        });
        
        elements.forEach(el => observer.observe(el));
        this.observers.push(observer);
    },
    
    /* ═══════════════════════════════════
       PARALLAX SCROLLING
       ═══════════════════════════════════ */
    initParallax() {
        this.parallaxElements = document.querySelectorAll('[data-parallax]');
        if (this.parallaxElements.length === 0) return;
        
        let ticking = false;
        
        const updateParallax = () => {
            const scrollY = window.pageYOffset;
            
            this.parallaxElements.forEach(el => {
                const speed = parseFloat(el.getAttribute('data-parallax')) || 0.5;
                const direction = el.getAttribute('data-parallax-direction') || 'vertical';
                const rect = el.getBoundingClientRect();
                const elementMiddle = rect.top + rect.height / 2;
                const windowMiddle = window.innerHeight / 2;
                const offset = (elementMiddle - windowMiddle) * speed;
                
                if (direction === 'horizontal') {
                    el.style.transform = `translateX(${offset * 0.3}px)`;
                } else {
                    el.style.transform = `translateY(${-offset * 0.5}px)`;
                }
            });
            
            ticking = false;
        };
        
        window.addEventListener('scroll', () => {
            if (!ticking) {
                requestAnimationFrame(updateParallax);
                ticking = true;
            }
        });
        
        updateParallax();
    },
    
    /* ═══════════════════════════════════
       COUNTER ANIMATION
       ═══════════════════════════════════ */
    initCounters() {
        const counters = document.querySelectorAll('[data-count]');
        if (counters.length === 0) return;
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    this.animateCounter(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });
        
        counters.forEach(el => observer.observe(el));
        this.observers.push(observer);
    },
    
    animateCounter(el) {
        const target = parseInt(el.getAttribute('data-count'));
        const duration = parseInt(el.getAttribute('data-count-duration')) || 2000;
        const suffix = el.getAttribute('data-count-suffix') || '';
        const prefix = el.getAttribute('data-count-prefix') || '';
        const startTime = performance.now();
        
        const easeOutQuart = t => 1 - Math.pow(1 - t, 4);
        
        const update = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easedProgress = easeOutQuart(progress);
            const current = Math.round(target * easedProgress);
            
            el.textContent = prefix + current.toLocaleString() + suffix;
            
            if (progress < 1) {
                requestAnimationFrame(update);
            }
        };
        
        requestAnimationFrame(update);
    },
    
    /* ═══════════════════════════════════
       TYPING EFFECT
       ═══════════════════════════════════ */
    initTyping() {
        const typingEls = document.querySelectorAll('[data-typing]');
        if (typingEls.length === 0) return;
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    this.animateTyping(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });
        
        typingEls.forEach(el => observer.observe(el));
        this.observers.push(observer);
    },
    
    animateTyping(el) {
        const texts = JSON.parse(el.getAttribute('data-typing'));
        const speed = parseInt(el.getAttribute('data-typing-speed')) || 80;
        const deleteSpeed = parseInt(el.getAttribute('data-typing-delete')) || 40;
        const pauseTime = parseInt(el.getAttribute('data-typing-pause')) || 2000;
        let textIndex = 0;
        let charIndex = 0;
        let isDeleting = false;
        
        const type = () => {
            const currentText = texts[textIndex];
            
            if (isDeleting) {
                el.textContent = currentText.substring(0, charIndex - 1);
                charIndex--;
            } else {
                el.textContent = currentText.substring(0, charIndex + 1);
                charIndex++;
            }
            
            if (!isDeleting && charIndex === currentText.length) {
                setTimeout(() => {
                    isDeleting = true;
                    type();
                }, pauseTime);
                return;
            }
            
            if (isDeleting && charIndex === 0) {
                isDeleting = false;
                textIndex = (textIndex + 1) % texts.length;
            }
            
            setTimeout(type, isDeleting ? deleteSpeed : speed);
        };
        
        type();
    },
    
    /* ═══════════════════════════════════
       3D TILT EFFECT
       ═══════════════════════════════════ */
    initTilt() {
        const tiltEls = document.querySelectorAll('[data-tilt]');
        
        tiltEls.forEach(el => {
            const maxTilt = parseInt(el.getAttribute('data-tilt-max')) || 10;
            const speed = parseInt(el.getAttribute('data-tilt-speed')) || 300;
            const glare = el.getAttribute('data-tilt-glare') === 'true';
            
            if (glare) {
                const glareEl = document.createElement('div');
                glareEl.style.cssText = `
                    position: absolute; inset: 0; border-radius: inherit;
                    background: linear-gradient(135deg, rgba(255,255,255,0.15), transparent);
                    opacity: 0; transition: opacity 0.3s; pointer-events: none;
                `;
                el.style.position = 'relative';
                el.style.overflow = 'hidden';
                el.appendChild(glareEl);
                el._glareEl = glareEl;
            }
            
            el.style.transition = `transform ${speed}ms cubic-bezier(0.03, 0.98, 0.52, 0.99)`;
            el.style.transformStyle = 'preserve-3d';
            
            el.addEventListener('mousemove', (e) => {
                const rect = el.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width;
                const y = (e.clientY - rect.top) / rect.height;
                
                const tiltX = (y - 0.5) * maxTilt * -1;
                const tiltY = (x - 0.5) * maxTilt;
                
                el.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale3d(1.02, 1.02, 1.02)`;
                
                if (el._glareEl) {
                    el._glareEl.style.opacity = '1';
                    el._glareEl.style.background = `radial-gradient(circle at ${x * 100}% ${y * 100}%, rgba(255,255,255,0.2), transparent 60%)`;
                }
            });
            
            el.addEventListener('mouseleave', () => {
                el.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
                if (el._glareEl) {
                    el._glareEl.style.opacity = '0';
                }
            });
        });
    },
    
    /* ═══════════════════════════════════
       STAGGER ANIMATIONS
       ═══════════════════════════════════ */
    initStagger() {
        const staggerContainers = document.querySelectorAll('[data-stagger]');
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const delay = parseInt(entry.target.getAttribute('data-stagger')) || 100;
                    const children = entry.target.children;
                    
                    Array.from(children).forEach((child, index) => {
                        child.style.opacity = '0';
                        child.style.transform = 'translateY(20px)';
                        child.style.transition = `opacity 0.5s ease, transform 0.5s ease`;
                        child.style.transitionDelay = `${index * delay}ms`;
                        
                        requestAnimationFrame(() => {
                            child.style.opacity = '1';
                            child.style.transform = 'translateY(0)';
                        });
                    });
                    
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });
        
        staggerContainers.forEach(el => observer.observe(el));
        this.observers.push(observer);
    },
    
    /* ═══════════════════════════════════
       SMOOTH SCROLL
       ═══════════════════════════════════ */
    initSmoothScroll() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', (e) => {
                const targetId = anchor.getAttribute('href');
                if (targetId === '#') return;
                
                e.preventDefault();
                const target = document.querySelector(targetId);
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });
    },
    
    /* ═══════════════════════════════════
       MAGNETIC BUTTON EFFECT
       ═══════════════════════════════════ */
    addMagneticEffect(selector) {
        document.querySelectorAll(selector).forEach(btn => {
            btn.addEventListener('mousemove', (e) => {
                const rect = btn.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;
                btn.style.transform = `translate(${x * 0.2}px, ${y * 0.2}px)`;
            });
            
            btn.addEventListener('mouseleave', () => {
                btn.style.transform = 'translate(0, 0)';
                btn.style.transition = 'transform 0.3s ease';
            });
            
            btn.addEventListener('mouseenter', () => {
                btn.style.transition = 'none';
            });
        });
    },
    
    /* ─── Cleanup ─── */
    destroy() {
        this.observers.forEach(obs => obs.disconnect());
        this.observers = [];
    }
};

// Auto-init when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    NexusAnimations.init();
});
