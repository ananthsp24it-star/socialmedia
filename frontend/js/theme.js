/* ═══════════════════════════════════════════════════════════════
   NEXUS THEME MANAGER — Dark/Light/System
   ═══════════════════════════════════════════════════════════════ */

const NexusTheme = {
    STORAGE_KEY: 'nexus-theme',
    currentTheme: 'dark',
    
    init() {
        const saved = localStorage.getItem(this.STORAGE_KEY);
        if (saved) {
            this.setTheme(saved);
        } else {
            // Default to dark
            this.setTheme('dark');
        }
        
        // Listen for system preference changes
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            if (this.currentTheme === 'system') {
                this.applySystemTheme();
            }
        });
        
        // Bind toggle buttons
        document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
            btn.addEventListener('click', () => this.toggle());
        });
        
        document.querySelectorAll('[data-theme-set]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.setTheme(btn.getAttribute('data-theme-set'));
            });
        });
    },
    
    setTheme(theme) {
        this.currentTheme = theme;
        localStorage.setItem(this.STORAGE_KEY, theme);
        
        if (theme === 'system') {
            this.applySystemTheme();
        } else {
            document.documentElement.setAttribute('data-theme', theme);
        }
        
        this.updateToggleIcons();
        
        // Dispatch custom event
        window.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
    },
    
    applySystemTheme() {
        const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    },
    
    toggle() {
        const next = this.currentTheme === 'dark' ? 'light' : 'dark';
        this.setTheme(next);
    },
    
    isDark() {
        const applied = document.documentElement.getAttribute('data-theme');
        return applied === 'dark';
    },
    
    updateToggleIcons() {
        document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
            const icon = btn.querySelector('i');
            if (icon) {
                if (this.isDark()) {
                    icon.className = 'ph ph-sun';
                } else {
                    icon.className = 'ph ph-moon';
                }
            }
        });
    }
};

// Auto-init
document.addEventListener('DOMContentLoaded', () => {
    NexusTheme.init();
});
