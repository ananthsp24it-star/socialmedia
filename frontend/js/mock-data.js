/* ═══════════════════════════════════════════════════════════════
   NEXUS STATIC CONFIG DATA
   Dynamic data (users, posts, messages, etc.) is now loaded
   from the Django REST API backend.
   ═══════════════════════════════════════════════════════════════ */

const MockData = {

    /* ─── Explore Category Pills (static UI config) ─── */
    exploreCategories: [
        '🔥 Trending', '📸 Photography', '💻 Technology', '🎮 Gaming', '✈️ Travel',
        '⚽ Sports', '🎵 Music', '📚 Education', '👗 Fashion', '🍕 Food',
        '💪 Fitness', '💼 Business', '🎨 Art', '🐾 Animals'
    ],

    /* ─── FAQ (static content) ─── */
    faqs: [
        { q: 'What is Nexus?', a: 'Nexus is a next-generation social media platform that combines the best features of modern social networks with a beautiful, premium experience.' },
        { q: 'Is Nexus free to use?', a: 'Yes! Nexus is completely free for all users. We also offer a Premium tier with exclusive badges and features.' },
        { q: 'How do I create an account?', a: 'Simply click the "Get Started" button, fill in your details, verify your email, and you\'re ready to connect!' },
        { q: 'Can I make my account private?', a: 'Absolutely. Go to Settings → Privacy and toggle "Private Account" to control who can see your content.' },
        { q: 'How do I report inappropriate content?', a: 'Click the three dots (⋯) on any post, reel, or profile and select "Report". Our team reviews all reports within 24 hours.' },
        { q: 'Is my data secure?', a: 'Yes. We use industry-standard encryption and never sell your personal data. You can also enable Two-Factor Authentication for extra security.' },
    ],

    /* ─── Landing Page Features (static content) ─── */
    features: [
        { icon: 'ph-camera', title: 'Share Moments', description: 'Upload stunning photos and videos with professional filters and editing tools.' },
        { icon: 'ph-video-camera', title: 'Create Reels', description: 'Short-form videos with music, effects, and filters to express your creativity.' },
        { icon: 'ph-chat-circle-dots', title: 'Real-time Chat', description: 'Instant messaging with emoji, GIFs, voice messages, and video calls.' },
        { icon: 'ph-compass', title: 'Explore & Discover', description: 'Find trending content, new creators, and communities that match your interests.' },
        { icon: 'ph-shield-check', title: 'Privacy First', description: 'Full control over your data, visibility, and who can interact with your content.' },
        { icon: 'ph-lightning', title: 'Lightning Fast', description: 'Optimized performance with instant loading and smooth animations throughout.' },
    ],

    /* ─── Landing Testimonials (static content) ─── */
    testimonials: [
        { name: 'Jessica Taylor', role: 'Content Creator', avatar: 'https://i.pravatar.cc/150?u=jessica', text: 'Nexus completely transformed how I connect with my audience. The UI is incredibly intuitive and beautiful!' },
        { name: 'Ryan Cooper', role: 'Photographer', avatar: 'https://i.pravatar.cc/150?u=ryan', text: 'Best social media platform I\'ve used. The photo quality and discover features are unmatched.' },
        { name: 'Mia Zhang', role: 'Developer', avatar: 'https://i.pravatar.cc/150?u=mia', text: 'As a developer, I appreciate the clean design and smooth performance. Nexus sets a new standard.' },
    ],

    /* ─── User Achievements Template (loaded per user from API) ─── */
    achievementTemplates: [
        { id: 'top_creator', title: 'Top Creator', desc: 'Reached 10K+ followers', icon: '🏆' },
        { id: 'engagement_master', title: 'Engagement Master', desc: 'Accumulated 1,000+ likes on a post', icon: '🔥' },
        { id: 'daily_streak', title: 'Daily Streak', desc: 'Logged in 7 days in a row', icon: '⚡' },
        { id: 'ambassador', title: 'Nexus Ambassador', desc: 'Created 50+ posts', icon: '🤝' }
    ],

    /* ─── Session Device Icons (static mapping) ─── */
    deviceIcons: {
        desktop: 'ph-desktop',
        mobile: 'ph-device-mobile',
        tablet: 'ph-device-tablet',
    },
};
