/* ═══════════════════════════════════════════════════════════════
   THREE.JS PARTICLE NETWORK — Interactive Background Animation
   ═══════════════════════════════════════════════════════════════ */

const ThreeBG = {
    scene: null,
    camera: null,
    renderer: null,
    particles: null,
    lines: null,
    mouse: { x: 0, y: 0 },
    clock: null,
    animationId: null,
    particlePositions: [],
    particleVelocities: [],
    particleCount: 120,
    maxDistance: 150,
    
    init(containerId = 'three-canvas-container') {
        let container = document.getElementById(containerId);
        if (!container) {
            container = document.createElement('div');
            container.id = containerId;
            container.style.position = 'fixed';
            container.style.top = '0';
            container.style.left = '0';
            container.style.width = '100vw';
            container.style.height = '100vh';
            container.style.zIndex = '-1';
            container.style.pointerEvents = 'none';
            container.style.overflow = 'hidden';
            document.body.insertBefore(container, document.body.firstChild);
        }
        
        // Dynamically load Three.js
        if (typeof THREE === 'undefined') {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
            script.onload = () => this.setup(container);
            document.head.appendChild(script);
        } else {
            this.setup(container);
        }
    },
    
    setup(container) {
        const width = window.innerWidth;
        const height = window.innerHeight;
        
        // Scene
        this.scene = new THREE.Scene();
        
        // Camera
        this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 2000);
        this.camera.position.z = 400;
        
        // Renderer
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true
        });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(width, height);
        this.renderer.setClearColor(0x000000, 0);
        container.appendChild(this.renderer.domElement);
        
        this.clock = new THREE.Clock();
        
        this.createParticles();
        this.createLines();
        this.addEventListeners();
        this.animate();
    },
    
    createParticles() {
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(this.particleCount * 3);
        const colors = new Float32Array(this.particleCount * 3);
        const sizes = new Float32Array(this.particleCount);
        
        // Color palette: cyan to purple
        const colorPalette = [
            new THREE.Color(0x06b6d4), // cyan
            new THREE.Color(0x8b5cf6), // violet
            new THREE.Color(0x3b82f6), // blue
            new THREE.Color(0xec4899), // pink
            new THREE.Color(0xa78bfa), // light purple
        ];
        
        for (let i = 0; i < this.particleCount; i++) {
            const i3 = i * 3;
            // Spread particles across viewport
            positions[i3]     = (Math.random() - 0.5) * 800;
            positions[i3 + 1] = (Math.random() - 0.5) * 600;
            positions[i3 + 2] = (Math.random() - 0.5) * 300;
            
            // Random velocity
            this.particleVelocities.push({
                x: (Math.random() - 0.5) * 0.5,
                y: (Math.random() - 0.5) * 0.5,
                z: (Math.random() - 0.5) * 0.3
            });
            
            // Random color from palette
            const color = colorPalette[Math.floor(Math.random() * colorPalette.length)];
            colors[i3]     = color.r;
            colors[i3 + 1] = color.g;
            colors[i3 + 2] = color.b;
            
            sizes[i] = Math.random() * 3 + 1.5;
        }
        
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        
        this.particlePositions = positions;
        
        // Custom shader material for glowing particles
        const material = new THREE.ShaderMaterial({
            vertexShader: `
                attribute float size;
                attribute vec3 color;
                varying vec3 vColor;
                varying float vOpacity;
                void main() {
                    vColor = color;
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    gl_PointSize = size * (300.0 / -mvPosition.z);
                    gl_Position = projectionMatrix * mvPosition;
                    vOpacity = smoothstep(800.0, 200.0, -mvPosition.z);
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                varying float vOpacity;
                void main() {
                    float d = distance(gl_PointCoord, vec2(0.5));
                    if (d > 0.5) discard;
                    float alpha = smoothstep(0.5, 0.1, d) * vOpacity * 0.8;
                    gl_FragColor = vec4(vColor, alpha);
                }
            `,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            vertexColors: true
        });
        
        this.particles = new THREE.Points(geometry, material);
        this.scene.add(this.particles);
    },
    
    createLines() {
        // Pre-allocate line geometry
        const maxLines = this.particleCount * 4;
        const linePositions = new Float32Array(maxLines * 6);
        const lineColors = new Float32Array(maxLines * 6);
        
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3).setUsage(THREE.DynamicDrawUsage));
        geometry.setAttribute('color', new THREE.BufferAttribute(lineColors, 3).setUsage(THREE.DynamicDrawUsage));
        
        const material = new THREE.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0.4,
            blending: THREE.AdditiveBlending
        });
        
        this.lines = new THREE.LineSegments(geometry, material);
        this.scene.add(this.lines);
    },
    
    updateParticles() {
        const positions = this.particlePositions;
        
        for (let i = 0; i < this.particleCount; i++) {
            const i3 = i * 3;
            const vel = this.particleVelocities[i];
            
            positions[i3]     += vel.x;
            positions[i3 + 1] += vel.y;
            positions[i3 + 2] += vel.z;
            
            // Mouse attraction
            const dx = this.mouse.x - positions[i3];
            const dy = this.mouse.y - positions[i3 + 1];
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 200) {
                const force = (200 - dist) / 200 * 0.02;
                vel.x += dx * force * 0.01;
                vel.y += dy * force * 0.01;
            }
            
            // Damping
            vel.x *= 0.999;
            vel.y *= 0.999;
            vel.z *= 0.999;
            
            // Boundary wrapping
            if (positions[i3]     > 400) positions[i3]     = -400;
            if (positions[i3]     < -400) positions[i3]    = 400;
            if (positions[i3 + 1] > 300) positions[i3 + 1] = -300;
            if (positions[i3 + 1] < -300) positions[i3 + 1] = 300;
            if (positions[i3 + 2] > 150) positions[i3 + 2] = -150;
            if (positions[i3 + 2] < -150) positions[i3 + 2] = 150;
        }
        
        this.particles.geometry.attributes.position.needsUpdate = true;
    },
    
    updateLines() {
        const linePos = this.lines.geometry.attributes.position.array;
        const lineCol = this.lines.geometry.attributes.color.array;
        const positions = this.particlePositions;
        let lineIndex = 0;
        
        for (let i = 0; i < this.particleCount; i++) {
            for (let j = i + 1; j < this.particleCount; j++) {
                const i3 = i * 3;
                const j3 = j * 3;
                
                const dx = positions[i3]     - positions[j3];
                const dy = positions[i3 + 1] - positions[j3 + 1];
                const dz = positions[i3 + 2] - positions[j3 + 2];
                const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
                
                if (dist < this.maxDistance && lineIndex < linePos.length / 6) {
                    const idx = lineIndex * 6;
                    const alpha = 1 - dist / this.maxDistance;
                    
                    linePos[idx]     = positions[i3];
                    linePos[idx + 1] = positions[i3 + 1];
                    linePos[idx + 2] = positions[i3 + 2];
                    linePos[idx + 3] = positions[j3];
                    linePos[idx + 4] = positions[j3 + 1];
                    linePos[idx + 5] = positions[j3 + 2];
                    
                    // Cyan-to-purple line colors
                    lineCol[idx]     = 0.024 * alpha;
                    lineCol[idx + 1] = 0.714 * alpha;
                    lineCol[idx + 2] = 0.832 * alpha;
                    lineCol[idx + 3] = 0.545 * alpha;
                    lineCol[idx + 4] = 0.361 * alpha;
                    lineCol[idx + 5] = 0.965 * alpha;
                    
                    lineIndex++;
                }
            }
        }
        
        // Zero out remaining
        for (let i = lineIndex * 6; i < linePos.length; i++) {
            linePos[i] = 0;
            lineCol[i] = 0;
        }
        
        this.lines.geometry.attributes.position.needsUpdate = true;
        this.lines.geometry.attributes.color.needsUpdate = true;
        this.lines.geometry.setDrawRange(0, lineIndex * 2);
    },
    
    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());
        
        const elapsed = this.clock.getElapsedTime();
        
        this.updateParticles();
        this.updateLines();
        
        // Subtle camera movement
        this.camera.position.x += (this.mouse.x * 0.05 - this.camera.position.x) * 0.02;
        this.camera.position.y += (-this.mouse.y * 0.05 - this.camera.position.y) * 0.02;
        this.camera.lookAt(this.scene.position);
        
        // Slow rotation
        this.particles.rotation.y = elapsed * 0.03;
        this.lines.rotation.y = elapsed * 0.03;
        
        this.renderer.render(this.scene, this.camera);
    },
    
    addEventListeners() {
        window.addEventListener('mousemove', (e) => {
            this.mouse.x = (e.clientX - window.innerWidth / 2) * 0.8;
            this.mouse.y = (e.clientY - window.innerHeight / 2) * 0.8;
        });
        
        window.addEventListener('resize', () => {
            const width = window.innerWidth;
            const height = window.innerHeight;
            this.camera.aspect = width / height;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(width, height);
        });
        
        // Reduce performance on mobile
        if (window.innerWidth < 768) {
            this.particleCount = 60;
            this.maxDistance = 120;
        }
    },
    
    destroy() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        if (this.renderer) {
            this.renderer.dispose();
        }
    }
};
